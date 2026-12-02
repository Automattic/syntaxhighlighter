/**
 * The "print" button of the SyntaxHighlighter 2.x library copies a highlighted block into an iframe.
 * Any <pre> with a "brush:" class is highlighted, including ones written by hand in a post, so its
 * parameters can't be trusted.
 *
 * Run with `make test-js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const { JSDOM, VirtualConsole } = require( 'jsdom' );

const scripts = path.join( __dirname, '..', '..', 'syntaxhighlighter2', 'scripts' );

/**
 * Highlights a <pre> with the 2.x library, clicks its print button and returns the document printed.
 *
 * @param {string} preHtml The <pre> as it is in the post.
 * @return {Document} The print iframe's document.
 */
function printBlock( preHtml ) {
	// jsdom can't print, and says so on the console
	const virtualConsole = new VirtualConsole();
	const dom = new JSDOM( `<!doctype html><body>${ preHtml }</body>`, { runScripts: 'outside-only', virtualConsole } );
	const { window } = dom;

	window.eval( fs.readFileSync( path.join( scripts, 'shCore.js' ), 'utf8' ) );
	window.eval( fs.readFileSync( path.join( scripts, 'shBrushPhp.js' ), 'utf8' ) );
	window.SyntaxHighlighter.highlight( {}, window.document.querySelector( 'pre' ) );

	const highlighter = Object.values( window.SyntaxHighlighter.vars.highlighters )[ 0 ];
	highlighter.toolbarCommands.printSource.execute();

	return window.SyntaxHighlighter.vars.printFrame.contentWindow.document;
}

test( 'the print button prints the highlighted code', () => {
	const doc = printBlock( '<pre class="brush: php; toolbar: true; class-name: \'my-code\'">echo 1;</pre>' );
	const printed = doc.body.children;

	assert.equal( printed.length, 1 );
	assert.deepEqual( printed[ 0 ].className.split( /\s+/ ), [ 'syntaxhighlighter', 'my-code', 'printing' ] );
	assert.match( printed[ 0 ].textContent, /echo 1;/ );
} );

test( 'a class-name parameter with HTML in it adds no HTML to the printed page', () => {
	const doc = printBlock(
		'<pre class="brush: php; toolbar: true; class-name: \'&quot;&gt;&lt;img src=x onerror=alert(1)&gt;\'">echo 1;</pre>'
	);
	const printed = doc.body.children;

	assert.equal( printed.length, 1 );
	assert.deepEqual( printed[ 0 ].getAttributeNames(), [ 'class' ] );
	assert.equal( doc.querySelector( 'img' ), null );
	assert.doesNotMatch( printed[ 0 ].className, /[<>"]/ );
} );
