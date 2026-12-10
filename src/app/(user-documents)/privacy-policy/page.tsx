import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { markdownAlternates } from '@/lib/markdown/metadata';
import { DocumentText } from '@/components/layout/DocumentText';

import { loadDocument } from '@/lib/content-loaders';

const PAGE_URI = '/privacy-policy/';

export const revalidate = 86400;
export const dynamic = 'force-static';

export async function generateMetadata(): Promise<Metadata> {
	const { page } = await loadDocument(PAGE_URI);

	if (!page) {
		return {
			title: 'Политика конфиденциальности | Крона Групп',
			description: 'Политика в отношении обработки персональных данных ООО «Крона Групп».'
		};
	}

	return {
		alternates: markdownAlternates(PAGE_URI.replace(/\/$/, '')),
		title: page.seo?.title || page.title || 'Политика конфиденциальности',
		description: page.seo?.metaDesc || ''
	};
}

export default async function PrivacyPolicyPage() {
	const { page } = await loadDocument(PAGE_URI);

	if (!page) {
		notFound();
	}

	return <DocumentText page={page} />;
}
