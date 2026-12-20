/**
 * The highlighter scripts read parameters from the class of any <pre> with a "brush:" class,
 * including <pre> tags written by hand in a post, which never go through the plugin's shortcode
 * limits. The scripts loop as many times as tab-size and pad-line-numbers say, so a huge number
 * freezes the tab.
 *
 * Each block is highlighted in a child process, because a loop that runs away can't be interrupted.
 *
 * Run with `make test-js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const path = require( 'node:path' );
const { spawnSync } = require( 'node:child_process' );

const root = path.join( __dirname, '..', '..' );

// Highlights a <pre> with the real library in jsdom, then prints how long it took and what it made.
const child = `
const fs = require( 'fs' );
const { JSDOM } = require( 'jsdom' );
const { files, className, code } = JSON.parse( process.argv[ 1 ] );
const { window } = new JSDOM( '<!doctype html><body></body>', { runScripts: 'outside-only' } );
files.forEach( ( file ) => window.eval( fs.readFileSync( file, 'utf8' ) ) );
const pre = window.document.createElement( 'pre' );
pre.className = className;
pre.textContent = code;
window.document.body.appendChild( pre );
const start = Date.now();
window.SyntaxHighlighter.highlight( {}, pre );
const ms = Date.now() - start;
const html = window.document.querySelector( '.syntaxhighlighter' ).innerHTML.replace( / id="[^"]*"/g, '' );
const text = [ ...window.document.querySelectorAll( '.line' ) ]
	.map( ( line ) => line.textContent.replace( /\\u00a0/g, ' ' ) )
	.join( '\\n' );
process.stdout.write( JSON.stringify( { ms, html, text } ) );
`;

const libraries = {
	v2: [ 'syntaxhighlighter2/scripts/shCore.js', 'syntaxhighlighter2/scripts/shBrushPlain.js' ],
	v3: [ 'syntaxhighlighter3/scripts/shCore.js', 'syntaxhighlighter3/scripts/shBrushPlain.js' ],
};

/**
 * Highlights code in a child process that is stopped after 3 seconds.
 *
 * @param {string} version   The library version to load: v2 or v3.
 * @param {string} className The class of the <pre> to highlight.
 * @param {string} code      The code to highlight.
 * @return {{timedOut: boolean, ms: number, html: string, text: string}} How long highlighting took and what it made.
 */
function highlight( version, className, code = 'a\tb\nc' ) {
	const files = libraries[ version ].map( ( file ) => path.join( root, file ) );
	const result = spawnSync(
		process.execPath,
		[ '-e', child, JSON.stringify( { files, className, code } ) ],
		{ cwd: root, encoding: 'utf8', timeout: 3000 }
	);

	if ( result.error && 'ETIMEDOUT' === result.error.code ) {
		return { timedOut: true };
	}

	assert.equal( result.status, 0, result.stderr );
	return { timedOut: false, ...JSON.parse( result.stdout ) };
}

for ( const version of [ 'v2', 'v3' ] ) {
	test( `${ version } limits tab-size`, () => {
		const huge = highlight( version, 'brush: plain; smart-tabs: false; tab-size: 200000000' );
		const limit = highlight( version, 'brush: plain; smart-tabs: false; tab-size: 32' );

		assert.equal( huge.timedOut, false, 'Highlighting took more than 3 seconds' );
		assert.ok( huge.ms < 1000, `Highlighting took ${ huge.ms } ms` );
		assert.equal( huge.html, limit.html );
	} );

	test( `${ version } limits pad-line-numbers`, () => {
		const huge = highlight( version, 'brush: plain; pad-line-numbers: 200000000' );
		const limit = highlight( version, 'brush: plain; pad-line-numbers: 20' );

		assert.equal( huge.timedOut, false, 'Highlighting took more than 3 seconds' );
		assert.ok( huge.ms < 1000, `Highlighting took ${ huge.ms } ms` );
		assert.equal( huge.html, limit.html );
	} );

	test( `${ version } keeps smaller parameter values`, () => {
		const tab = highlight( version, 'brush: plain; smart-tabs: false; tab-size: 2', 'a\tb' );
		const pad = highlight( version, 'brush: plain; pad-line-numbers: 3', 'x' );

		assert.ok( tab.text.includes( 'a  b' ), tab.text );
		assert.ok( pad.text.includes( '001' ), pad.text );
	} );
}
