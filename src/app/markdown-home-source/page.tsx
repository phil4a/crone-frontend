import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { HomeContent } from '@/components/features/home/HomeContent';

import { markdownSourceToken } from '@/lib/markdown/source-token';

export default async function MarkdownHomeSource() {
	if ((await headers()).get('x-markdown-source') !== markdownSourceToken) notFound();
	return <HomeContent full />;
}
