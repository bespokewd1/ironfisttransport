import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { load } from "js-yaml";

const root = fileURLToPath(new URL("../", import.meta.url));
const cli = path.join(root, "node_modules/astro/bin/astro.mjs");
const scheduled = "tailgate-vs-moffett-delivery";
const november = "moffett-delivery-without-site-forklift";
const read = (name) => readFileSync(path.join(root, "dist", name), "utf8");

function build(clock) {
  execFileSync(process.execPath, [cli, "build"], {
    cwd: root,
    env: { ...process.env, BLOG_BUILD_TIME: clock },
    stdio: "pipe",
    timeout: 120_000,
  });
}

function checkVisibility(visible) {
  assert.equal(existsSync(path.join(root, "dist/blog", scheduled, "index.html")), visible);
  assert.ok(existsSync(path.join(root, "dist/blog", november, "index.html")));
  for (const name of ["index.html", "blog/index.html", "sitemap-0.xml"]) {
    assert.equal(read(name).includes(`/blog/${scheduled}/`), visible, name);
    if (name !== "index.html" || !visible) assert.ok(read(name).includes(`/blog/${november}/`), name);
  }
  assert.deepEqual(JSON.parse(read("blog-publication.json")).published,
    visible ? [november, scheduled] : [november]);
  assert.ok(!read("sitemap-0.xml").includes("blog-publication.json"));
  assert.ok(!read("sitemap-0.xml").includes("/admin"));
  assert.match(read(`blog/${november}/index.html`), /November 10, 2026/);
  if (!visible) {
    for (const name of ["index.html", "blog/index.html", "blog-publication.json"]) {
      assert.ok(!read(name).includes("Choosing how your pallets"), `Future title leaked in ${name}`);
    }
  }
}

try {
  // Validate generated CMS wiring without contacting authentication or booting the CMS.
  build("2026-12-01T15:59:59.999Z");
  checkVisibility(false);
  const connectedAdmin = read("admin/index.html");
  assert.ok(connectedAdmin.includes("CMS_MANUAL_INIT"));
  assert.ok(connectedAdmin.includes("CMS.init"));
  assert.ok(!connectedAdmin.includes("DECAPBRIDGE_IDENTITY_URL"));
  assert.ok(!connectedAdmin.includes("identity_url"));
  assert.ok(!connectedAdmin.includes("1ea1e8dd-3c54-40d7-bbe1-74af6c8f16f6"));
  const cms = load(read("admin/config.yml"));
  assert.equal(cms.backend.auth_type, "pkce");
  assert.equal(cms.backend.repo, "bespokewd1/ironfisttransport");
  assert.equal(cms.backend.auth_endpoint, "/sites/d6b656c7-6511-450b-91d0-405aaadade51/pkce");
  assert.equal(cms.backend.auth_token_endpoint, "/sites/d6b656c7-6511-450b-91d0-405aaadade51/token");
  assert.equal(cms.publish_mode, "editorial_workflow");
  assert.ok(cms.collections[0].fields.some(field => field.name === "draft" && field.default === true));
  for (const [, attributes, script] of connectedAdmin.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (!attributes.includes("src=") && !attributes.includes("application/ld+json")) new Function(script);
  }
  console.log("PASS: scheduled post is absent immediately before its time; configured CMS scripts parse.");

  build("2026-12-01T16:00:00Z");
  checkVisibility(true);
  assert.match(read(`blog/${scheduled}/index.html`), /December 1, 2026/);
  assert.ok(read("admin/index.html").includes("unpkg.com/decap-cms"));
  console.log("PASS: scheduled post is included at its time; CMS uses project PKCE settings.");
} finally {
  // Never leave a simulated future publication in dist.
  const env = { ...process.env };
  delete env.BLOG_BUILD_TIME;
  execFileSync(process.execPath, [cli, "build"], { cwd: root, env, stdio: "pipe", timeout: 120_000 });
  console.log("Restored production output using the real current time.");
}
