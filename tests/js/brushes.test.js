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
const { files, brush, code, selector = 'code.string, code.color2' } = JSON.parse( process.argv[ 1 ] );
const { window } = new JSDOM( '<!doctype html><body></body>', { runScripts: 'outside-only' } );
files.forEach( ( file ) => window.eval( fs.readFileSync( file, 'utf8' ) ) );
const pre = window.document.createElement( 'pre' );
pre.className = 'brush: ' + brush;
pre.textContent = code;
window.document.body.appendChild( pre );
const start = Date.now();
window.SyntaxHighlighter.highlight( {}, pre );
const ms = Date.now() - start;
const parts = [ ...window.document.querySelectorAll( selector ) ].map( ( el ) => el.textContent );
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
 * @param {string}   [selector] Which coloured parts to return.
 * @return {{timedOut: boolean, ms: number, parts: string[]}} How long highlighting took, and the text of each string or CDATA section.
 */
function highlight( files, brush, code, selector ) {
	const result = spawnSync(
		process.execPath,
		[ '-e', child, JSON.stringify( { files: files.map( ( file ) => path.join( root, file ) ), brush, code, selector } ) ],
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
	'v2 Gherkin': [ libraries.v2( 'third-party-brushes/shBrushGherkin.js' ), 'gherkin' ],
	'v3 Gherkin': [ libraries.v3( 'third-party-brushes/shBrushGherkin.js' ), 'cucumber' ],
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
	[ 'v2 Gherkin', '""' + '\\'.repeat( 3000 ) ],
	[ 'v3 Gherkin', '"""' + '\n"'.repeat( 3000 ) ],
	[ 'v2 Gherkin', '```' + '\\`'.repeat( 3000 ) ],
	[ 'v3 Gherkin', '"' + '\\"'.repeat( 3000 ) ],
	[ 'v2 Gherkin', '<' + '&lt;'.repeat( 5000 ) ],
	[ 'v3 Gherkin', '&lt;a'.repeat( 20000 ) ],
	[ 'v2 Gherkin', '&lt;a'.repeat( 20000 ) ],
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
];

for ( const [ name, code, parts ] of closed ) {
	test( `${ name } colours ${ code }`, () => {
		const [ files, brush ] = brushes[ name ];

		assert.deepEqual( highlight( files, brush, code ).parts, parts );
	} );
}

const gherkin = [
	'@smoke @wip',
	'# full-line comment',
	'  # indented comment',
	'Feature: Free membership',
	'  Background:',
	'    Given a prior step',
	'  Scenario: trial period',
	'    Given I am on the "home" page',
	'    And I am on the "login" page',
	'    But I see no welcome message',
	'    * a star step',
	'    When I enter "secret" # trailing comment',
	'Scenario Outline: account access',
	'  Given an account with <balance>',
	'  When it has <number of items>',
	'  Then the options are',
	'    | level  | result            |',
	'    | <role> | <label:departure> |',
	'    """',
	'    some doc content; Given <no> plain',
	'    """',
	'    ```',
	'    tick content Given <no> plain',
	'    ```',
	'  Given &lt;balance&gt; and <other',
	'    | Given in prose |',
	'    &quot;&quot;&quot;',
	'    encoded doc content',
	'    &quot;&quot;&quot;',
	'    ``` inline content ``` still inline',
	'    Given after inline ticks',
	'Rule: enterprise feature',
	'Example: special',
	'Scenario Template: tmpl',
	'Scenarios: set',
].join( '\n' );

const gherkinParts = {
	comments: [ '# full-line comment', '# indented comment' ],
	string: [
		'"home"', '"login"', '"secret"',
		'"""', 'some doc content; Given <no> plain', '"""',
		'```', 'tick content Given <no> plain', '```',
		'&quot;&quot;&quot;', 'encoded doc content', '&quot;&quot;&quot;',
	],
	color1: [ '@smoke', '@wip' ],
	keyword: [
		'Feature', 'Background', 'Given', 'Scenario', 'Given', 'And', 'But', '*',
		'When', 'Scenario Outline', 'Given', 'When', 'Then', 'Given', 'Given',
		'Rule', 'Example',
		'Scenario Template', 'Scenarios',
	],
	value: [
		'<balance>', '<number of items>', '<role>', '<label:departure>',
		'&lt;balance&gt;',
	],
};

for ( const name of [ 'v2 Gherkin', 'v3 Gherkin' ] ) {
	for ( const [ css, parts ] of Object.entries( gherkinParts ) ) {
		test( `${ name } colours ${ css }`, () => {
			const [ files, brush ] = brushes[ name ];
			const result = highlight( files, brush, gherkin, `code.${ css }` );

			assert.deepEqual( result.parts, parts );
		} );
	}
}
