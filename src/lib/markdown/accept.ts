type Representation = 'html' | 'markdown' | 'unacceptable';

type Preference = { specificity: number; quality: number };

const qualityValue = /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/;
const quotedStringOrComma = /"(?:[^"\\]|\\.)*"|,/g;
const quotedStringOrSemicolon = /"(?:[^"\\]|\\.)*"|;/g;

function splitHeader(value: string, separator: ',' | ';') {
	const pattern = separator === ',' ? quotedStringOrComma : quotedStringOrSemicolon;
	const parts: string[] = [];
	let start = 0;
	for (const match of value.matchAll(pattern)) {
		if (match[0] !== separator) continue;
		parts.push(value.slice(start, match.index));
		start = match.index + 1;
	}
	parts.push(value.slice(start));
	return parts;
}

function readMediaRange(value: string) {
	const [mediaType, ...parameters] = splitHeader(value.toLowerCase(), ';');
	let quality = 1;
	let parameterCount = 0;
	for (const parameter of parameters) {
		const [name, rawValue] = parameter.split('=', 2).map(part => part.trim());
		if (name === 'q') {
			quality = rawValue && qualityValue.test(rawValue) ? Number(rawValue) : 0;
			break;
		}
		// Both representations are served as UTF-8.
		if (name !== 'charset' || !['utf-8', '"utf-8"'].includes(rawValue)) return null;
		parameterCount = 1;
	}
	return { mediaType: mediaType.trim(), quality, parameterCount };
}

export function negotiateAccept(header: string | null): Representation {
	if (header === null) return 'html';

	const html: Preference = { specificity: -1, quality: 0 };
	const markdown: Preference = { specificity: -1, quality: 0 };
	for (const value of splitHeader(header, ',')) {
		const range = readMediaRange(value);
		if (!range) continue;
		const { mediaType, quality, parameterCount } = range;
		const exact = mediaType === 'text/html' || mediaType === 'text/markdown';
		if (!exact && mediaType !== 'text/*' && mediaType !== '*/*') continue;

		const specificity = (exact ? 4 : mediaType === 'text/*' ? 2 : 0) + parameterCount;
		const matches = !exact ? [html, markdown] : [mediaType === 'text/html' ? html : markdown];
		for (const preference of matches) {
			if (
				specificity > preference.specificity ||
				(specificity === preference.specificity && quality > preference.quality)
			) {
				preference.specificity = specificity;
				preference.quality = quality;
			}
		}
	}

	if (html.quality === 0 && markdown.quality === 0) return 'unacceptable';
	return markdown.quality > html.quality ||
		(markdown.quality === html.quality && markdown.specificity >= 4)
		? 'markdown'
		: 'html';
}
