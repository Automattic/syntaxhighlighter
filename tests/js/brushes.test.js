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
 * @param {string[]} files    The library and brush files to load.
 * @param {string}   brush    The brush alias.
 * @param {string}   code     The code to highlight.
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
	'v2 Docker': [ libraries.v2( 'third-party-brushes/shBrushDocker.js' ), 'dockerfile' ],
	'v3 Docker': [ libraries.v3( 'third-party-brushes/shBrushDocker.js' ), 'docker' ],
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
	[ 'v2 Docker', 'LABEL description="' + '.'.repeat( 5000 ) ],
	[ 'v3 Docker', 'LABEL description="' + '.'.repeat( 5000 ) ],
	[ 'v2 Docker', 'RUN echo ${' + '.'.repeat( 5000 ) ],
	[ 'v3 Docker', 'RUN echo ${' + '.'.repeat( 5000 ) ],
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
	[ 'v2 Docker', 'LABEL description="a \\"b\\" c" # note', [ '"a \\"b\\" c"' ] ],
	[ 'v3 Docker', 'LABEL description="a \\"b\\" c" # note', [ '"a \\"b\\" c"' ] ],
];

for ( const [ name, code, parts ] of closed ) {
	test( `${ name } colours ${ code }`, () => {
		const [ files, brush ] = brushes[ name ];

		assert.deepEqual( highlight( files, brush, code ).parts, parts );
	} );
}

// The example from the issue, plus comments, options and environment replacement.
const docker = [
	'# syntax=docker/dockerfile:1',
	'',
	'FROM ubuntu:22.04',
	'COPY --from=builder --chown=www /app /srv/app',
	'RUN make /app',
	'CMD python /app/app.py',
	'',
	'# escape=`',
    'LABEL description="a \\"quoted\\" value" # not a Docker comment',
    'LABEL version=\'1.0\'',
    'ENV PATH="/usr/local/bin:$PATH" PORT=8080 NAME=${USER:-builder}',
    'EXPOSE 80 443/tcp 53/udp',
	'RUN echo "$HOME" \'not $HOME\'',
	'# a comment',
	'   # an indented comment',
].join( '\n' );

const dockerParts = {
	preprocessor: [ '# syntax=docker/dockerfile:1', '# escape=`' ],
	keyword: [ 'FROM', 'COPY', 'RUN', 'CMD', 'LABEL', 'LABEL', 'ENV', 'EXPOSE', 'RUN' ],
	string: [ '"a \\"quoted\\" value"', "'1.0'", '"/usr/local/bin:$PATH"', '"$HOME"', "'not $HOME'" ],
	comments: [ '# a comment', '# an indented comment' ],
	color1: [ '--from=builder', '--chown=www' ],
	variable: [ '${USER:-builder}' ],
	value: [ '22', '04', '8080', '80', '443/tcp', '53/udp' ],
};

for ( const name of [ 'v2 Docker', 'v3 Docker' ] ) {
	for ( const [ css, parts ] of Object.entries( dockerParts ) ) {
		test( `${ name } colours ${ css }`, () => {
			const [ files, brush ] = brushes[ name ];
			const result = highlight( files, brush, docker, `code.${ css }` );

			assert.deepEqual( result.parts, parts );
		} );
	}
}
