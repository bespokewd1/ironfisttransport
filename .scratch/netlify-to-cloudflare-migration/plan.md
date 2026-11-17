# Iron Fist Transport migration progress

Updated 2026-11-17.

## Latest status: real public form key configured

The user created the Iron Fist Web3Forms form and supplied its public access key.
Added it to `src/data/web3forms.json`. This supersedes earlier blank-key and
form-not-created status entries below, which remain as the progress history.
The public form key is intentionally included in the generated HTML.

Updated the mock check to clear the configured key explicitly for its missing-key
case. Production build and all mocked checks passed again with zero live submissions.
Design and visible fields remain unchanged. Updated the setup documentation.

Recipient linking, verification and explicit selection remain user-managed and have
not been verified here. Actual API acceptance and inbox delivery remain untested.
The user authorized committing these key/configuration follow-up changes. They are
included in the follow-up commit. No push or deployment; live delivery remains unverified.

## Scope and authorization

### Latest follow-up: hCaptcha

The user requested captcha integration after showing the available Web3Forms options.
Added compact hCaptcha using Web3Forms' documented shared free sitekey, explicit SDK
loading and per-page rendering in `src/js/quote-captcha.ts`. Removed the deprecated
honeypot. The existing seven fields and full CSS match HEAD exactly.

Requests require a captcha token, submitted as `h-captcha-response`. Reset the widget
after each request and on navigation. Expiry, SDK loading failure and challenge errors
show recovery instructions. No-JavaScript visitors receive direct-contact guidance.

Build and extended mocked checks passed, including missing/expired token blocking,
token inclusion, reset on request completion, SDK failure and Astro navigation across
the existing nine-route checks. Tests use a mocked SDK and intercepted submissions.
No real challenge or inbox delivery was tested. Detector found existing CSS advisories only.

The user must select hCaptcha in Web3Forms and save that section in coordination with
deployment of this code. Enabling it while the old deployed code lacks captcha tokens
will reject that old code's submissions. Keep the Git-based deployment pipeline.

Screenshots now show the client email verified and selected; saved recipient settings
and real delivery have not been independently tested. The user authorized committing
the hCaptcha follow-up and intends to push personally before Cloudflare setup. These
changes are included in the hCaptcha commit. No agent push or deployment. Earlier
status entries below are history.

The original playbook is saved unchanged in [handoff.md](./handoff.md).
Current authorization covers local Web3Forms implementation, preserving the design and
fields. The user will link the email themselves. Form creation is approved once the
recipient is ready. No live submissions, commits, pushes, deployments, DNS changes,
client messages, or purchases have been performed in this task.
Preserve existing unrelated working-tree edits and untracked files.

## Progress

- [x] Save the original handoff in this repository.
- [x] Inspect the existing form, shared layouts, build configuration, and prior mock checks.
- [x] Fetch current Web3Forms documentation through Context7.
- [x] Confirm the notification recipient with the user/client.
- [ ] Create a separate Web3Forms form and obtain its public access key.
- [ ] Verify and explicitly select the notification recipient in Web3Forms.
- [ ] Decide spam protection and account capacity using current account information.
- [x] Implement Web3Forms while preserving the existing fields and inline feedback.
- [x] Build and run mocked submission checks, with no live emails.
- [ ] Commit relevant implementation files when authorized.
- [ ] Push when authorized and the recipient rollout gate is satisfied.
- [ ] Verify both deployments and authorized real inbox delivery.
- [ ] Complete Cloudflare deployment and DecapBridge work in the handoff's order.
- [ ] Perform an authorized domain cutover and remaining migration work.

## Agreed Cloudflare Git deployment pipeline

The user confirmed Cloudflare must deploy through its GitHub integration. Do not run
a local/direct deployment. Create the Cloudflare Worker project connected to
`bespokewd1/ironfisttransport`, production branch `main`. Its initial build uses the
latest pushed commit. Local commits do not affect Cloudflare until pushed.

Proposed dashboard settings for this static Astro site:

- Project/Worker name: `ironfisttransport`, subject to availability in the intended account.
- Root directory: `/`.
- Build command: `npm run build`.
- Deploy command: `npx wrangler deploy --assets ./dist --name ironfisttransport --compatibility-date 2026-11-17`.
- Build variable: `NODE_VERSION=22`, with resolved version at least 22.12.0.
  The installed Astro package requires Node >=22.12.0. Confirm this in the first build log.
- Production branch: `main`.
- Preview branches: disabled during initial migration.
- Keep Netlify Git integration and custom-domain DNS unchanged.

