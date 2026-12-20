/**
 * The highlighter scripts look for each line number in the block's list of highlighted lines.
 * When the list is long and the code has many lines, checking the list once per line takes
 * lines multiplied by highlights comparisons, and a long list of numbers slowed the page down
 * for every line.
 *
 * Each block is highlighted in a child process, and the highlighted block is compared with the
 * same block without highlights. The highlight numbers are all after the last line of the code,
 * so a script that checks them one by one scans the whole list for every line.
 *
 * Run with `make test-js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const path = require( 'node:path' );
const { spawnSync } = require( 'node:child_process' );

const root = path.join( __dirname, '..', '..' );

// Highlights blocks in one process, so the times with and without highlights can be compared.
const child = `
const fs = require( 'fs' );
const { JSDOM } = require( 'jsdom' );
const { files, lines, count } = JSON.parse( process.argv[ 1 ] );
const { window } = new JSDOM( '<!doctype html><body></body>', { runScripts: 'outside-only' } );
files.forEach( ( file ) => window.eval( fs.readFileSync( file, 'utf8' ) ) );
function highlight( className, code ) {
	const pre = window.document.createElement( 'pre' );
	pre.className = className;
	pre.textContent = code;
	window.document.body.appendChild( pre );
	const start = Date.now();
	window.SyntaxHighlighter.highlight( {}, pre );
	return Date.now() - start;
}
const code = 'x\\n'.repeat( lines );
const numbers = Array.from( { length: count }, ( _, i ) => lines + 1 + i ).join( ',' );
const plain = highlight( 'brush: plain; gutter: true', code );
const highlighted = highlight( 'brush: plain; gutter: true; highlight: [' + numbers + ']', code );
highlight( 'brush: plain; highlight: [2]', 'a\\nb\\nc' );
const blocks = window.document.querySelectorAll( '.syntaxhighlighter' );
const small = [ ...blocks[ blocks.length - 1 ].querySelectorAll( '.highlighted' ) ]
	.map( ( line ) => line.textContent.trim() )
	.join( ' ' );
process.stdout.write( JSON.stringify( { plain, highlighted, small } ) );
`;

const libraries = {
	v2: [ 'syntaxhighlighter2/scripts/shCore.js', 'syntaxhighlighter2/scripts/shBrushPlain.js' ],
	v3: [ 'syntaxhighlighter3/scripts/shCore.js', 'syntaxhighlighter3/scripts/shBrushPlain.js' ],
};

const lines = 4000;
const count = 100000;

for ( const version of [ 'v2', 'v3' ] ) {
	test( `${ version } highlights a long list of lines quickly`, () => {
		const files = libraries[ version ].map( ( file ) => path.join( root, file ) );
		const result = spawnSync(
			process.execPath,
			[ '-e', child, JSON.stringify( { files, lines, count } ) ],
			{ cwd: root, encoding: 'utf8', timeout: 15000 }
		);

		assert.equal( result.error, undefined, 'Highlighting took more than 15 seconds' );
		assert.equal( result.status, 0, result.stderr );

		const { plain, highlighted, small } = JSON.parse( result.stdout );

		assert.ok( highlighted < plain * 2, `Highlighting took ${ highlighted } ms with highlights and ${ plain } ms without` );
		assert.ok( small.includes( 'b' ), small );
	} );
}
