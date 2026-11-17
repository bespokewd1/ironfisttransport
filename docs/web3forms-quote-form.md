# Web3Forms quote form

The shared form in `src/components/Home/HomeQuote.astro` is prepared for Web3Forms.
Its visible fields, layout, styling, service defaults, validation and inline success
message remain unchanged. It appears on the homepage, services index, three service
pages, About, Our Work, Industries and Service Areas.

## Setup still required

1. Link and verify `BUSINESS.email` from `src/data/client.ts` in Web3Forms.
2. Explicitly select that verified email as the Iron Fist form's notification
   recipient. Do not leave the agency email selected.
3. The user supplied the form's public access key, now configured in
   `src/data/web3forms.json` under `accessKey`. It is intentionally included in
   generated HTML. Never put private account API keys there.
4. Decide stronger spam protection. The hidden `botcheck` checkbox is a deprecated
   honeypot, not reliable spam prevention. No captcha or new visible field is added.
5. Rebuild, run the mock checks, and deploy only when authorized and the notification
   recipient is verified and selected. Retain both hosting pipelines during migration.
6. Submit an authorized live test and confirm actual inbox delivery after deployment.

The public key is configured. Actual API acceptance and inbox delivery remain untested.
If the key is removed, JavaScript submissions display an unavailable message and send
no request. Deployment still waits for recipient verification and explicit selection.

## Submission behavior

AJAX posts JSON directly to `https://api.web3forms.com/submit`. It checks both HTTP
success and the API's `success` flag. Errors retain the visitor's details. A 20-second
timeout restores the controls and asks the visitor to contact the business before
resubmitting because receipt is uncertain. Success hides the form and retains the
existing booking disclaimer. Astro navigation aborts pending work and cleans up listeners.

Custom fields include the contact value, pickup, delivery, service, preferred date,
load details and source page. If the combined contact value is an email, JavaScript
also supplies the reserved `email` field for reply-to. Phone-only requests omit it.
The recipient is selected in the Web3Forms account, never in the visitor's payload.

Without JavaScript, the form uses its native URL-encoded POST to Web3Forms, which
controls the response page. The contact value is included as a custom field; the
conditional reply-to enhancement requires JavaScript. Missing/invalid keys are
rejected by the provider. There is no custom redirect or new thank-you route.

## Local checks

```sh
npm run build
node .scratch/netlify-to-cloudflare-migration/check-form.mjs
```

The script inserts a dummy key into the test browser and intercepts all external
traffic. No real Web3Forms submission is sent. It writes its result to
`.scratch/netlify-to-cloudflare-migration/form-checks.json`.

These checks establish local behavior only, not real inbox delivery.
