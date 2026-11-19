// Run after npm run build. All pages, Google scripts, and form responses are mocked.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".webp": "image/webp" };
const browser = await chromium.launch({ headless: true });
const checks = [];

async function fixture(hostname) {
	const context = await browser.newContext({ reducedMotion: "reduce" });
	const requests = [];
	let response = { status: 200, success: true };
	await context.route("**/*", async (route) => {
		const request = route.request();
		const url = new URL(request.url());
		if (url.hostname === "www.googletagmanager.com") {
			requests.push(request.url());
			return route.fulfill({ contentType: "text/javascript", body: "/* Google tag mocked; no telemetry sent. */" });
		}
		if (url.hostname === "js.hcaptcha.com") {
			return route.fulfill({ contentType: "text/javascript", body: `
				window.__captchaToken = "test-token";
				window.hcaptcha = {
					render() { window.__captchaMounted = true; return "test-widget"; },
					getResponse() { return window.__captchaToken; }, reset() {}
				};
				window.ironFistCaptchaReady();
			` });
		}
		if (url.hostname === "api.web3forms.com") {
			requests.push(request.url());
			if (response.status === 0) return route.abort("failed");
			return route.fulfill({ status: response.status, contentType: "application/json", body: JSON.stringify({ success: response.success }) });
		}
		if (url.hostname !== hostname || request.method() !== "GET") return route.abort();
		let pathname = decodeURIComponent(url.pathname);
		if (!path.extname(pathname)) pathname = `${pathname.replace(/\/$/, "")}/index.html`;
		const file = path.resolve("dist", `.${pathname}`);
		if (!file.startsWith(path.resolve("dist") + path.sep)) return route.abort();
		try {
			return route.fulfill({ contentType: types[path.extname(file)] || "application/octet-stream", body: await readFile(file) });
		} catch {
			return route.fulfill({ status: 404, body: "Not found" });
		}
	});
	const page = await context.newPage();
	const events = (name) => page.evaluate((eventName) => (window.dataLayer || []).map((entry) => Array.from(entry)).filter((entry) => entry[0] === "event" && entry[1] === eventName), name);
	return { context, page, events, requests, respond: (status, success) => { response = { status, success }; } };
}

