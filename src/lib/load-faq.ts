import { access, readFile } from 'node:fs/promises';
import path from 'node:path';

const FAQ_MARKDOWN_CANDIDATES = [
	path.join(process.cwd(), 'src', 'data', 'faq.md'),
	path.join(process.cwd(), 'crone-frontend', 'src', 'data', 'faq.md')
];

export async function loadFaqMarkdown() {
	for (const filePath of FAQ_MARKDOWN_CANDIDATES) {
		try {
			await access(filePath);
			return readFile(filePath, 'utf8');
		} catch {
			continue;
		}
	}

	throw new Error('FAQ markdown file not found');
}
