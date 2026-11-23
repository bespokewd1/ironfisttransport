# Blog creation and scheduling

Both editing methods use the same files in `src/content/blog/`. Decap edits and commits those files through GitHub. Developers can edit them directly. The site only generates public pages for approved entries whose publication time has arrived.

## Current articles

- November guide: `moffett-delivery-without-site-forklift.md`, approved and public, retaining November 10, 2026 as its Edmonton calendar date.
- December comparison: `tailgate-vs-moffett-delivery.md`, approved for December 1, 2026 at 09:00 Edmonton. Stored timestamp: `2026-12-01T09:00:00-07:00`, equivalent to 16:00 UTC. It stays out of public routes, homepage, blog list, featured lists and sitemap until due.

These states are prepared locally. The user created the DecapBridge site and supplied its generated public PKCE configuration. This does not confirm a successful deployed CMS login, an active remote schedule or deployment.

## Connect DecapBridge

1. The Iron Fist Transport site is registered in DecapBridge for `bespokewd1/ironfisttransport`, branch `main`. Its site ID is `d6b656c7-6511-450b-91d0-405aaadade51`.
2. `public/admin/config.yml` contains the generated PKCE backend, token endpoint and user-profile claims, alongside the existing Blog collection and editorial workflow. These are public settings. The GitHub access token stays in DecapBridge and is never included in this repository or browser configuration.
3. No DecapBridge environment variable is needed for this PKCE setup. The earlier Classic-auth `DECAPBRIDGE_IDENTITY_URL` mechanism has been removed. If that unused variable was set on a host, it can be removed.
4. Build/deploy the configuration and filtering code together to both hosts, then visit `https://www.ironfisttransport.ca/admin/`. The Login button should redirect through DecapBridge for the configured PKCE flow. Successful authentication has not yet been verified on the deployed site.
5. Sign in and verify the Blog collection contains both entries after they are committed to the publication branch. Check cover-image previews before saving. Existing source-image paths remain unchanged; new uploads go to `src/assets/images/blog` and use paths relative to the Markdown files.
6. Invite the client's chosen editor account through DecapBridge when authorized. No invitation was sent as part of this implementation.

The configuration uses editorial workflow. Keep the actual repository, production branch and DecapBridge identity aligned. Both hosts must build the same publication branch. If branch protection requires additional review, CMS publication must follow those repository rules.

## Client workflow

1. Create a Blog entry at `/admin/`, add the article, cover photo and alt text. New articles start with **Keep unpublished** switched on.
2. Save and review the draft through Decap's workflow. Saving a review draft does not make it eligible for the website.
3. Once approved, choose **Publish date and time** and switch **Keep unpublished** off. The picker displays the device's local timezone. Use Edmonton time on the editor's device, or convert explicitly if editing elsewhere; an offset is saved with the timestamp.
4. Use Decap's Publish action to merge the approved entry into `main`. For a future date this queues the website content; it remains absent publicly until a build at or after that time.
5. The scheduler requests builds when an article becomes due. The article becomes visible after each host's successful deployment. Choosing a date is not itself an exact-time deployment guarantee.

Decap review branches, an article's **Keep unpublished** field and the publication clock are separate controls. An article must be merged, have `draft: false`, and be due to appear. Setting a past date does not override a draft hold.

## Developer workflow

Use lowercase hyphenated filenames, one unique slug per file. New entries need the same frontmatter as the CMS:

```yaml
---
title: "Your article title"
seoTitle: "Optional shorter search title"
description: "A description of the answer the article provides."
author: "Iron Fist Transport"
date: "2026-12-01T09:00:00-07:00"
draft: true
image: "../../assets/images/blog/your-photo.webp"
imageAlt: "A literal description of the photograph"
isFeatured: false
---
```

Use a real existing image path. Review the content and run checks before changing `draft` to `false`. Missing `draft` defaults to held. Timestamps require an explicit offset or `Z`; Edmonton is UTC-7 in winter and UTC-6 in summer. The November legacy date has been made explicit at Edmonton midnight so its visible date remains November 10.

Run `npm run blog:test`, `npm run blog:check` and the production build as appropriate. `blog:check` simulates the December boundary and restores the real-time build afterward; it does not deploy. Do not set `BLOG_BUILD_TIME` in a hosting environment, as that override is intended for deterministic verification only.

Both hosts need the filtering code deployed before any future article is merged. Keeping a future-dated file on an older deployment branch without the filters could expose it on the next build.

See [scheduler activation](blog-scheduler.md) for the two host build hooks, GitHub secret and troubleshooting. Deployed sign-in and hooks still need verification/activation; no production deployment was performed here.

## Replace the GitHub token before expiry

The current token expires February 21, 2027. Replace it before that date to avoid an editing interruption.

1. Create a replacement fine-grained token in GitHub, restricted to `bespokewd1/ironfisttransport`, with Contents and Pull requests read/write permissions. Choose a new expiry and record a renewal reminder.
2. In DecapBridge, open Iron Fist Transport, then Settings. Replace the GitHub access token and save the site settings. Keep the repository, CMS URL, auth type and site identity unchanged.
3. Confirm the CMS can read the Blog collection and save a review draft before revoking the old token, if rotating before its expiry.

An expired GitHub token cannot be restored; create a replacement. Replacing only the repository token in the same DecapBridge site does not require changing the site's public PKCE configuration or rebuilding the website. Published pages remain online. The scheduled deployment checker uses its own GitHub Actions permissions and host hooks, so an expired DecapBridge token does not by itself disable publication of already committed articles.

References: [DecapBridge setup](https://decapbridge.com/docs/introduction), [Decap editorial workflow](https://decapcms.org/docs/editorial-workflows/), [Decap datetime field](https://decapcms.org/docs/widgets/datetime/).
