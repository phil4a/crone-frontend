const { htmlToDOM, Element } = require('html-react-parser');

function inspect(html) {
	const errors = [],
		headings = [];
	let mains = 0,
		h1s = 0;
	const text = node => node.data || (node.children || []).map(text).join('');
	function walk(nodes, inMain = false, inArticle = false, hidden = false, scope = { previous: 1 }) {
		for (const node of nodes) {
			if (!(node instanceof Element)) continue;
			const invisible =
				hidden ||
				'hidden' in node.attribs ||
				node.attribs['aria-hidden'] === 'true' ||
				/(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:;|$)/i.test(
					node.attribs.style || ''
				);
			if (node.name === 'main') {
				mains++;
				if (inMain) errors.push('nested main');
				if (invisible) errors.push('main is hidden');
			}
			if (node.name === 'h1') {
				h1s++;
				if (!inMain) errors.push('h1 outside main');
				if (!text(node).trim()) errors.push('empty h1');
				if (invisible) errors.push('h1 is hidden');
			}
			if (inMain && !inArticle && ['header', 'footer'].includes(node.name))
				errors.push(node.name + ' inside main');
			if (inMain && !invisible && /^h[1-6]$/.test(node.name)) {
				const level = Number(node.name[1]);
				headings.push({ level, text: text(node).trim() });
				if (level > scope.previous + 1)
					errors.push(
						'heading jump ' + scope.previous + ' -> ' + level + ': ' + text(node).slice(0, 65)
					);
				scope.previous = level;
			}
			const childScope = ['main', 'section', 'article', 'aside', 'nav'].includes(node.name)
				? { previous: node.name === 'main' ? 1 : scope.previous }
				: scope;
			walk(
				node.children,
				inMain || node.name === 'main',
				inArticle || node.name === 'article',
				invisible,
				childScope
			);
		}
	}
	walk(htmlToDOM(html));
	if (mains !== 1) errors.push('main count ' + mains);
	if (h1s !== 1) errors.push('h1 count ' + h1s);
	return { errors, headings };
}

module.exports = { inspect };
