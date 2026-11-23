# Scheduled blog publication

The CMS and developer workflow use the same Markdown frontmatter. An article is public only when `draft: false` and its `date` has arrived. Saving an approved future article on the publication branch does not make it public early. The static site must rebuild after the timestamp before its new pages become visible.

The scheduler reads the repository's eligible article IDs and compares them with each deployment's `/blog-publication.json` snapshot. The snapshot includes published IDs only. If a deployment differs, it requests its build through that host's hook. It does not edit articles, merge CMS review branches or publish draft content. A successful hook request means a build was queued, not that the deployment succeeded.

## Activation

1. Create build hooks for the active Netlify and Cloudflare deployments of this repository's production branch. Each hook must accept an HTTPS POST to request the corresponding build.
2. Deploy the publication filtering and `/blog-publication.json` endpoint to both hosts first. The checker fails safely for a host whose endpoint is missing or invalid.
3. Add the targets as the GitHub repository Actions secret `BLOG_PUBLICATION_TARGETS`. Its value is a JSON array such as the example below. Keep hook addresses out of source control and logs. Each `siteUrl` must reach its own deployment, for example its stable Netlify or Cloudflare host URL, rather than having both entries use a custom domain served by only one host.
4. Confirm every snapshot URL and hook refer to the same corresponding deployment. All target configuration is validated before any build is requested. A failed host is reported without preventing a check of the other host; any failure makes the overall workflow fail.
5. Place `.github/workflows/blog-publication.yml` and the related source on the repository's default branch. Run the workflow manually once and inspect both the Actions result and the hosting deployment result.

The workflow checks at the start of each hour, using UTC. This aligns the nominal check with the approved 09:00 Edmonton publication time. GitHub scheduled runs can be delayed, particularly at the start of an hour; they are not an exact-time publishing guarantee. A post becomes visible after the next successful check, build and deployment. Other minute-level publication times wait for the next hourly check. Regular commits can also publish a due article when they trigger a successful build.

Example secret value, with placeholder addresses to replace privately:

```json
[
  { "siteUrl": "https://your-site.netlify.app", "buildHookUrl": "https://api.netlify.com/build_hooks/REPLACE_PRIVATELY" },
  { "siteUrl": "https://your-site.pages.dev", "buildHookUrl": "https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/REPLACE_PRIVATELY" }
]
```

The checker also supports a single-host fallback using `PUBLIC_SITE_URL` and `SITE_BUILD_HOOK_URL` when `PUBLICATION_TARGETS` is unset. The workflow maps `BLOG_PUBLICATION_TARGETS` to `PUBLICATION_TARGETS`; if neither multi-target configuration nor a single-host hook is configured, its trigger step fails without requesting builds.

Choose the article's timestamp in Edmonton time and store an explicit offset or its UTC equivalent. Edmonton uses different offsets in winter and summer. Do not assume the computer/browser timezone is Edmonton. A bare date is retained for legacy entries, while new scheduled timestamps should include date, time and timezone. The approved December article is intended for December 1, 2026 at 09:00 Edmonton, `2026-12-01T09:00:00-07:00`.

## CMS and developer usage

With Decap editorial workflow, save and review an article on its CMS branch. Approve and merge it onto the publication branch when it is ready to be scheduled. A future date keeps it out of public routes and listings until due. The cron checker reads the default branch; an unmerged draft branch cannot be scheduled by this workflow.

Developers can create the same Markdown fields directly, keeping `draft: true` during review. Change to `draft: false` only for approved content and choose its publication timestamp. Keep filenames lowercase with hyphens, for example `moffett-delivery-guide.md`. Nested folders use the same naming rule. This avoids ambiguity with generated route IDs.

## Checks and troubleshooting

- `node --test scripts/check-blog-publication.test.mjs` exercises the scheduler without network requests or real deploys.
- `node scripts/check-blog-publication.mjs` reads source and the live snapshot in dry-run mode. It never requests a deployment.
- `node scripts/check-blog-publication.mjs --trigger` can request a production build when the source and live snapshot differ. Use only after configuring the production hook.

A missing snapshot, malformed frontmatter, invalid timestamp, unexpected live payload or failed request fails the workflow. Correct the problem and rerun it. Each host is compared independently: a current Netlify snapshot does not hide a stale Cloudflare deployment, or vice versa. An unsuccessful deployment leaves that host's old public snapshot in place, so the next scheduled check can request a retry. The scheduler never logs hook addresses or article draft/future details.

If the schedule changes an already published article back to draft, the next successful build removes it. Build hooks alone cannot remove a page already deployed, and a failed deployment does not update the live snapshot.

Official references: [Decap editorial workflow](https://decapcms.org/docs/editorial-workflows/), [Netlify build hooks](https://docs.netlify.com/build/configure-builds/build-hooks/), [Cloudflare Pages deploy hooks](https://developers.cloudflare.com/pages/configuration/deploy-hooks/) and [GitHub scheduled events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
