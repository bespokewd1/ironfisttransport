# Approved blog integration

Date: 2026-11-23. User approved the article and requested making it a blog post.

PKCE follow-up: user created the Iron Fist DecapBridge site and supplied public backend settings for site `d6b656c7-6511-450b-91d0-405aaadade51`. Merged those endpoints, PKCE auth mode and profile claims into `public/admin/config.yml`, preserving the Blog collection, workflow and date/draft fields. Admin now initializes from that file without the temporary Classic identity URL gate. Removed the unused `.env.example` added for Classic auth and documented token replacement before February 21, 2027. Updated build checks validate the generated PKCE config and inline script syntax. The 19 tests and both publication-boundary builds passed; restored real-time output still excludes the December article. No login, token transmission, push or deployment performed. Hosted sign-in and scheduler hooks remain unverified/pending activation.

Latest state: user requested shared Decap/developer authoring and confirmed December 1, 2026 at 09:00 Edmonton. The article is back in the collection with `draft: false` and `date: "2026-12-01T09:00:00-07:00"`. Shared filtering now excludes it from all public routes/listings/sitemap until due. November remains published and displays November 10. DecapBridge was selected for host-independent authentication, with separate scheduled rebuild targets prepared for Netlify and Cloudflare. Auth site creation and real hooks are not activated. The older integration/hold sections below are historical. Current implementation and activation instructions are in `docs/blog-cms.md` and `docs/blog-scheduler.md`.

Latest validation: 19 unit/scheduler tests passed; deterministic production builds immediately before and at the December boundary passed visibility, direct-route, sitemap and public-snapshot checks; the real-time build was restored and confirmed December remains hidden. Missing CMS identity configuration shows a setup notice, not the starter login. Configured CMS inline scripts were syntax-checked without contacting authentication. No remote login, invitations, hooks, push or deployment performed. Browser setup attempts were blocked by shared-preview snapshot timeouts and unavailable connected-browser access. Requested the project's public DecapBridge identity_url from the user.

Follow-up: user instructed not to post yet and requested a Decap/scheduling assessment. Moved the production-ready source out of `src/content/blog` to `.scratch/blog/drafts/tailgate-vs-moffett-delivery.production-ready.md`, preserving the approved body and metadata. Rebuilt successfully and verified the route is absent from generated output, homepage, blog listing and sitemap. No push or deployment was made before or after the hold. The integration account below is historical, not the current publication state.

Decap assessment: admin entry point and collection config exist, but backend repo and site URL still reference CodeStitch starter/demo values. DecapBridge account ownership and login were not verified. `publish_mode: editorial_workflow` is absent. The collection schema has no draft or publish-at field, and current article/listing/home queries include every entry without future-date filtering. No publication cron or build hook configured in inspected repository files. Remote host/account scheduler state was not audited.

Recommended future implementation: correct the CMS backend and verify login, provide a clear draft/ready state and publish-at timestamp, apply one shared eligibility rule across routes and all listings, and use an automated check to trigger a successful rebuild/deploy when an approved article becomes due. Interpret client scheduling in America/Edmonton with an explicit stored offset or UTC conversion. Decap workflow approval and timed website visibility are separate stages. Do not activate automation or restore this held article until requested.

Documentation checked through Context7: Decap CMS `/websites/decapcms`, editorial workflows and datetime widget. Official supporting pages: https://decapcms.org/docs/editorial-workflows/ , https://docs.netlify.com/build/configure-builds/build-hooks/ and https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule . GitHub cron may be delayed; Netlify build hooks trigger a new build via POST. Hosting target must match actual production before configuring a trigger.

Added `src/content/blog/tailgate-vs-moffett-delivery.md` using the current collection schema and shared article design. Body matches the reviewed draft exactly, with its H1 moved into frontmatter for the shared hero to render once. Added the approved SEO title, description, business author, existing client photograph and literal alt text. The entry uses the actual integration date, 2026-11-23. The December content assignment is not a future publication schedule; the current generator includes all entries regardless of date.

New route: `/blog/tailgate-vs-moffett-delivery/`. The post appears automatically in the blog index, homepage latest-article section and production sitemap. Existing November article and featured flag remain unchanged. The new entry has `isFeatured: false`; the homepage selects by date rather than that flag.

No dedicated social card was needed: the shared template's existing cover-photo fallback produces social metadata and an optimized image. Existing article contents, byline, contact section and BlogPosting schema apply.

Validation passed:

- `npm run build`, including content schema and image processing. Generated 15 pages.
- Approved body equality check after removing draft H1 and production frontmatter.
- Built HTML checks for one H1, canonical URL, absence of noindex, exact description, valid BlogPosting JSON and date, generated social/inline image assets, internal URLs and anchor targets, blog index, homepage and sitemap inclusion.
- `git diff --check`.

Plain Markdown uses the existing template without layout or component edits. No browser preview performed or visual render approval claimed. The cover photograph was visually inspected during drafting. External supporting sources were verified in the draft research run.

No commit, push or deployment performed. Production source is eligible for publication on the next site deployment. The original draft and research records remain available. Keyword-demand limits are unchanged from the SEO brief.
