import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  parseBlogEntry, readEligibleIds, readPublishedSnapshot,
  needsPublicationBuild, runPublicationCheck, parsePublicationTargets, runPublicationTargets,
} from "./check-blog-publication.mjs";

const now = new Date("2026-12-01T16:00:00Z");
const entry = fields => `---\n${fields}\n---\n\nArticle body\n`;
const snapshot = published => ({ ok: true, json: async () => ({ published }) });
const quiet = () => {};

test("frontmatter defaults to held and validates explicit draft/date fields", () => {
  assert.equal(parseBlogEntry(entry("date: 2026-11-10")).draft, true);
  assert.equal(parseBlogEntry(entry("draft: false\ndate: '2026-12-01T09:00:00-07:00'")).draft, false);
  assert.equal(parseBlogEntry(entry("draft: true\ndate: 2026-12-01")).draft, true);
  assert.throws(() => parseBlogEntry(entry("draft: 'false'\ndate: 2026-12-01")), /non-boolean/);
  assert.throws(() => parseBlogEntry(entry("draft: false\ndate: not-a-date")), /valid publication date/);
  assert.throws(() => parseBlogEntry(entry("draft: false\ndate: 2026-02-31")), /valid publication date/);
  assert.throws(() => parseBlogEntry(entry("draft: false\ndate: '2026-12-01T09:00:00'")), /explicit timezone/);
  assert.throws(() => parseBlogEntry(entry("draft: false\ndate: [")), /invalid YAML/);
  assert.throws(() => parseBlogEntry("No frontmatter"), /missing YAML/);
});

test("eligible IDs exclude drafts, future posts, underscore files and hidden folders", async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "blog-schedule-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, "guides"));
  await mkdir(path.join(directory, ".hidden"));
  const files = {
    "published.md": entry("draft: false\ndate: 2026-11-10"),
    "due.mdx": entry("draft: false\ndate: '2026-12-01T09:00:00-07:00'"),
    "future.md": entry("draft: false\ndate: '2026-12-01T09:00:01-07:00'"),
    "draft.md": entry("draft: true\ndate: 2026-11-10"),
    "unmarked.md": entry("date: 2026-11-10"),
    "guides/nested-post.md": entry("draft: false\ndate: 2026-11-10"),
    "_ignored.md": "not frontmatter",
    ".hidden/ignored.md": "not frontmatter",
    "readme.txt": "not frontmatter",
  };
  await Promise.all(Object.entries(files).map(([name, contents]) => writeFile(path.join(directory, name), contents)));
  assert.deepEqual(await readEligibleIds(directory, now), ["due", "guides/nested-post", "published"]);
});

test("invalid content fails the scan instead of creating a deployment loop", async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "blog-schedule-invalid-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(path.join(directory, "bad.md"), entry("draft: false\ndate: nope"));
  await assert.rejects(readEligibleIds(directory, now), /valid publication date/);
});

test("live snapshot validates IDs, duplicates and shape", () => {
  assert.deepEqual(readPublishedSnapshot({ published: ["z", "guides/a"] }), ["guides/a", "z"]);
  for (const payload of [null, [], {}, { published: "a" }, { published: ["a", "a"] }, { published: ["../draft"] }, { published: [4] }]) {
    assert.throws(() => readPublishedSnapshot(payload), /snapshot/);
  }
  assert.equal(needsPublicationBuild(["a"], ["a"]), false);
  assert.equal(needsPublicationBuild(["a", "b"], ["a"]), true);
  assert.equal(needsPublicationBuild([], ["a"]), true);
});

test("matching schedule makes one bounded snapshot request and never calls hook", async () => {
  const calls = [];
  const result = await runPublicationCheck({ now, readIds: async () => ["published"], log: quiet,
    fetchImpl: async (url, options) => {
      calls.push({ url: String(url), options });
      return snapshot(["published"]);
    },
  });
  assert.deepEqual(result, { changed: false, triggered: false });
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/blog-publication\.json\?checkedAt=/);
  assert.equal(calls[0].options.cache, "no-store");
  assert.ok(calls[0].options.signal instanceof AbortSignal);
});

test("mismatch remains a dry run without the explicit trigger flag", async () => {
  let requests = 0;
  const result = await runPublicationCheck({ now, readIds: async () => ["due"], log: quiet,
    fetchImpl: async () => { requests++; return snapshot([]); },
  });
  assert.deepEqual(result, { changed: true, triggered: false });
  assert.equal(requests, 1);
});

test("due changes trigger only one hook POST and do not log article IDs or hook", async () => {
  const calls = [], messages = [];
  const hook = "https://build.example.test/private-hook";
  const result = await runPublicationCheck({ now, trigger: true, buildHookUrl: hook,
    readIds: async () => ["private-article-id"], log: message => messages.push(message),
    fetchImpl: async (url, options) => { calls.push({ url: String(url), options }); return calls.length === 1 ? snapshot([]) : { ok: true }; },
  });
  assert.deepEqual(result, { changed: true, triggered: true });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, hook);
  assert.equal(calls[1].options.method, "POST");
  assert.ok(calls[1].options.signal instanceof AbortSignal);
  assert.ok(messages.every(message => !message.includes(hook) && !message.includes("private-article-id")));
});

