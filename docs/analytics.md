# Iron Fist website analytics

## Properties

- Agency Analytics account: Bespoke Web Design, `416967912`.
- GA4 property: Iron Fist Transport, `565150415`.
- Web stream: Iron Fist Transport - Website, `16376019187`.
- Measurement ID: `G-VY3HSP8678`.
- Stream URL: `https://ironfisttransport.ca`.
- Reporting time zone: Edmonton. Currency: CAD.
- Search Console URL-prefix property: `https://ironfisttransport.ca/`, verified by the user through the HTML file in `public/googleea56b7852f7e4217.html`. Keep that file on both hosts.

The custom domain currently serves Netlify. The user confirmed that pushing `main` builds both Netlify and Cloudflare. The custom-domain switch to Cloudflare is still pending. Both custom-domain hostnames are accepted by the tracking code; deployment subdomains and localhost do not load Google Analytics.

## Installation and events

`src/js/analytics.ts` installs direct `gtag.js` once using the measurement ID above. `src/layouts/BaseLayout.astro` initializes it for the shared website layout. Do not also install the Google Tag Manager snippet shown by Google's setup wizard, a hosting analytics integration that delivers GA4 events, or a second Google tag for this property.

| Event | Trigger | Additional parameters | Key event |
| --- | --- | --- | --- |
| `page_view` | Initial Astro page load, subsequent client route changes, and back/forward navigation | `page_title` | No |
| `generate_lead` | Web3Forms returns an HTTP success response and JSON `success: true` for the quote form | `form_id: transport-quote`, `lead_source: quote_form` | Yes, once per event, no default monetary value |
| `phone_click` | A `tel:` link is clicked | None | No |
| `email_click` | A `mailto:` link is clicked | None | No |

Each event includes the measurement destination, sanitized page URL, and sanitized referrer. No form fields, contact link destinations, query strings, or URL fragments are included. Removing query strings also removes URL campaign tags from the reported page URL; campaign attribution is not validated by this implementation and should be checked separately before running campaigns.

Phone/email clicks express interest; they do not confirm a conversation. A quote request is not a confirmed booking. No booking event or estimated monetary value is sent.

`HomeQuote.astro` emits the lead only after its existing successful-submission checks. Its accepted/submitting guards prevent repeated lead delivery for the same successful form instance. Failed validation, missing CAPTCHA, rejected responses, aborted requests, and network failures do not emit leads. Tracking failures do not interrupt the form.

## GA4 settings

The code sends manual pageviews with `send_page_view: false`. Enhanced measurement was switched off for this web stream on November 20, 2026, so automatic history-based pageviews and automatic form/link events do not overlap with the managed events above. Google's documentation states that `send_page_view: false` alone does not disable Enhanced measurement history pageviews. Keep Enhanced measurement off while this implementation manages pageviews.

`generate_lead` was registered using the Create with code option and verified in the property's Key events list on November 20, 2026. It counts once per event and has no default monetary value. No pageview-based rule generates leads. Phone/email click events were not designated as key events. Google also lists its default `purchase`, `qualify_lead`, and `close_convert_lead` definitions; this website does not send them.

## Validation and rollout

- `npm run build` passes.
- `node scripts/check-analytics.mjs` tests the built site in headless Chromium. Every request is intercepted; Google and CAPTCHA scripts are mocked, and no quote request or telemetry leaves the test.
- Checks cover initial and repeated page-load notifications, actual Astro client navigation and back navigation, page titles/referrers, phone/email clicks after navigation, duplicate submits, successful and failed form paths, omitted personal content, a single Google script load, and excluded preview hosts.
- These checks validate queued events, not Google's ingestion. After the user pushes and both deployments finish, use Tag Assistant and GA4 DebugView/Realtime on the production domain to confirm one event per action and a single key event for a successful quote submission. Coordinate any real test inquiry with the business.
- No production rollout date or live GA4 ingestion validation is recorded yet. New lead events have no historical backfill.

## References

- https://developers.google.com/analytics/devguides/collection/ga4/views
- https://developers.google.com/analytics/devguides/collection/ga4/reference/events
- https://developers.google.com/analytics/devguides/collection/ga4/tag-options
- https://docs.astro.build/en/guides/view-transitions/