try {
	const site = await fixture("ironfisttransport.ca");
	const { page, events } = site;
	await page.goto("https://ironfisttransport.ca/?contact=private@example.com#private", { referer: "https://www.google.com/search?q=private@example.com" });
	await page.waitForFunction(() => window.__captchaMounted && window.dataLayer?.length >= 4);
	assert.equal((await events("page_view")).length, 1);
	assert.equal((await events("page_view"))[0][2].page_location, "https://ironfisttransport.ca/");
	assert.equal((await events("page_view"))[0][2].page_referrer, "https://www.google.com/search");
	await page.evaluate(() => {
		document.dispatchEvent(new Event("astro:page-load"));
		document.dispatchEvent(new Event("astro:page-load"));
	});
	assert.equal((await events("page_view")).length, 1, "Repeated lifecycle notifications must not duplicate pageviews");
	checks.push("one initial pageview; repeated lifecycle events deduplicated; URLs sanitized");

	const clickContact = (prefix) => page.evaluate((protocol) => {
		const link = document.querySelector(`a[href^="${protocol}"]`);
		link.addEventListener("click", (event) => event.preventDefault(), { once: true });
		link.click();
	}, prefix);
	await clickContact("tel:");
	await clickContact("mailto:");
	assert.equal((await events("phone_click")).length, 1);
	assert.equal((await events("email_click")).length, 1);
	checks.push("one event per phone/email click");

	const form = page.locator("[data-quote-form]");
	const submit = form.locator('button[type="submit"]');
	await submit.click();
	assert.equal((await events("generate_lead")).length, 0);
	assert.equal(site.requests.filter((url) => url.includes("web3forms")).length, 0);
	for (const [name, value] of Object.entries({ name: "Private Test Person", contact: "private@example.com", pickup: "Private pickup", delivery: "Private destination", load: "Private load" })) {
		await form.locator(`[name="${name}"]`).fill(value);
	}
	await form.locator('[name="contact"]').fill("invalid contact");
	await submit.click();
	assert.equal(site.requests.filter((url) => url.includes("web3forms")).length, 0);
	await form.locator('[name="contact"]').fill("private@example.com");
	await page.evaluate(() => { window.__captchaToken = ""; });
	await submit.click();
	assert.equal(site.requests.filter((url) => url.includes("web3forms")).length, 0);
	assert.equal((await events("generate_lead")).length, 0);
	await page.evaluate(() => { window.__captchaToken = "test-token"; });
	for (const [status, success] of [[500, false], [200, false], [0, false]]) {
		site.respond(status, success);
		await submit.click();
		await page.locator('[data-quote-status][data-state="error"]').waitFor();
		await page.waitForFunction(() => !document.querySelector('[data-quote-form] button[type="submit"]').disabled);
		assert.equal((await events("generate_lead")).length, 0);
	}
	checks.push("empty/invalid forms, missing CAPTCHA, server rejection, and network failure produce no leads");
	site.respond(200, true);
	await form.evaluate((element) => { element.requestSubmit(); element.requestSubmit(); });
	await page.locator('[data-quote-status][data-state="success"]').waitFor();
	assert.equal((await events("generate_lead")).length, 1);
	await form.evaluate((element) => element.dispatchEvent(new Event("submit", { cancelable: true })));
	assert.equal((await events("generate_lead")).length, 1);
	checks.push("confirmed success counts once even with repeated submissions");

	await page.evaluate(() => {
		window.__sameDocument = true;
		const link = document.createElement("a");
		link.href = "/services/";
		document.body.append(link);
		link.click();
	});
	await page.waitForURL("https://ironfisttransport.ca/services/");
	await page.waitForFunction(() => window.dataLayer?.some((entry) => entry[1] === "page_view" && entry[2]?.page_location.endsWith("/services/")));
	assert.equal(await page.evaluate(() => window.__sameDocument), true, "Exercise Astro client navigation");
	assert.equal((await events("page_view")).length, 2);
	assert.equal((await events("page_view"))[1][2].page_referrer, "https://ironfisttransport.ca/");
	assert.equal((await events("page_view"))[1][2].page_title, await page.title());
	await clickContact("tel:");
	assert.equal((await events("phone_click")).length, 2, "No duplicate delegated listeners after navigation");
	await page.goBack();
	await page.waitForFunction(() => (window.dataLayer || []).filter((entry) => entry[1] === "page_view").length === 3);
	assert.equal(site.requests.filter((url) => url.includes("googletagmanager")).length, 1);
	const serialized = await page.evaluate(() => JSON.stringify((window.dataLayer || []).map((entry) => Array.from(entry))));
	for (const secret of ["private@example.com", "Private Test Person", "Private pickup", "Private destination", "Private load", "tel:", "mailto:"]) assert.ok(!serialized.includes(secret));
	checks.push("Astro navigation/back each count once, current titles/referrers, one tag load, no form/contact contents in telemetry");
	await site.context.close();

	for (const host of ["www.ironfisttransport.ca", "ironfisttransport.pages.dev", "ironfisttransport.example.workers.dev", "ironfisttransport.netlify.app", "localhost"]) {
		const test = await fixture(host);
		await test.page.goto(`https://${host}/`);
		if (host === "www.ironfisttransport.ca") {
			await test.page.waitForFunction(() => window.dataLayer?.some((entry) => entry[1] === "page_view"));
			assert.equal((await test.events("page_view")).length, 1);
		} else {
			assert.equal(await test.page.evaluate(() => window.dataLayer), undefined);
			assert.equal(test.requests.filter((url) => url.includes("googletagmanager")).length, 0);
		}
		await test.context.close();
	}
	checks.push("www production enabled; Cloudflare/Netlify previews and localhost excluded");
	console.log(JSON.stringify({ passed: checks }, null, 2));
} finally {
	await browser.close();
}
