interface CaptchaApi {
	render(container: HTMLElement, options: Record<string, unknown>): string;
	getResponse(id: string): string;
	reset(id: string): void;
}

type CaptchaWindow = Window & {
	hcaptcha?: CaptchaApi;
	ironFistCaptchaReady?: () => void;
};

let ready: Promise<CaptchaApi> | undefined;

function loadCaptcha(): Promise<CaptchaApi> {
	if (ready) return ready;
	const host = window as CaptchaWindow;
	ready = new Promise<CaptchaApi>((resolve, reject) => {
		const script = document.createElement("script");
		const finish = () => {
			window.clearTimeout(timeout);
			delete host.ironFistCaptchaReady;
		};
		const fail = () => {
			finish();
			script.remove();
			reject(new Error("Captcha could not load"));
		};
		const timeout = window.setTimeout(fail, 15000);
		host.ironFistCaptchaReady = () => {
			finish();
			if (host.hcaptcha) resolve(host.hcaptcha);
			else reject(new Error("Captcha API unavailable"));
		};
		script.src = "https://js.hcaptcha.com/1/api.js?onload=ironFistCaptchaReady&render=explicit&recaptchacompat=off";
		script.async = true;
		script.onerror = fail;
		document.head.append(script);
	}).catch((error) => {
		ready = undefined;
		throw error;
	});
	return ready;
}

export async function mountQuoteCaptcha(container: HTMLElement, signal: AbortSignal, showError: (message: string) => void) {
	const api = await loadCaptcha();
	if (signal.aborted) return;
	const id = api.render(container, {
		// Web3Forms' documented shared sitekey for free forms. This is public.
		sitekey: "50b2fe65-b00b-4b9e-ad62-3ba471098be2",
		size: "compact",
		"expired-callback": () => {
			if (!signal.aborted) showError("The security check expired. Please complete it again before sending your request.");
		},
		"error-callback": () => {
			if (!signal.aborted) showError("The security check couldn't finish. Please try the check again, or call or email us directly.");
		},
	});
	signal.addEventListener("abort", () => api.reset(id), { once: true });
	return {
		getToken: () => api.getResponse(id),
		reset: () => api.reset(id),
	};
}