test("missing hook prevents all network requests in trigger mode", async () => {
  let requests = 0;
  await assert.rejects(runPublicationCheck({ now, trigger: true, buildHookUrl: "", log: quiet,
    fetchImpl: async () => { requests++; return snapshot([]); },
  }), /Set SITE_BUILD_HOOK_URL/);
  assert.equal(requests, 0);
});

test("missing or malformed live snapshot cannot trigger a hook", async () => {
  for (const response of [
    { ok: false, status: 404 },
    { ok: true, json: async () => { throw new Error("sensitive response"); } },
    { ok: true, json: async () => ({ published: ["a", "a"] }) },
  ]) {
    let requests = 0;
    await assert.rejects(runPublicationCheck({ now, trigger: true, buildHookUrl: "https://build.example.test/hook", log: quiet,
      readIds: async () => ["a"], fetchImpl: async () => { requests++; return response; },
    }), /snapshot/);
    assert.equal(requests, 1);
  }
});

test("network and build errors hide the secret hook address", async () => {
  const hook = "https://build.example.test/secret";
  let count = 0;
  await assert.rejects(runPublicationCheck({ now, trigger: true, buildHookUrl: hook, log: quiet,
    readIds: async () => ["due"], fetchImpl: async () => {
      if (++count === 1) return snapshot([]);
      throw new Error(`Fetch failed for ${hook}`);
    },
  }), error => !error.message.includes(hook) && /Could not request/.test(error.message));
  await assert.rejects(runPublicationCheck({ now, readIds: async () => [], log: quiet,
    fetchImpl: async () => { throw new Error("network secret"); },
  }), /Could not fetch/);
});

test("HTTP hook rejection reports failure without reporting publication", async () => {
  let count = 0;
  await assert.rejects(runPublicationCheck({ now, trigger: true, buildHookUrl: "https://build.example.test/hook", log: quiet,
    readIds: async () => ["due"], fetchImpl: async () => ++count === 1 ? snapshot([]) : { ok: false, status: 503 },
  }), /HTTP 503/);
});

test("multi-target configuration validates every target before any request", async () => {
  assert.throws(() => parsePublicationTargets("bad JSON"), /valid JSON/);
  assert.throws(() => parsePublicationTargets("[]"), /nonempty array/);
  let requests = 0;
  await assert.rejects(runPublicationTargets({ trigger: true, now, log: quiet,
    targetsJson: JSON.stringify([
      { siteUrl: "https://netlify.example.test", buildHookUrl: "https://build.example.test/first" },
      { siteUrl: "https://cloudflare.example.test" },
    ]), fetchImpl: async () => { requests++; return snapshot([]); },
  }), /buildHookUrl/);
  assert.equal(requests, 0);
});

test("each deployment is checked independently and only stale target is triggered", async () => {
  const requests = [], logs = [];
  let reads = 0;
  const targets = [
    { siteUrl: "https://netlify.example.test", buildHookUrl: "https://build.example.test/netlify-secret" },
    { siteUrl: "https://cloudflare.example.test", buildHookUrl: "https://build.example.test/cloudflare-secret" },
  ];
  const result = await runPublicationTargets({ targetsJson: JSON.stringify(targets), trigger: true, now,
    readIds: async () => { reads++; return ["due"]; }, log: message => logs.push(message),
    fetchImpl: async (url, options) => {
      requests.push({ url: String(url), method: options.method });
      if (options.method === "POST") return { ok: true };
      return snapshot(String(url).includes("netlify") ? ["due"] : []);
    },
  });
  assert.equal(reads, 1);
  assert.deepEqual(result, [{ changed: false, triggered: false }, { changed: true, triggered: true }]);
  assert.equal(requests.length, 3);
  assert.equal(requests[2].url, targets[1].buildHookUrl);
  assert.ok(logs.every(message => !message.includes("secret") && !message.includes("https://")));
});

test("failure on one deployment does not prevent checking the other, and aggregate run fails", async () => {
  const requests = [], logs = [];
  await assert.rejects(runPublicationTargets({ trigger: true, now,
    targetsJson: JSON.stringify([
      { siteUrl: "https://netlify.example.test", buildHookUrl: "https://build.example.test/one-secret" },
      { siteUrl: "https://cloudflare.example.test", buildHookUrl: "https://build.example.test/two-secret" },
    ]), readIds: async () => ["due"], log: message => logs.push(message),
    fetchImpl: async (url, options) => {
      requests.push(String(url));
      if (String(url).includes("netlify")) throw new Error("https://private-hook/secret");
      return options.method === "POST" ? { ok: true } : snapshot([]);
    },
  }), /failed for 1 deployment/);
  assert.equal(requests.length, 3);
  assert.ok(requests.some(url => url.includes("two-secret")));
  assert.ok(logs.some(message => message.startsWith("Target 1:") && message.includes("Could not fetch")));
  assert.ok(logs.some(message => message.startsWith("Target 2:") && message.includes("build requested")));
  assert.ok(logs.every(message => !message.includes("secret") && !message.includes("https://")));
});
