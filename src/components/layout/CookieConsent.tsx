'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/Button';

import {
	VERSION,
	loadConsent,
	notice,
	savePreferences,
	subscribeConsent
} from '@/lib/cookies/consent';
import type { CookieConsentPreferences } from '@/types/cookies.types';

export function CookieSettingsButton() {
	return (
		<button
			type='button'
			className='underline underline-offset-2'
			onClick={() => window.dispatchEvent(new Event('open-cookie-settings'))}
		>
			Настройки cookie
		</button>
	);
}

export function CookieConsent({
	initialConsent
}: {
	initialConsent: CookieConsentPreferences | null;
}) {
	const decided = useSyncExternalStore(
		subscribeConsent,
		() => Boolean(loadConsent()),
		() => Boolean(initialConsent)
	);
	const [open, setOpen] = useState(false);
	const [error, setError] = useState(false);
	useEffect(() => {
		const show = () => setOpen(true);
		window.addEventListener('open-cookie-settings', show);
		return () => window.removeEventListener('open-cookie-settings', show);
	}, []);
	const [saving, setSaving] = useState(false);
	async function choose(analytics: boolean) {
		setSaving(true);
		setError(false);
		try {
			const receipt = fetch('/api/cookie-consent', {
				method: 'POST',
				credentials: 'omit',
				referrerPolicy: 'no-referrer',
				keepalive: true,
				signal: AbortSignal.timeout?.(6000),
				headers: { 'x-analytics-choice': analytics ? 'yes' : 'no', 'x-notice-version': VERSION }
			});
			if (analytics) {
				const response = await receipt;
				if (!response.ok) throw new Error();
				const { timestamp } = await response.json();
				if (!Number.isSafeInteger(timestamp)) throw new Error();
				savePreferences({ analytics, marketing: false }, timestamp);
			} else {
				void receipt.catch(() => {});
				savePreferences({ analytics, marketing: false });
			}
			if (loadConsent()?.analytics !== analytics) throw new Error();
			setOpen(false);
		} catch {
			setError(true);
		} finally {
			setSaving(false);
		}
	}
	if (decided && !open) return null;
	return (
		<section
			aria-label='Настройки cookie'
			className='fixed inset-x-2 bottom-2 z-50 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-light-beige bg-light-gray p-4 text-main md:inset-x-0 md:bottom-0 md:rounded-none'
		>
			<p className='text-sm md:max-w-[52%]'>
				{notice}{' '}
				<Link
					href='/cookies-policy/'
					className='underline'
				>
					Политика cookie
				</Link>
			</p>
			<Button
				type='button'
				size='sm'
				variant='secondary'
				disabled={saving}
				onClick={() => choose(true)}
			>
				Принять все cookie
			</Button>
			<Button
				type='button'
				size='sm'
				variant='secondary'
				disabled={saving}
				onClick={() => choose(false)}
			>
				Только необходимые
			</Button>
			{error && <p role='alert'>Не удалось сохранить выбор. Повторите попытку.</p>}
		</section>
	);
}
