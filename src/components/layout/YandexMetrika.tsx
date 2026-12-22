'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import { useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import { ConsentModeContext } from '@/components/layout/CookieConsent';

import {
	analyticsAllowed,
	clearMetrikaData,
	loadConsent,
	subscribeConsent
} from '@/lib/cookies/consent';

declare global {
	interface Window {
		ym?: (...args: unknown[]) => void;
	}
}

const PROJECT_VIEWS_SLUGS_KEY = 'crone_project_viewed_slugs';
const PROJECT_3_PAGES_GOAL_SENT_KEY = 'crone_project_3_pages_goal_sent';
const PROJECT_3_PAGES_GOAL_PENDING_KEY = 'crone_project_3_pages_goal_pending';

function getYandexMetrikaId(): number | null {
	const raw = process.env.NEXT_PUBLIC_YM_ID;
	if (!raw) return null;

	const parsed = Number.parseInt(raw, 10);
	if (!Number.isFinite(parsed)) return null;

	return parsed;
}

export const YandexMetrika = () => {
	const metrikaId = useMemo(() => getYandexMetrikaId(), []);
	const mode = useContext(ConsentModeContext);
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const lastTrackedUrlRef = useRef<string | null>(null);

	const consent = useSyncExternalStore(
		subscribeConsent,
		() => analyticsAllowed(mode),
		() => false
	);
	const enabled = consent && process.env.NODE_ENV === 'production' && Boolean(metrikaId);

	useEffect(() => {
		if (!enabled) {
			if (loadConsent()?.analytics === false) clearMetrikaData();
			return;
		}
		const stop = () => {
			if (analyticsAllowed(mode)) return;
			window.ym?.(metrikaId, 'destruct');
			clearMetrikaData();
			if (mode === 'opt-in' || loadConsent()?.analytics === false) window.location.reload();
		};
		const unsubscribe = subscribeConsent(stop);
		const timer = setInterval(stop, 60000);
		stop();
		return () => {
			unsubscribe();
			clearInterval(timer);
		};
	}, [enabled, mode, metrikaId]);
	const currentUrl = useMemo(() => {
		const query = searchParams?.toString();
		return query ? `${pathname}?${query}` : pathname;
	}, [pathname, searchParams]);

	useEffect(() => {
		if (!enabled || !metrikaId) return;
		if (typeof window === 'undefined') return;

		const tryFireGoal = () => {
			if (sessionStorage.getItem(PROJECT_3_PAGES_GOAL_SENT_KEY) === '1') return;
			if (sessionStorage.getItem(PROJECT_3_PAGES_GOAL_PENDING_KEY) !== '1') return;
			if (!analyticsAllowed(mode) || typeof window.ym !== 'function') return;

			window.ym(metrikaId, 'reachGoal', 'project_3_pages');
			sessionStorage.setItem(PROJECT_3_PAGES_GOAL_SENT_KEY, '1');
			sessionStorage.removeItem(PROJECT_3_PAGES_GOAL_PENDING_KEY);
		};

		try {
			tryFireGoal();

			if (!pathname.startsWith('/project/')) return;
			if (sessionStorage.getItem(PROJECT_3_PAGES_GOAL_SENT_KEY) === '1') return;

			const slug = pathname.split('/')[2] ?? '';
			if (!slug) return;

			const raw = sessionStorage.getItem(PROJECT_VIEWS_SLUGS_KEY);
			const parsed = raw ? (JSON.parse(raw) as unknown) : [];
			const existing = Array.isArray(parsed)
				? parsed.filter((value): value is string => typeof value === 'string')
				: [];

			if (!existing.includes(slug)) {
				existing.push(slug);
				sessionStorage.setItem(PROJECT_VIEWS_SLUGS_KEY, JSON.stringify(existing));
			}

			if (existing.length >= 3) {
				sessionStorage.setItem(PROJECT_3_PAGES_GOAL_PENDING_KEY, '1');
				tryFireGoal();
			}
		} catch {
			return;
		}
	}, [enabled, metrikaId, pathname, mode]);

	useEffect(() => {
		if (!enabled || !metrikaId) return;
		if (typeof window === 'undefined') return;
		if (lastTrackedUrlRef.current === null) {
			lastTrackedUrlRef.current = currentUrl;
			return;
		}
		if (lastTrackedUrlRef.current === currentUrl) return;
		if (!analyticsAllowed(mode) || typeof window.ym !== 'function') return;

		lastTrackedUrlRef.current = currentUrl;
		window.ym(metrikaId, 'hit', currentUrl);
	}, [currentUrl, enabled, metrikaId, mode]);

	if (!enabled || !metrikaId) return null;

	return (
		<>
			<Script
				id='yandex-metrika'
				strategy='afterInteractive'
			>{`
				(function(m,e,t,r,i,k,a){
					m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
					m[i].l=1*new Date();
					for (var j = 0; j < document.scripts.length; j++) {
						if (document.scripts[j].src === r) { return; }
					}
					k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
				})(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

				ym(${metrikaId}, "init", {
					webvisor:false,
					clickmap:false,
					referrer: document.referrer,
					url: location.href,
					trackLinks:false,
					accurateTrackBounce:true
				});
			`}</Script>
		</>
	);
};
