/**
 * Brush regular expressions run in the browser of everyone who views highlighted code, including the moderator
 * of a pending comment. A regex that backtracks exponentially when a string or a CDATA section isn't closed
 * freezes the tab.
 *
 * Each block is highlighted in a child process, because a regex that runs away can't be interrupted.
 *
 * Run with `make test-js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const path = require( 'node:path' );
const { spawnSync } = require( 'node:child_process' );

const root = path.join( __dirname, '..', '..' );

// Highlights the code with the real library and brush in jsdom, then prints how long it took and the coloured parts.
const child = `
const fs = require( 'fs' );
const { JSDOM } = require( 'jsdom' );
const { files, brush, code } = JSON.parse( process.argv[ 1 ] );
const { window } = new JSDOM( '<!doctype html><body></body>', { runScripts: 'outside-only' } );
files.forEach( ( file ) => window.eval( fs.readFileSync( file, 'utf8' ) ) );
const pre = window.document.createElement( 'pre' );
pre.className = 'brush: ' + brush;
pre.textContent = code;
window.document.body.appendChild( pre );
const start = Date.now();
window.SyntaxHighlighter.highlight( {}, pre );
const ms = Date.now() - start;
const partsSelector = process.argv[2] || 'code.string, code.color2';
const parts = [ ...window.document.querySelectorAll( partsSelector ) ].map( ( el ) => el.textContent );
process.stdout.write( JSON.stringify( { ms, parts } ) );
`;

const libraries = {
	v2: ( brushFile ) => [ 'syntaxhighlighter2/scripts/shCore.js', brushFile ],
	v3: ( brushFile ) => [ 'syntaxhighlighter3/scripts/shCore.js', brushFile ],
};

/**
 * Highlights code in a child process that is stopped after 3 seconds.
 *
 * @param {string[]} files The library and brush files to load.
 * @param {string}   brush The brush alias.
 * @param {string}   code  The code to highlight.
 * @param {string}   [selector] CSS selector for the token parts to collect. Defaults to strings only.
 * @return {{timedOut: boolean, ms: number, parts: string[]}} How long highlighting took, and the text of each matched token.
 */
function highlight( files, brush, code, selector = '' ) {
	const result = spawnSync(
		process.execPath,
		[ '-e', child, JSON.stringify( { files: files.map( ( file ) => path.join( root, file ) ), brush, code } ), selector ],
		{ cwd: root, encoding: 'utf8', timeout: 3000 }
	);

	if ( result.error && 'ETIMEDOUT' === result.error.code ) {
		return { timedOut: true };
	}

	assert.equal( result.status, 0, result.stderr );
	return { timedOut: false, ...JSON.parse( result.stdout ) };
}

const brushes = {
	'v2 Python': [ libraries.v2( 'syntaxhighlighter2/scripts/shBrushPython.js' ), 'python' ],
	'v3 Python': [ libraries.v3( 'syntaxhighlighter3/scripts/shBrushPython.js' ), 'python' ],
	'v2 Objective-C': [ libraries.v2( 'third-party-brushes/shBrushObjC.js' ), 'objc' ],
	'v3 Objective-C': [ libraries.v3( 'third-party-brushes/shBrushObjC.js' ), 'objc' ],
	'v3 PowerShell': [ libraries.v3( 'syntaxhighlighter3/scripts/shBrushPowerShell.js' ), 'powershell' ],
	'v2 XML': [ libraries.v2( 'syntaxhighlighter2/scripts/shBrushXml.js' ), 'xml' ],
	'v3 XML': [ libraries.v3( 'syntaxhighlighter3/scripts/shBrushXml.js' ), 'xml' ],
	'v2 Kotlin': [ libraries.v2( 'third-party-brushes/shBrushKotlin.js' ), 'kotlin' ],
	'v3 Kotlin': [ libraries.v3( 'third-party-brushes/shBrushKotlin.js' ), 'kotlin' ],
};

// Code that a regex can't finish matching, so it tries every way to split it.
const unclosed = [
	[ 'v2 Python', 'x = "' + '.'.repeat( 5000 ) ],
	[ 'v2 Python', "x = '" + '.'.repeat( 5000 ) ],
	[ 'v3 Python', 'x = "' + '.'.repeat( 5000 ) ],
	[ 'v3 Python', "x = '" + '.'.repeat( 5000 ) ],
	[ 'v2 Objective-C', '@"' + '.'.repeat( 5000 ) ],
	[ 'v3 Objective-C', '@"' + '.'.repeat( 5000 ) ],
	[ 'v3 PowerShell', '"' + '$()'.repeat( 5000 ) ],
	[ 'v2 XML', '<![x[' + ' '.repeat( 5000 ) + 'x' ],
	[ 'v3 XML', '<![x[' + ' '.repeat( 5000 ) + 'x' ],
	[ 'v2 Kotlin', 'val s = "' + '.'.repeat( 5000 ) ],
	[ 'v3 Kotlin', 'val s = "' + '.'.repeat( 5000 ) ],
	[ 'v2 Kotlin', 'val s = """' + '.'.repeat( 5000 ) ],
	[ 'v3 Kotlin', 'val s = """' + '.'.repeat( 5000 ) ],
	[ 'v2 Kotlin', '/* comment /* nested ' + '.'.repeat( 5000 ) ],
	[ 'v3 Kotlin', '/* comment /* nested ' + '.'.repeat( 5000 ) ],
	[ 'v2 Kotlin', 'val s = "${"' + '.'.repeat( 5000 ) ],
	[ 'v3 Kotlin', 'val s = "${"' + '.'.repeat( 5000 ) ],
	[ 'v2 Kotlin', 'val s = "${' + '"a"'.repeat( 2500 ) ],
	[ 'v3 Kotlin', 'val s = "${' + '"a"'.repeat( 2500 ) ],
];

