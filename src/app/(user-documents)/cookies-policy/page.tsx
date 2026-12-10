import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { markdownAlternates } from '@/lib/markdown/metadata';
import { DocumentText } from '@/components/layout/DocumentText';

import { loadDocument } from '@/lib/content-loaders';

const PAGE_URI = '/cookies-policy/';

export const revalidate = 86400;
export const dynamic = 'force-static';

export async function generateMetadata(): Promise<Metadata> {
	const { page } = await loadDocument(PAGE_URI);

	return {
		alternates: markdownAlternates(PAGE_URI.replace(/\/$/, '')),
		title: page?.seo?.title || page?.title || 'Политика cookies | Крона Групп',
		description: page?.seo?.metaDesc || ''
	};
}

export default async function CookiesPolicyPage() {
	const { page } = await loadDocument(PAGE_URI);

	if (!page) {
		notFound();
	}

	return <DocumentText page={page} />;
}
