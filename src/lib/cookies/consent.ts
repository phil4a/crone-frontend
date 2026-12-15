import type { CookieConsentPreferences } from '@/types/cookies.types';

export const COOKIE_CONSENT_COOKIE_NAME = 'crone_cookie_consent';
export const VERSION = '2.0.0';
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
		if (version !== VERSION) return null;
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
	try {
		const cookieValue = getCookieValue(COOKIE_CONSENT_COOKIE_NAME);
		return parseConsentCookieValue(cookieValue);
	} catch {
		return null;
	}
}

function saveConsent(prefs: CookieConsentPreferences): void {
	if (typeof window === 'undefined') return;
	try {
		setConsentCookie(prefs);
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
	window.dispatchEvent(new Event('crone-cookie-consent'));
	return next;
}

export const notice =
	'Мы используем cookie для работы сайта, а с вашего согласия — для анализа посещаемости. Изменить выбор можно внизу страницы.';
export function subscribeConsent(update: () => void) {
	const events = ['storage', 'crone-cookie-consent', 'pageshow', 'focus'];
	events.forEach(event => window.addEventListener(event, update));
	return () => events.forEach(event => window.removeEventListener(event, update));
}
export function analyticsAllowed() {
	return loadConsent()?.analytics === true;
}
