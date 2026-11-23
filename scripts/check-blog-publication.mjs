import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load, CORE_SCHEMA } from "js-yaml";
import { isPostPublished, parsePublicationDate } from "../src/lib/blog-publication.mjs";

const DEFAULT_SITE = "https://www.ironfisttransport.ca";
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const TIMEOUT_MS = 15_000;

function safeUrl(value, message) {
  let url;
  try { url = new URL(value); } catch { throw new Error(message); }
  if (url.protocol !== "https:" || url.username || url.password) throw new Error(message);
  return url;
}

export function parseBlogEntry(source) {
  const frontmatter = source.replace(/^\uFEFF/, "").match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!frontmatter) throw new Error("A blog entry is missing YAML frontmatter.");
  let data;
  // Keep timestamp scalars as strings so impossible calendar dates cannot be normalized by YAML.
  try { data = load(frontmatter[1], { schema: CORE_SCHEMA }); } catch { throw new Error("A blog entry has invalid YAML frontmatter."); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("A blog entry has invalid frontmatter.");
  if (data.draft !== undefined && typeof data.draft !== "boolean") throw new Error("A blog entry has a non-boolean draft field.");
  const date = parsePublicationDate(data.date);
  if (!date) throw new Error("A blog entry needs a valid publication date with an explicit timezone for timestamps.");
  return { draft: data.draft ?? true, date };
}

export async function readEligibleIds(contentDirectory, now) {
  const entries = [];
  async function walk(directory, prefix = "") {
    const files = await readdir(directory, { withFileTypes: true });
    for (const file of files) {
      // Match the content loader's non-hidden Markdown entries, including nested paths.
      if (file.name.startsWith(".")) continue;
      const relative = prefix ? `${prefix}/${file.name}` : file.name;
      const absolute = path.join(directory, file.name);
      if (file.isDirectory()) { await walk(absolute, relative); continue; }
      if (!file.isFile() || file.name.startsWith("_") || !/\.(md|mdx)$/.test(file.name)) continue;
      const id = relative.replace(/\.(md|mdx)$/, "");
      // Canonical filenames avoid differences from Astro's default slug generation.
      if (!ID_PATTERN.test(id)) throw new Error("Blog filenames must use lowercase words and hyphens, with optional folders.");
      const data = parseBlogEntry(await readFile(absolute, "utf8"));
      if (isPostPublished(data, now)) entries.push(id);
    }
  }
  await walk(contentDirectory);
  if (new Set(entries).size !== entries.length) throw new Error("Blog entries have duplicate publication paths.");
  return entries.sort();
}

export function readPublishedSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot) || !Array.isArray(snapshot.published)) {
    throw new Error("The live publication snapshot has an invalid format. Deploy the snapshot endpoint first.");
  }
  const ids = snapshot.published;
  if (ids.some(id => typeof id !== "string" || !ID_PATTERN.test(id)) || new Set(ids).size !== ids.length) {
    throw new Error("The live publication snapshot has invalid or duplicate article IDs.");
  }
  return [...ids].sort();
}

export function needsPublicationBuild(expected, live) {
  return expected.length !== live.length || expected.some((id, index) => id !== live[index]);
}

function safeErrorMessage(error) {
  const known = error instanceof Error && /^(A blog entry|Blog |The (publication|live)|PUBLIC_SITE_URL|Set SITE_BUILD_HOOK_URL|Could not|Live publication|Publication build|Publication targets|Publication check failed)/.test(error.message);
  return known ? error.message : "Publication check failed while reading content. No successful publication is confirmed.";
}

export function parsePublicationTargets(value, trigger = false) {
  let targets;
  try { targets = JSON.parse(value); } catch { throw new Error("Publication targets must be valid JSON."); }
  if (!Array.isArray(targets) || targets.length === 0 || targets.length > 10) {
    throw new Error("Publication targets must be a nonempty array of at most ten deployment targets.");
  }
  return targets.map(target => {
    if (!target || typeof target !== "object" || Array.isArray(target) || typeof target.siteUrl !== "string") {
      throw new Error("Publication targets need a siteUrl for each deployment.");
    }
    safeUrl(target.siteUrl, "Publication targets must use HTTPS site URLs without credentials.");
    if (trigger) safeUrl(target.buildHookUrl, "Publication targets need an HTTPS buildHookUrl for each deployment.");
    return { siteUrl: target.siteUrl, buildHookUrl: target.buildHookUrl };
  });
}

