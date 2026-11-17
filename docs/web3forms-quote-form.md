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
4. Under Settings > Spam & Security, select **hCaptcha** and save that section.
   The local component now includes the corresponding compact hCaptcha widget.
   Enable this alongside deployment of the captcha-enabled code; older deployed code
   cannot supply captcha tokens and will be rejected if this is enabled first.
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

The security check requires JavaScript. Without JavaScript, a message directs
visitors to the existing phone and email links. The native form action remains
Web3Forms, whose captcha setting must reject submissions without a valid token.
There is no custom redirect or new thank-you route.

## hCaptcha

`src/js/quote-captcha.ts` explicitly renders the widget using Web3Forms' documented
free shared sitekey. The SDK loads once and each Astro page mounts its own widget.
The seven inquiry fields and their styling remain unchanged; the compact widget
appears above the submit button. The old deprecated honeypot is removed.

JavaScript requires a captcha token and sends it as `h-captcha-response` in the
Web3Forms payload. The widget resets after every request because tokens are single-use.
Expiry, widget errors and blocked SDK loading show accessible recovery messages.
Navigation cancels pending requests and resets the old widget.

The provider's hCaptcha setting enforces verification server-side. Client checks
alone do not prevent direct requests. Real challenges and server-side verification
still need to be tested after the new code is deployed and hCaptcha is enabled.

References: [Web3Forms hCaptcha](https://docs.web3forms.com/getting-started/customizations/spam-protection/hcaptcha),
[hCaptcha API](https://docs.hcaptcha.com/configuration/).

## Local checks

```sh
npm run build
node .scratch/netlify-to-cloudflare-migration/check-form.mjs
```

The script inserts a dummy key and mocks the hCaptcha SDK in the test browser,
intercepting all external traffic. No real captcha is solved or Web3Forms submission sent.
It writes its result to
`.scratch/netlify-to-cloudflare-migration/form-checks.json`.

These checks establish local behavior only, not real inbox delivery.
