const MEASUREMENT_ID = "G-VY3HSP8678";
const PRODUCTION_HOSTS = new Set(["ironfisttransport.ca", "www.ironfisttransport.ca"]);

type AnalyticsWindow = Window & {
	dataLayer?: unknown[];
	gtag?: (command: string, ...args: unknown[]) => void;
};

let initialized = false;
let lastPageLocation = "";
let pageReferrer = "";

// Form values, query strings, and fragments must never enter event parameters.
function cleanUrl(value: string): string {
	if (!value) return "";
	try {
		const url = new URL(value);
		return url.protocol === "https:" || url.protocol === "http:"
			? `${url.origin}${url.pathname}`
			: "";
	} catch {
		return "";
	}
}

function trackEvent(name: string, parameters: Record<string, string> = {}) {
	if (!initialized) return;
	const host = window as AnalyticsWindow;
	try {
		host.gtag?.("event", name, {
			send_to: MEASUREMENT_ID,
			page_location: cleanUrl(window.location.href),
			page_referrer: pageReferrer,
			...parameters,
		});
	} catch {
		// Tracking must never interrupt an inquiry or a contact link.
	}
}

export function trackQuoteLead() {
	trackEvent("generate_lead", { form_id: "transport-quote", lead_source: "quote_form" });
}

function trackPageView() {
	const location = cleanUrl(window.location.href);
	// Ignore fragment-only navigation and repeated lifecycle notifications.
	if (location === lastPageLocation) return;
	pageReferrer = lastPageLocation || cleanUrl(document.referrer);
	lastPageLocation = location;
	const host = window as AnalyticsWindow;
	host.gtag?.("set", { page_location: location, page_referrer: pageReferrer, page_title: document.title });
	trackEvent("page_view", { page_title: document.title });
}

export function initializeAnalytics() {
	if (initialized || !PRODUCTION_HOSTS.has(window.location.hostname)) return;
	initialized = true;
	const host = window as AnalyticsWindow;
	host.dataLayer = host.dataLayer || [];
	host.gtag = host.gtag || function (..._args: unknown[]) {
		host.dataLayer!.push(arguments);
	};
	host.gtag("js", new Date());
	host.gtag("config", MEASUREMENT_ID, {
		send_page_view: false,
		page_location: cleanUrl(window.location.href),
		page_referrer: cleanUrl(document.referrer),
	});
	const script = document.createElement("script");
	script.async = true;
	script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
	document.head.append(script);

	// Astro's bundled module runs once; the delegated listener survives page swaps.
	document.addEventListener("astro:page-load", trackPageView);
	if (document.readyState === "complete") trackPageView();
	document.addEventListener("click", (event) => {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const link = target.closest<HTMLAnchorElement>("a[href]");
		const href = link?.getAttribute("href")?.toLowerCase();
		if (href?.startsWith("tel:")) trackEvent("phone_click");
		else if (href?.startsWith("mailto:")) trackEvent("email_click");
	});
}
