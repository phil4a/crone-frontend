import { Element, Text, htmlToDOM } from 'html-react-parser';

import { SITE_URL } from '@/config/site.config';

export const siteOrigin = new URL(SITE_URL || 'https://crone-group.ru').origin;
export const staticPages = new Set([
	'/',
	'/about',
	'/services',
	'/services/design',
	'/services/altay',
	'/contacts',
	'/faq',
	'/karta-sajta',
	'/projects',
	'/house-projects',
	'/articles',
	'/privacy-policy',
	'/cookies-policy',
	'/user-agreement'
]);
const detailPage = /^\/(?:articles|project)\/[^/]+$/;

export function markdownPath(path: string) {
	return path === '/' ? '/index.md' : path + '.md';
}

export function linkTarget(href: string, page: string) {
	try {
		const url = new URL(href, new URL(page, siteOrigin));
		if (!['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol)) return null;
		const path = url.pathname.replace(/\/$/, '') || '/';
		if (url.origin === siteOrigin && (staticPages.has(path) || detailPage.test(path))) {
			url.pathname = markdownPath(path);
			url.search = '';
		}
		return url.href;
	} catch {
		return null;
	}
}

export function escapeText(text: string) {
	return text.replace(/[\\`*_[\]<>|]/g, '\\$&');
}

export function markdownLink(label: string, href: string, page: string) {
	const target = linkTarget(href, page);
	return target ? `[${label}](<${target}>)` : label;
}

function rawText(node: unknown): string {
	if (node instanceof Text) return node.data;
	return node instanceof Element ? node.children.map(rawText).join('') : '';
}

const ignored = new Set([
	'script',
	'style',
	'svg',
	'iframe',
	'template',
	'noscript',
	'form',
	'button',
	'nav',
	'input'
]);

export function htmlMarkdown(html: string, page: string, mainOnly = false) {
	const roots = htmlToDOM(html);
	function findMain(nodes: readonly unknown[]): Element | undefined {
		for (const node of nodes) {
			if (!(node instanceof Element)) continue;
			if (node.name === 'main') return node;
			const main = findMain(node.children);
			if (main) return main;
		}
	}
	function render(node: unknown): string {
		if (node instanceof Text) return escapeText(node.data.replace(/\s+/g, ' '));
		if (
			!(node instanceof Element) ||
			ignored.has(node.name) ||
			'hidden' in node.attribs ||
			node.attribs['aria-hidden'] === 'true'
		)
			return '';
		if (node.name === 'pre' || node.name === 'code') {
			const content = rawText(node);
			const fence = '`'.repeat(
				Math.max(
					node.name === 'pre' ? 3 : 1,
					...(content.match(/`+/g) ?? []).map(run => run.length + 1)
				)
			);
			return node.name === 'pre'
				? `\n\n${fence}\n${content}\n${fence}\n\n`
				: `${fence} ${content} ${fence}`;
		}
		if (node.name === 'table') {
			const rows = node.children
				.flatMap(child =>
					child instanceof Element && ['tbody', 'thead', 'tfoot'].includes(child.name)
						? child.children
						: [child]
				)
				.filter((child): child is Element => child instanceof Element && child.name === 'tr')
				.map(row =>
					row.children
						.filter(
							(cell): cell is Element => cell instanceof Element && ['td', 'th'].includes(cell.name)
						)
						.map(cell => cell.children.map(render).join('').replace(/\s+/g, ' ').trim())
				);
			const columns = Math.max(0, ...rows.map(row => row.length));
			if (!columns) return '';
			rows.splice(1, 0, Array<string>(columns).fill('---'));
			return (
				'\n\n' +
				rows
					.map(
						row =>
							'| ' +
							Array.from({ length: columns }, (_, index) => row[index] ?? '').join(' | ') +
							' |'
					)
					.join('\n') +
				'\n\n'
			);
		}
		if (node.name === 'img') return '';
		const body = node.children.map(render).join('');
		if (node.name === 'br') return '\n';
		if (!body.trim()) return body;
		if (/^h[1-6]$/.test(node.name))
			return `\n\n${'#'.repeat(Number(node.name[1]))} ${body.trim()}\n\n`;
		if (node.name === 'a') return markdownLink(body.trim(), node.attribs.href || '', page);
		if (node.name === 'li') {
			const ordered = node.parent instanceof Element && node.parent.name === 'ol';
			const prefix = ordered ? '1. ' : '- ';
			return prefix + body.trim().replace(/\n/g, '\n' + ' '.repeat(prefix.length)) + '\n';
		}
		if (
			['p', 'div', 'section', 'article', 'ul', 'ol', 'blockquote', 'figcaption'].includes(node.name)
		) {
			return `\n\n${body.trim()}\n\n`;
		}
		return body;
	}
	const main = mainOnly ? findMain(roots) : null;
	return (mainOnly ? (main?.children ?? []) : roots)
		.map(render)
		.join('')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}
