const assert = require('node:assert/strict');
const fs = require('node:fs');
const Module = require('node:module');
const ts = require('typescript');
const path = require('node:path');
const filename = path.resolve('src/lib/semantic-content.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
	compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true }
}).outputText;
const mod = new Module(filename, module);
mod.filename = filename;
mod.paths = module.paths;
mod._compile(compiled, filename);
const { semanticContent } = mod.exports;
const { htmlToDOM, Element } = require('html-react-parser');
function headings(html) {
	const result = [];
	function walk(nodes) {
		for (const n of nodes)
			if (n instanceof Element) {
				if (/^h[1-6]$/.test(n.name)) result.push(n.name);
				walk(n.children);
			}
	}
	walk(htmlToDOM(html));
	return result;
}
assert.deepEqual(headings(semanticContent('<h1>A</h1><h4>B</h4><h5>C</h5><h4>D</h4><h1>E</h1>')), [
	'h2',
	'h3',
	'h4',
	'h3',
	'h2'
]);
assert.deepEqual(headings(semanticContent('<h1>A</h1><h3>B</h3>', 3)), ['h3', 'h4']);
assert.deepEqual(headings(semanticContent('<h1>A</h1><h3>B</h3>', 3, true)), []);
assert.equal(semanticContent(''), '');
assert.deepEqual(headings(semanticContent('<h1>A</h1><h2>B</h2><h3>C</h3>', 5)), [
	'h5',
	'h6',
	'h6'
]);
const html = semanticContent(
	'<h4 id="anchor" class="original"><em>Title</em></h4><p><a href="/test">Link</a></p>'
);
assert.match(html, /id="anchor"/);
assert.match(html, /class="original cms-heading-h4"/);
assert.match(html, /<em>Title<\/em>/);
assert.match(html, /href="\/test"/);
const { inspect } = require('./lib/semantic-html.cjs');
assert.deepEqual(
	inspect('<main><h1>Page</h1><article><header><h2>Post</h2></header></article></main>').errors,
	[]
);
assert.ok(inspect('<main><h1 hidden>Page</h1></main>').errors.includes('h1 is hidden'));
assert.ok(inspect('<main aria-hidden="true"><h1>Page</h1></main>').errors.includes('h1 is hidden'));
assert.ok(
	inspect('<main><h1 style="display: none">Page</h1></main>').errors.includes('h1 is hidden')
);
assert.ok(
	inspect(
		'<main><h1>Page</h1><section><h2>A</h2><h3>B</h3></section><section><h4>C</h4></section></main>'
	).errors.some(e => e.startsWith('heading jump'))
);
assert.ok(inspect('<main><h1>A</h1><main><h1>B</h1></main></main>').errors.includes('nested main'));
assert.equal(
	semanticContent('<main><h1>Title</h1></main>'),
	'<div><h2 class="cms-heading-h1">Title</h2></div>'
);
console.log('CMS normalization and HTML structure checks passed');

const cacheFilename = path.resolve('src/lib/content-existence.ts');
const cacheModule = new Module(cacheFilename, module);
cacheModule.filename = cacheFilename;
cacheModule.paths = module.paths;
cacheModule._compile(
	ts.transpileModule(fs.readFileSync(cacheFilename, 'utf8'), {
		compilerOptions: { module: ts.ModuleKind.CommonJS }
	}).outputText,
	cacheFilename
);
const { createContentExistenceCheck } = cacheModule.exports;
(async () => {
	let time = 0,
		calls = 0;
	const exists = createContentExistenceCheck(
		async () => {
			calls++;
			return true;
		},
		() => time
	);
	assert.deepEqual(await Promise.all([exists('post'), exists('post')]), [true, true]);
	assert.equal(calls, 1);
	assert.equal(await exists('post'), true);
	assert.equal(calls, 1);
	time = 60_001;
	await exists('post');
	assert.equal(calls, 2);
	let missingCalls = 0;
	const missing = createContentExistenceCheck(
		async () => {
			missingCalls++;
			return false;
		},
		() => time
	);
	assert.equal(await missing('new-post'), false);
	assert.equal(await missing('new-post'), false);
	assert.equal(missingCalls, 1);
	time += 10_001;
	await missing('new-post');
	assert.equal(missingCalls, 2);
	let failedCalls = 0;
	const failed = createContentExistenceCheck(async () => {
		failedCalls++;
		throw Error('CMS offline');
	});
	assert.equal(await failed('post'), null);
	assert.equal(await failed('post'), null);
	assert.equal(failedCalls, 2);
	let boundedCalls = 0;
	const bounded = createContentExistenceCheck(async () => {
		boundedCalls++;
		return true;
	});
	for (let i = 0; i < 257; i++) await bounded(String(i));
	await bounded('0');
	assert.equal(boundedCalls, 258);
	console.log('Content existence cache checks passed');
})().catch(error => {
	console.error(error);
	process.exitCode = 1;
});