export async function runPublicationCheck({
  contentDirectory = fileURLToPath(new URL("../src/content/blog/", import.meta.url)),
  siteUrl = process.env.PUBLIC_SITE_URL || DEFAULT_SITE,
  buildHookUrl = process.env.SITE_BUILD_HOOK_URL,
  trigger = false,
  now = new Date(),
  fetchImpl = fetch,
  readIds = readEligibleIds,
  log = console.log,
} = {}) {
  if (!(now instanceof Date) || Number.isNaN(now.valueOf())) throw new Error("The publication check time is invalid.");
  const site = safeUrl(siteUrl, "PUBLIC_SITE_URL must be an HTTPS site URL without credentials.");
  const hook = trigger ? safeUrl(buildHookUrl, "Set SITE_BUILD_HOOK_URL to the production HTTPS build hook before enabling publication.") : null;
  const expected = await readIds(contentDirectory, now);
  const snapshotUrl = new URL("/blog-publication.json", site);
  snapshotUrl.searchParams.set("checkedAt", now.toISOString());
  let response;
  try {
    response = await fetchImpl(snapshotUrl, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch { throw new Error("Could not fetch the live publication snapshot. No build was triggered."); }
  if (!response.ok) throw new Error(`Live publication snapshot returned HTTP ${response.status}. Deploy the endpoint first; no build was triggered.`);
  let snapshot;
  try { snapshot = await response.json(); } catch { throw new Error("The live publication snapshot is not valid JSON. No build was triggered."); }
  const live = readPublishedSnapshot(snapshot);
  if (!needsPublicationBuild(expected, live)) {
    log("Published articles match the current schedule. No build needed.");
    return { changed: false, triggered: false };
  }
  if (!trigger) {
    log("The publication schedule differs from the live site. Dry run: a deployment build would be requested.");
    return { changed: true, triggered: false };
  }
  let build;
  try {
    build = await fetchImpl(hook, { method: "POST", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch { throw new Error("Could not request the publication build. Check the production build hook; its address is not logged."); }
  if (!build.ok) throw new Error(`Publication build request returned HTTP ${build.status}.`);
  log("Publication build requested. Articles become visible only after that deployment succeeds.");
  return { changed: true, triggered: true };
}

export async function runPublicationTargets({
  targetsJson = process.env.PUBLICATION_TARGETS,
  trigger = false,
  now = new Date(),
  contentDirectory = fileURLToPath(new URL("../src/content/blog/", import.meta.url)),
  readIds = readEligibleIds,
  fetchImpl = fetch,
  log = console.log,
} = {}) {
  // Validate all configuration before any deployment can be requested.
  const targets = parsePublicationTargets(targetsJson, trigger);
  if (!(now instanceof Date) || Number.isNaN(now.valueOf())) throw new Error("The publication check time is invalid.");
  const expected = await readIds(contentDirectory, now);
  const results = [];
  let failures = 0;
  for (const [index, target] of targets.entries()) {
    try {
      results.push(await runPublicationCheck({ ...target, trigger, now, fetchImpl,
        readIds: async () => expected,
        log: message => log(`Target ${index + 1}: ${message}`),
      }));
    } catch (error) {
      failures++;
      results.push({ failed: true });
      log(`Target ${index + 1}: ${safeErrorMessage(error)}`);
    }
  }
  if (failures) throw new Error(`Publication check failed for ${failures} deployment target(s). Other target requests are reported separately.`);
  return results;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flags = process.argv.slice(2);
  if (flags.some(flag => flag !== "--trigger")) {
    console.error("Usage: node scripts/check-blog-publication.mjs [--trigger]");
    process.exitCode = 1;
  } else {
    const run = process.env.PUBLICATION_TARGETS ? runPublicationTargets : runPublicationCheck;
    run({ trigger: flags.includes("--trigger") }).catch(error => {
      // Only the controlled errors above are shown. YAML, network and hook payloads are never logged.
      console.error(safeErrorMessage(error));
      process.exitCode = 1;
    });
  }
}
