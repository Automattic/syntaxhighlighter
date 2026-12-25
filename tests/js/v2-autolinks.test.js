/**
 * The SyntaxHighlighter 2.x library turns URLs in highlighted code into links. Only web addresses
 * in highlighted code become links.
 *
 * Run with `make test-js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { JSDOM } = require( 'jsdom' );

const scripts = path.join( __dirname, '..', '..', 'syntaxhighlighter2', 'scripts' );

/**
 * Highlights code with the 2.x library and returns where the links in it go.
 *
 * @param {string} codeHtml The code, HTML encoded as it is in the post.
 * @return {string[]} The href of each link in the code.
 */
function linksIn( codeHtml ) {
	const { window } = new JSDOM( `<!doctype html><body><pre class="brush: plain; toolbar: false;">${ codeHtml }</pre></body>`, {
		runScripts: 'outside-only',
	} );

	window.eval( fs.readFileSync( path.join( scripts, 'shCore.js' ), 'utf8' ) );
	window.eval( fs.readFileSync( path.join( scripts, 'shBrushPlain.js' ), 'utf8' ) );
	window.SyntaxHighlighter.highlight( {}, window.document.querySelector( 'pre' ) );

	// Fail if the code wasn't highlighted, as it would have no links then either
	const highlighted = window.document.querySelector( '.syntaxhighlighter' );
	assert.ok( highlighted );

	return Array.from( highlighted.querySelectorAll( 'a' ), ( link ) => link.getAttribute( 'href' ) );
}

test( 'web addresses in code become links', () => {
	assert.deepEqual(
		linksIn( 'http://example.com/a\n&lt;https://example.com/b?c=d&gt;\nHTTPS://EXAMPLE.COM/\nftp://example.com/e' ),
		[ 'http://example.com/a', 'https://example.com/b?c=d', 'HTTPS://EXAMPLE.COM/', 'ftp://example.com/e' ]
	);
} );

test( 'addresses that are not web addresses stay as text', () => {
	assert.deepEqual(
		linksIn( 'javascript://%0Avoid%280%29\n&lt;JavaScript://%0Avoid%280%29&gt;\nvbscript://a\ndata://text/html,a' ),
		[]
	);
} );
