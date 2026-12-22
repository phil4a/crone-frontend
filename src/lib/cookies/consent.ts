import type { CookieConsentPreferences } from '@/types/cookies.types';

export const COOKIE_CONSENT_COOKIE_NAME = 'crone_cookie_consent';
export type ConsentMode = 'opt-in' | 'opt-out';
export const VERSION = '3.0.1';
const REFUSAL_KEY = 'cookie-consent:refusal';
let temporaryRefusal = false;

export function consentMode(): ConsentMode {
	return process.env.METRIKA_CONSENT_MODE === 'opt-out' ? 'opt-out' : 'opt-in';
}
const TTL_DAYS = 365;

function now(): number {
	return Date.now();
}

function daysToMs(days: number): number {
	return days * 24 * 60 * 60 * 1000;
}

function serializeConsentCookieValue(prefs: CookieConsentPreferences): string {
	const params = new URLSearchParams();
	params.set('v', prefs.version);
	params.set('a', prefs.analytics ? '1' : '0');
	params.set('m', prefs.marketing ? '1' : '0');
	params.set('ts', String(prefs.timestamp));
	params.set('exp', String(prefs.expiresAt));
	return params.toString();
}

export function parseConsentCookieValue(
	value: string | undefined
): CookieConsentPreferences | null {
	if (!value) return null;
	try {
		const params = new URLSearchParams(value);
		const version = params.get('v');
		if (version !== VERSION && version !== '3.0.0' && version !== '2.0.0') return null;
		const analytics = params.get('a') === '1';
		const marketing = params.get('m') === '1';
		const timestamp = Number(params.get('ts') || NaN);
		const expiresAt = Number(params.get('exp') || NaN);

		if (!Number.isFinite(expiresAt)) return null;
		if (!Number.isFinite(timestamp) || expiresAt <= now() || expiresAt <= timestamp) return null;

		return {
			necessary: true,
			analytics,
			marketing,
			version,
			timestamp,
			expiresAt
		};
	} catch {
		return null;
	}
}

function getCookieValue(name: string): string | undefined {
	if (typeof document === 'undefined') return undefined;
	const cookies = document.cookie ? document.cookie.split('; ') : [];
	for (const item of cookies) {
		const idx = item.indexOf('=');
		if (idx === -1) continue;
		const key = item.slice(0, idx);
		if (key !== name) continue;
		return item.slice(idx + 1);
	}
	return undefined;
}

function setConsentCookie(prefs: CookieConsentPreferences): void {
	if (typeof document === 'undefined') return;
	const maxAge = Math.max(0, Math.floor((prefs.expiresAt - now()) / 1000));
	const value = serializeConsentCookieValue(prefs);
	const parts = [
		`${COOKIE_CONSENT_COOKIE_NAME}=${value}`,
		`Path=/`,
		`Max-Age=${maxAge}`,
		`SameSite=Lax`
	];
	if (typeof location !== 'undefined' && location.protocol === 'https:') {
		parts.push('Secure');
	}
	document.cookie = parts.join('; ');
}

export function loadConsent(): CookieConsentPreferences | null {
	if (typeof window === 'undefined') return null;
	let choice: CookieConsentPreferences | null = null;
	try {
		choice = parseConsentCookieValue(getCookieValue(COOKIE_CONSENT_COOKIE_NAME));
	} catch {
		// Cookies can be unavailable even when local storage is writable.
	}
	try {
		const refusal = parseConsentCookieValue(window.localStorage.getItem(REFUSAL_KEY) ?? undefined);
		if (refusal?.analytics === false && (!choice || refusal.timestamp >= choice.timestamp))
			return refusal;
	} catch {
		// Use the browser cookie when local storage is blocked.
	}
	return choice;
}

function saveConsent(prefs: CookieConsentPreferences): void {
	if (typeof window === 'undefined') return;
	try {
		setConsentCookie(prefs);
	} catch {
		// Still persist a refusal if cookies are disabled.
	}
	try {
		if (prefs.analytics) window.localStorage.removeItem(REFUSAL_KEY);
		else window.localStorage.setItem(REFUSAL_KEY, serializeConsentCookieValue(prefs));
		window.localStorage.removeItem('cookie-consent:v1');
		window.localStorage.setItem('cookie-consent:changed', String(prefs.timestamp));
	} catch {
		/* noop */
	}
}

export function savePreferences(
	prefs: Omit<CookieConsentPreferences, 'version' | 'timestamp' | 'expiresAt' | 'necessary'>,
	timestamp = now()
): CookieConsentPreferences {
	const next: CookieConsentPreferences = {
		necessary: true,
		analytics: prefs.analytics,
		marketing: prefs.marketing,
		version: VERSION,
		timestamp,
		expiresAt: timestamp + daysToMs(TTL_DAYS)
	};
	saveConsent(next);
	temporaryRefusal = !prefs.analytics && loadConsent()?.analytics !== false;
	if (!prefs.analytics) clearMetrikaData();
	window.dispatchEvent(new Event('crone-cookie-consent'));
	return next;
}

const notice =
	'Мы используем cookie для работы сайта и анализа посещаемости. Вы можете изменить свой выбор в настройках cookie внизу страницы.';
export const notices = { 'opt-in': notice, 'opt-out': notice };
export function subscribeConsent(update: () => void) {
	const events = ['storage', 'crone-cookie-consent', 'pageshow', 'focus'];
	events.forEach(event => window.addEventListener(event, update));
	return () => events.forEach(event => window.removeEventListener(event, update));
}
export function clearMetrikaData() {
	try {
		for (const item of document.cookie.split(';')) {
			const name = item.split('=')[0].trim();
			if (!/^_ym_[a-z0-9_-]+$/i.test(name)) continue;
			const expired = name + '=; Max-Age=0; Path=/';
			document.cookie = expired;
			const labels = location.hostname.split('.');
			while (labels.length > 1) {
				document.cookie = expired + '; Domain=' + labels.join('.');
				labels.shift();
			}
		}
	} catch {
		/* Cookie access is restricted. */
	}
	for (const storageName of ['localStorage', 'sessionStorage'] as const) {
		try {
			const storage = window[storageName];
			for (const key of Object.keys(storage)) {
				if (key.startsWith('_ym') || key.startsWith('crone_project_')) storage.removeItem(key);
			}
		} catch {
			/* Storage access is restricted. */
		}
	}
}
export function analyticsAllowed(mode: ConsentMode) {
	const choice = loadConsent();
	if (temporaryRefusal) return false;
	return choice?.analytics ?? mode === 'opt-out';
}
