import serialize from 'dom-serializer';
import { Element, htmlToDOM } from 'html-react-parser';

export function semanticContent(html: string, base = 2, excerpt = false): string {
	const nodes = htmlToDOM(html);
	const levels: number[] = [];
	function visit(items: readonly unknown[]) {
		for (const node of items) {
			if (!(node instanceof Element)) continue;
			if (node.name === 'main') node.name = 'div';
			if (/^h[1-6]$/.test(node.name)) {
				const original = node.name;
				node.attribs.class = [node.attribs.class, 'cms-heading-' + original]
					.filter(Boolean)
					.join(' ');
				const source = Number(original[1]);
				while (levels.length && levels[levels.length - 1] >= source) levels.pop();
				levels.push(source);
				node.name = excerpt ? 'p' : 'h' + Math.min(6, base + levels.length - 1);
			}
			visit(node.children);
		}
	}
	visit(nodes);
	return serialize(nodes);
}