for ( const [ name, code ] of unclosed ) {
	test( `${ name } highlights an unclosed ${ JSON.stringify( code.slice( 0, 6 ) ) }… quickly`, () => {
		const [ files, brush ] = brushes[ name ];
		const result = highlight( files, brush, code );

		assert.equal( result.timedOut, false, 'Highlighting took more than 3 seconds' );
		assert.ok( result.ms < 1000, `Highlighting took ${ result.ms } ms` );
	} );
}

// Strings and CDATA sections are still coloured as a whole.
const closed = [
	[ 'v2 Python', 'x = "a\\"b" + \'it\\\'s\'', [ '"a\\"b"', "'it\\'s'" ] ],
	[ 'v3 Python', 'x = "a\\"b" + \'it\\\'s\'', [ '"a\\"b"', "'it\\'s'" ] ],
	[ 'v2 Objective-C', 'x = @"a\\"b";', [ '@"a\\"b"' ] ],
	[ 'v3 Objective-C', 'x = @"a\\"b";', [ '@"a\\"b"' ] ],
	[ 'v3 PowerShell', '"a $(Get-Date) b"', [ '"a $(Get-Date) b"' ] ],
	[ 'v3 PowerShell', '"a `" b"', [ '"a `" b"' ] ],
	[ 'v3 PowerShell', '"a "" b"', [ '"a "" b"' ] ],
	[ 'v2 XML', '<x><![CDATA[ a ]]></x>', [ '<![CDATA[ a ]]>' ] ],
	[ 'v3 XML', '<x><![CDATA[ a ]]></x>', [ '<![CDATA[ a ]]>' ] ],
	[ 'v2 Kotlin', 'val s = """raw "text" here"""', [ '"""raw "text" here"""' ] ],
	[ 'v3 Kotlin', 'val s = """raw "text" here"""', [ '"""raw "text" here"""' ] ],
	[ 'v2 Kotlin', 'val s = """a""""', [ '"""a""""' ] ],
	[ 'v3 Kotlin', 'val s = """a""""', [ '"""a""""' ] ],
	[ 'v2 Kotlin', 'val s = "${"/*"}"', [ '"${"/*"}"' ] ],
	[ 'v3 Kotlin', 'val s = "${"/*"}"', [ '"${"/*"}"' ] ],
	[ 'v2 Kotlin', 'val s = "${if (ok) "yes" else "no"}"', [ '"${if (ok) "yes" else "no"}"' ] ],
	[ 'v3 Kotlin', 'val s = "${if (ok) "yes" else "no"}"', [ '"${if (ok) "yes" else "no"}"' ] ],
	[ 'v2 Kotlin', 'val s = "${"}"}"', [ '"${"}"}"' ] ],
	[ 'v3 Kotlin', 'val s = "${"}"}"', [ '"${"}"}"' ] ],
];

for ( const [ name, code, parts ] of closed ) {
	test( `${ name } colours ${ code }`, () => {
		const [ files, brush ] = brushes[ name ];

		assert.deepEqual( highlight( files, brush, code ).parts, parts );
	} );
}

// Kotlin tokens are coloured the same way in the 2.x and 3.x cores.
const kotlinCode = [
	'package com.example.app',
	'',
	'import kotlin.math.max',
	'',
	'/**',
	' * Greets the user.',
	' */',
	'@Deprecated("Use greetAll instead")',
	'fun greet(name: String): String {',
	'    val message = "Hello, $name!"',
	'    val count: Int = 1_000',
	'    val ratio = 2.5f',
	"    val first = 'K'",
	'    val raw = """',
	'        Multi-line',
	'        text',
	'    """.trimIndent()',
	'    // A line comment',
	'    /* Block /* nested */ still comment */',
	'    /**/',
	'    /** outer /* inner */ still doc */',
	'    val unsigned = 1UL',
	'    return when (name) {',
	'        null -> message',
	'        else -> message + count',
	'    }',
	'}',
	'',
	'data class User(val id: Long, val active: Boolean = true)',
	'',
	'sealed class Result<out T>',
	'',
	'loop@ for (i in 0 until 10) {',
	'    if (i !in 1..3) break@loop',
	'}',
].join( '\n' );

const kotlinParts = {
	comments: [ '// A line comment', '/* Block /* nested */ still comment */', '/**/' ],
	preprocessor: [ '/**', '* Greets the user.', '*/', '/** outer /* inner */ still doc */' ],
	string: [ '"Use greetAll instead"', '"Hello, $name!"', '"""', 'Multi-line', 'text', '"""' ],
	keyword: [ 'package', 'import', 'fun', 'val', 'val', 'val', 'val', 'val', 'val', 'return', 'when', 'else', 'data', 'class', 'val', 'val', 'sealed', 'class', 'out', 'for', 'in', 'if', 'in' ],
	constants: [ 'null', 'true' ],
	color1: [ '@Deprecated', "'K'" ],
	color2: [ 'String', 'String', 'Int', 'Long', 'Boolean', 'loop@', 'break@loop' ],
	value: [ '1_000', '2.5f', '1UL', '0', '10', '1', '3' ],
};

for ( const name of [ 'v2 Kotlin', 'v3 Kotlin' ] ) {
	for ( const [ css, parts ] of Object.entries( kotlinParts ) ) {
		test( `${ name } colours ${ css }`, () => {
			const [ files, brush ] = brushes[ name ];

			assert.deepEqual( highlight( files, brush, kotlinCode, `code.${ css }` ).parts, parts );
		} );
	}
}
