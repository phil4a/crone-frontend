import { marked } from 'marked';

import { client } from '@/api/graphql';

import { escapeText, htmlMarkdown, markdownLink } from './format';
import { markdownSourceToken } from './source-token';
import {
	GetArticlesDocument,
	type GetArticlesQuery,
	GetRelatedProjectsDocument,
	type GetRelatedProjectsQuery
} from '@/graphql/generated';
import {
	initialProjectVariables,
	loadArticle,
	loadDocument,
	loadProject,
	loadProjectStats,
	loadProjects
} from '@/lib/content-loaders';
import { loadFaqMarkdown } from '@/lib/load-faq';
import { PRICE_NOTE, formatRubles } from '@/lib/projects/price';
import { getRandomProjects } from '@/lib/projects/utils';
import { semanticContent } from '@/lib/semantic-content';
import { transformGraphQLArticle, transformGraphQLProject } from '@/lib/transformers';
import type { Project } from '@/types/project.types';

const documents = new Set(['/privacy-policy', '/cookies-policy', '/user-agreement']);

function projectLink(project: Project, path: string) {
	return markdownLink(
		escapeText(project.title),
		'/project/' + encodeURIComponent(project.slug),
		path
	);
}

function projectFacts(project: Project) {
	return [
		project.specs.area && `площадь ${project.specs.area} м²`,
		project.specs.floor && `этажей: ${project.specs.floor}`,
		project.specs.bedrooms && `спален: ${project.specs.bedrooms}`,
		project.price && `тепловой контур — от ${formatRubles(project.price.total)}`
	]
		.filter(Boolean)
		.join(', ');
}

async function projectMarkdown(slug: string, path: string) {
	const { post } = await loadProject(slug);
	if (!post) return null;
	const project = transformGraphQLProject(post);
	const { specs, features } = project;
	const related = await client
		.request<GetRelatedProjectsQuery>(GetRelatedProjectsDocument, {
			tag: project.tags[0] || undefined,
			notIn: [project.globalId || '']
		})
		.catch(() => null);
	const relatedProjects = getRandomProjects(related?.posts?.nodes, 3);

	const media = [
		['Обложка', project.coverImage ? [project.coverImage] : []],
		['Планировка', project.galleries.plans],
		['Результат', project.galleries.result],
		['Процесс', project.galleries.process],
		['Видео', project.videos.gallery]
	] as const;
	return [
		'# ' + escapeText(project.title),
		htmlMarkdown(project.shortDescription, path),
		htmlMarkdown(semanticContent(project.description, 2), path),
		'## Характеристики',
		[
			projectFacts(project),
			specs.rooms && `жилых комнат: ${specs.rooms}`,
			specs.bathrooms && `ванных комнат: ${specs.bathrooms}`,
			features.terrace && 'терраса',
			features.garage && 'гараж',
			features.sauna && 'баня / хаммам / сауна'
		]
			.filter(Boolean)
			.join(', '),
		project.price && PRICE_NOTE,
		...media
			.filter(([, items]) => items.length)
			.map(
				([label, items]) =>
					'## ' +
					label +
					'\n\n' +
					items
						.map(
							(item, index) =>
								'- ' + markdownLink(escapeText(item.alt || `${label} ${index + 1}`), item.url, path)
						)
						.join('\n')
			),
		project.videos.main && markdownLink('Видео проекта', project.videos.main, path),
		markdownLink(
			'Как ухаживать за домом из клееного бруса',
			'/articles/uhod-za-domom-iz-kleenogo-brusa',
			path
		),
		relatedProjects.length &&
			'## Связанные проекты\n\n' +
				relatedProjects.map(item => '- ' + projectLink(item, path)).join('\n')
	]
		.filter(Boolean)
		.join('\n\n');
}

async function staticMarkdown(path: string) {
	const port = Number(process.env.PORT || 3000);
	const source = new URL(path === '/' ? '/markdown-home-source' : path, `http://127.0.0.1:${port}`);
	const response = await fetch(source, {
		headers: { 'x-markdown-source': markdownSourceToken },
		cache: 'no-store',
		redirect: 'error',
		signal: AbortSignal.timeout(20_000)
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`HTML source returned ${response.status}`);
	return htmlMarkdown(await response.text(), path, true);
}

export async function loadMarkdown(path: string) {
	const detail = /^\/(project|articles)\/([^/]+)$/.exec(path);
	if (detail) {
		const slug = decodeURIComponent(detail[2]);
		if (detail[1] === 'project') return projectMarkdown(slug, path);
		const { post } = await loadArticle(slug);
		if (!post) return null;
		const article = transformGraphQLArticle(post);
		return (
			'# ' +
			escapeText(article.title) +
			'\n\n' +
			htmlMarkdown(semanticContent(article.content, 2), path)
		);
	}
	if (documents.has(path)) {
		const { page } = await loadDocument(path + '/');
		if (!page) return null;
		return (
			'# ' +
			escapeText(page.title || '') +
			'\n\n' +
			htmlMarkdown(semanticContent(page.content || '', 2), path)
		);
	}
	if (path === '/faq') return htmlMarkdown(await marked.parse(await loadFaqMarkdown()), path);
	if (path === '/articles') {
		const { posts } = await client.request<GetArticlesQuery>(GetArticlesDocument, {
			first: 9,
			offset: 0,
			categoryName: 'articles'
		});
		return (
			'# Все статьи\n\n' +
			(posts?.nodes ?? [])
				.map(transformGraphQLArticle)
				.map(
					article =>
						'- ' +
						markdownLink(
							escapeText(article.title),
							'/articles/' + encodeURIComponent(article.slug),
							path
						)
				)
				.join('\n')
		);
	}
	if (path === '/projects' || path === '/house-projects') {
		const catalog = path === '/house-projects';
		const stats = catalog ? undefined : (await loadProjectStats()).projectStats;
		const { posts } = await loadProjects({ ...initialProjectVariables(stats, catalog), offset: 0 });
		return [
			catalog ? '# Проекты домов из клееного бруса' : '# Дома из клееного бруса',
			(posts?.nodes ?? [])
				.map(transformGraphQLProject)
				.map(project => {
					const facts = projectFacts(project);
					return '- ' + projectLink(project, path) + (facts ? ' — ' + facts : '');
				})
				.join('\n'),
			catalog && PRICE_NOTE,
			markdownLink('Все проекты на карте сайта', '/karta-sajta', path)
		]
			.filter(Boolean)
			.join('\n\n');
	}
	return staticMarkdown(path);
}
