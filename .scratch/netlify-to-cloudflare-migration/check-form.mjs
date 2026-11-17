import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'node:http';
import { chromium } from 'playwright';

const root = path.resolve('dist');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.resolve(root, '.' + (pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    assert.ok(file.startsWith(root + path.sep));
    const bytes = await fs.readFile(file);
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
const checks = [];
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const posts = [];
  let mode = 'success';
  let release;
  await context.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin) {
      assert.equal(req.method(), 'GET', 'Never POST to the local static server');
      return route.continue();
    }
    if (url.hostname === 'js.hcaptcha.com') {
      return route.fulfill({ contentType: 'application/javascript', body: `
        window.mockCaptcha = { token: '', resets: 0, options: null };
        window.hcaptcha = {
          render(container, options) {
            window.mockCaptcha.options = options;
            container.innerHTML = '<span>Mock security check</span>';
            return 'mock-widget';
          },
          getResponse() { return window.mockCaptcha.token; },
          reset() { window.mockCaptcha.token = ''; window.mockCaptcha.resets++; }
        };
        window.ironFistCaptchaReady();
      ` });
    }
    if (url.href !== 'https://api.web3forms.com/submit' || req.method() !== 'POST') return route.abort();
    posts.push({ payload: req.postDataJSON(), headers: req.headers() });
    if (mode === 'network') return route.abort('failed');
    if (mode === 'pending') await new Promise(resolve => { release = resolve; });
    if (mode === 'invalid-json') return route.fulfill({ status: 200, body: 'not json' });
    return route.fulfill({ status: mode === 'http-error' ? 500 : 200, contentType: 'application/json', body: JSON.stringify({ success: mode !== 'rejected' }) });
  });
  const button = page.locator('[data-quote-form] button[type=submit]');
  const error = page.locator('[data-quote-status][data-state=error]');
  const success = page.locator('[data-quote-status][data-state=success]');
  async function fill(contact = 'qa@example.com') {
    for (const [name, value] of Object.entries({ name: 'Local QA only', contact, pickup: 'Edmonton', delivery: 'Alberta', load: 'Mock only. No email sent.' })) {
      await page.locator(`[data-quote-form] [name="${name}"]`).fill(value);
    }
  }
  async function key() {
    await page.locator('[name=access_key]').evaluate(input => { input.value = 'local-mock-only'; });
    await page.waitForFunction(() => window.mockCaptcha?.options);
    await page.evaluate(() => { window.mockCaptcha.token = 'mock-captcha-token'; });
  }
  await page.goto(origin);
  await button.click();
  assert.equal(posts.length, 0);
  await fill('invalid contact');
  await button.click();
  assert.equal(posts.length, 0);
  await fill();
  // Exercise missing configuration independently of the real public key in the build.
  await page.locator('[name=access_key]').evaluate(input => { input.value = ''; });
  await button.click();
  await error.waitFor();
  assert.match(await error.textContent(), /temporarily unavailable/);
  assert.equal(posts.length, 0);
  checks.push('Required/contact validation and missing key block requests');

  await key();
  await page.evaluate(() => { window.mockCaptcha.token = ''; });
  await button.click(); await error.waitFor();
  assert.match(await error.textContent(), /complete the security check/);
  assert.equal(posts.length, 0);
  await key();
  await page.evaluate(() => { window.mockCaptcha.token = ''; window.mockCaptcha.options['expired-callback'](); });
  assert.match(await error.textContent(), /expired/);
  await button.click();
  assert.equal(posts.length, 0);
  await page.evaluate(() => window.mockCaptcha.options['error-callback']());
  assert.match(await error.textContent(), /couldn't finish/);
  checks.push('Missing/expired captcha blocks submission and widget errors show recovery');
  for (const failure of ['http-error', 'rejected', 'invalid-json', 'network']) {
    await key();
    mode = failure;
    await button.click();
    await error.waitFor();
    assert.equal(await page.locator('[name=name]').inputValue(), 'Local QA only');
    assert.ok(await button.isEnabled());
    assert.equal(await page.locator('[data-quote-form]').getAttribute('aria-busy'), null);
    assert.equal(await page.evaluate(() => window.mockCaptcha.token), '');
    checks.push(`${failure}: no success, values retained, retry enabled`);
  }
  mode = 'pending';
  await key();
  const before = posts.length;
  await button.click();
  await page.waitForFunction(() => document.querySelector('[data-quote-form]').getAttribute('aria-busy') === 'true');
  await page.waitForTimeout(50);
  assert.equal(posts.length, before + 1);
  await page.locator('[data-quote-form]').evaluate(form => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
  assert.equal(posts.length, before + 1);
  mode = 'success';
  release();
  await success.waitFor();
  assert.ok(await page.locator('[data-quote-form]').isHidden());
  assert.ok(await button.isDisabled());
  assert.equal(posts.at(-1).payload.email, 'qa@example.com');
  assert.equal(posts.at(-1).payload['h-captcha-response'], 'mock-captcha-token');
  assert.equal(posts.at(-1).headers['content-type'], 'application/json');
  assert.equal(posts.at(-1).headers.accept, 'application/json');
  checks.push('Pending duplicate suppression, accepted response and email reply-to');

  const routes = {
    '/': '', '/services/': '', '/services/moffett-delivery/': 'MOFFETT delivery',
    '/services/flatbed-transportation/': 'Flatbed transportation', '/services/power-only-trucking/': 'Power-only trucking',
    '/about/': '', '/our-work/': '', '/industries/': '', '/service-areas/': '',
  };
  for (const [route, service] of Object.entries(routes)) {
    await page.goto(origin + route);
    assert.equal(await page.locator('[data-quote-form]').getAttribute('action'), 'https://api.web3forms.com/submit');
    assert.equal(await page.locator('[name=service]').inputValue(), service);
    assert.equal(await page.locator('[name=source-page]').inputValue(), route);
    assert.equal(await page.locator('[data-netlify], [netlify-honeypot], [name=form-name], [name=bot-field]').count(), 0);
    await fill('(780) 555-0123');
    await key();
    await button.click();
    await success.waitFor();
    assert.equal(posts.at(-1).payload.contact, '(780) 555-0123');
    assert.equal(posts.at(-1).payload.email, undefined);
    assert.equal(posts.at(-1).payload['source-page'], route);
    assert.equal(posts.at(-1).payload.service, service);
  }
  checks.push('All nine routes: fields, defaults, source attribution, phone-only requests and HTML fallback action');

  await page.goto(origin);
  await fill(); await key();
  // Speed up only the request timeout, preserving all other application timers.
  await page.evaluate(() => {
    const original = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => original(fn, ms === 20000 ? 30 : ms, ...args);
  });
  mode = 'pending';
  await button.click();
  await error.waitFor();
  assert.match(await error.textContent(), /before submitting again/);
  assert.ok(await button.isEnabled());
  mode = 'success'; release();
  checks.push('Timeout keeps details and explains uncertain receipt');

  await page.goto(origin);
  await page.locator('a[href="/services/moffett-delivery/"]:visible').first().click();
  await page.waitForURL(origin + '/services/moffett-delivery/');
  await fill(); await key();
  const beforeNavigation = posts.length;
  await button.click(); await success.waitFor();
  assert.equal(posts.length, beforeNavigation + 1);
  checks.push('Astro navigation initializes one submission handler');
  await context.close();

  const blocked = await browser.newContext();
  await blocked.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const blockedPage = await blocked.newPage();
  await blockedPage.goto(origin);
  const blockedStatus = blockedPage.locator('[data-quote-status][data-state=error]');
  await blockedStatus.waitFor();
  assert.match(await blockedStatus.textContent(), /couldn't load/);
  checks.push('Blocked captcha script shows reload and direct-contact recovery');
  await blocked.close();

  const noJs = await browser.newContext({ javaScriptEnabled: false });
  await noJs.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const plain = await noJs.newPage();
  await plain.goto(origin);
  assert.equal(await plain.locator('form').getAttribute('action'), 'https://api.web3forms.com/submit');
  assert.equal(await plain.locator('form').getAttribute('method'), 'POST');
  assert.ok(await plain.locator('[name=contact]').isVisible());
  assert.match(await plain.locator('noscript').textContent(), /require JavaScript/);
  checks.push('No JavaScript: direct contact recovery is explained; no live submission');
  await noJs.close();
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
await fs.writeFile('.scratch/netlify-to-cloudflare-migration/form-checks.json', JSON.stringify({ liveSubmissions: 0, checks }, null, 2) + '\n');
console.log(JSON.stringify({ liveSubmissions: 0, checks }, null, 2));