The deploy command above is for Cloudflare's CD settings, not local execution. If the
chosen project name differs, use the same name in `--name`. Explicit assets/name/date
flags allow the current remote code to deploy without adding a Wrangler config first.
Do not push the incomplete Web3Forms replacement to enable the initial Cloudflare build.

The locally cached `origin/main` points to `6e7998b`. It was not refreshed from GitHub
in this step, so the Cloudflare build's actual selected commit must be checked there.

Current Cloudflare docs were retrieved through Context7 for deployment flags, static
assets and Git-triggered build/deploy commands. No Cloudflare project has been created
or deployed in this conversation. User authorized committing the local migration work;
push remains unapproved and gated by form recipient readiness.

References:
- https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- https://developers.cloudflare.com/workers/ci-cd/builds/build-image/
- https://developers.cloudflare.com/workers/wrangler/commands/deploy/

## Target-site facts from local inspection

- Repository: `bespokewd1/ironfisttransport` from the Git origin, not the starter metadata in package.json.
- Current local branch: `main`. Hosting production branch is not yet verified.
- Build command: `npm run build`, which runs `astro build`.
- Output: `dist` in netlify.toml. Astro config has no output directory override.
- Declared Astro dependency: `^7.0.9`. Node compatibility and hosting environment remain to be checked before Cloudflare setup.
- Canonical origin: `https://www.ironfisttransport.ca/` in astro.config.mjs.
- Cloudflare deployment name, temporary origin, and compatibility date: not selected.
- Web3Forms public key, confirmed notification recipient, and recipient status: unknown.
- CMS editor and DecapBridge configuration: not investigated in this phase.
- No repository or ancestor AGENTS.md was found in the inspected workspace/ancestor locations. Follow the instructions supplied in this conversation.

## Existing quote form

Source: `src/components/Home/HomeQuote.astro`.

Nine routes currently render the shared component:

- `/`
- `/services/`
- `/services/moffett-delivery/`
- `/services/flatbed-transportation/`
- `/services/power-only-trucking/`
- `/about/`
- `/our-work/`
- `/industries/`
- `/service-areas/`

The homepage imports it directly. TransportLayout and CompanyLayout include it for
the remaining routes. `docs/netlify-quote-form.md` lists only five pages and is stale.

Current backend is Netlify Forms, with form name `transport-quote`. The form uses
`data-netlify`, `netlify-honeypot`, hidden `form-name`, and hidden `bot-field`.
JavaScript sends a URL-encoded POST to `/`, accepting any HTTP success response.

Preserve these fields and behaviors:

- Required name, combined phone/email contact, pickup, delivery, and load details.
- Optional service and preferred date, including per-service defaults.
- Hidden `source-page` for route attribution.
- Whitespace validation and the existing email/phone validation.
- Disabled submit and loading feedback while a request is pending.
- Accessible inline status, focus management, retained values after errors, and the booking disclaimer.
- Astro page-load initialization and before-swap cleanup to prevent duplicate handlers.
- Current inline success flow. A new thank-you route is not required by this site's existing behavior.

The normal HTML POST also needs a Web3Forms action for visitors without JavaScript.
No current CSP or GA/GTM tags were found by searches of src and public. This does not
establish whether hosting injects analytics or headers; inspect that separately if relevant.

The email in the old Netlify setup document is historical configuration guidance,
not confirmation of the new notification recipient.

## Proposed implementation, pending implementation authorization

1. Add the site's own public `access_key`, subject, and website `from_name` through
   a small shared configuration. Fail visibly if the key is missing.
2. Point the HTML action and JavaScript request at `https://api.web3forms.com/submit`.
3. Remove Netlify-only detection fields and attributes from the form. Retain netlify.toml
   and the hosting pipeline while both platforms are in use.
4. Serialize custom fields to JSON for AJAX, with JSON Content-Type and Accept headers.
5. Check HTTP status and `result.success === true` before showing inline success.
   Preserve values and recovery controls on API rejection, malformed responses, or network errors.
6. Keep the combined contact field. When its value is a validated email, populate the
   reserved `email` field in the AJAX payload for reply-to. Never put a phone number
   into that field. Check no-JavaScript behavior deliberately.
7. Decide spam protection before implementation. Current documentation deprecates
   `botcheck`; hCaptcha is documented for free plans but introduces a captcha and
   requires lifecycle handling with Astro navigation. Do not promise honeypot protection.
8. Preserve inline success rather than copying the reference site's thank-you redirect.
   Do not add an AJAX `redirect` field or send inquiry details to analytics.

## Validation plan

Run the production build after implementation. Adapt the useful behavioral cases from
`.scratch/oct20-form-tests.mjs` into a new migration-specific check; leave the old check
intact. Its assertions currently expect Netlify and must not be reused unchanged.

Mock all Web3Forms submissions. Cover validation, email and phone payloads, missing key,
pending duplicate suppression, accepted response, HTTP errors, HTTP 200 with success false,
malformed JSON, network failure, retained values, Astro navigation, source-page attribution,
and service defaults across all nine routes. Check the generated HTML fallback action.

No build or mock tests were run during this exploration. No live test email was sent.
API acceptance and mocked success cannot establish actual notification delivery.

## Documentation consulted

Context7 library resolution returned `/surjithctly/web3forms-docs`, high source reputation.
Two subsequent documentation requests covered AJAX submission and spam protection.

- [HTML and JavaScript submissions](https://docs.web3forms.com/how-to-guides/html-and-javascript)
- [API reference](https://docs.web3forms.com/getting-started/api-reference)
- [Spam protection](https://docs.web3forms.com/getting-started/customizations/spam-protection)
- [hCaptcha integration](https://docs.web3forms.com/getting-started/customizations/spam-protection/hcaptcha)

The API documentation identifies `email` as the optional reply-to field, supports custom
fields, requires `access_key`, and recommends the redirect field only without JavaScript.
The reference implementation at
`F:/projects/part-time/SquadVPlumbingInc/src/assets/js/contact.js` was also read for patterns.
No reference keys, recipients, or unique endpoints were copied.

Account pricing, linked-email capacity, notification selection, domain restrictions,
and actual delivery have not been checked for this client.

## Web3Forms account setup progress

The user authorized using BUSINESS.email from `src/data/client.ts`, which is
`info@ironfisttransport.ca`, and approved creating the new form once the recipient is ready.

The signed-in Chrome account shows Free, 0/250 monthly submissions, and one existing
form for the reference site. Linked Emails shows 1/2 extra addresses used. Iron Fist's
address is not yet linked or available in the recipient selector.

Prepared the new form name `Iron Fist Transport - Quote Requests` and website URL
`https://www.ironfisttransport.ca/`, then opened Linked Emails to prepare the recipient.
Navigation may have discarded the unsaved form draft. No new form or key was created.

Entered the confirmed address in the Link Email Address field. Awaiting the user's
action-time confirmation to send its verification email, required by the computer-use
confirmation policy. No verification email was sent yet. After the client verifies,
explicitly select this address when creating the form instead of the default agency email.

At the end of the account-setup phase, no application code had changed. See the newer
implementation entry below for current local status.

## Local component implementation

The user chose to link the recipient personally and authorized component setup while
that is pending. They explicitly required preserving the design and fields.

Changed `src/components/Home/HomeQuote.astro` to submit directly to Web3Forms. Added
`src/data/web3forms.json` for the public access key and email subject/sender label.
The key is intentionally blank until the new form exists. Missing-key submissions
display a clear unavailable message without making a request.

Removed Netlify-only form metadata. Retained source-page attribution, all seven
visible fields, optional fields, service defaults, validation, loading state and inline
success. API success now requires HTTP success and `success === true`. Email contacts
also populate reply-to; phone contacts remain custom fields. Added a bounded request
timeout and cleanup on Astro navigation. Values remain available after errors.

The replacement hidden botcheck checkbox is documented as deprecated/weak protection.
No captcha or new visible control was added. Stronger spam protection remains pending.
Native HTML POST points to Web3Forms; without JavaScript the provider controls the
response page and conditional reply-to is unavailable.

Added `docs/web3forms-quote-form.md` and marked the Netlify guide as historical.

Validation completed:

- `npm run build` passed, generating 14 static pages.
- `node .scratch/netlify-to-cloudflare-migration/check-form.mjs` passed. Results are
  saved in `form-checks.json`. All external requests were intercepted; no real email sent.
- Covered missing key, required/contact validation, HTTP failure, API rejection with
  HTTP 200, malformed JSON, network failure, timeout, retained values, duplicate
  suppression, success, email reply-to, phone-only requests, all nine routes and their
  defaults, Astro navigation, hidden honeypot and no-JavaScript markup.
- Compared the component against HEAD: the complete CSS and all seven visible field
  blocks are exactly unchanged.
- `git diff --check` passed.
- Impeccable detector reported only advisory findings in existing, unchanged CSS.
  It also reported an existing stale design sidecar; no design documentation repair
  was performed as part of this integration.

Pending: user links/verifies the client email; select it explicitly, create the form,
add its public key, decide spam protection, then authorize rollout and actual delivery
testing. No files staged or committed, no push or deployment. Existing live Netlify
code is unaffected by these local edits.
