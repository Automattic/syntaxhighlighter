/**
 * The classic editor scripts decide which text is code, and decode or encode the HTML in it.
 * They have to agree with the server, which encodes code when it's saved and decodes it for editing:
 * text the server doesn't treat as code is never encoded again, so decoding it in the browser saves live HTML.
 *
 * Run with `make test-js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const vm = require( 'node:vm' );

const root = path.join( __dirname, '..', '..' );
const shortcodes = 'sourcecode|source|code|php|c';

/**
 * Loads syntaxhighlighter.js with a minimal jQuery and returns its editor event handlers.
 */
function loadEditorScript() {
	const handlers = {};
	const jQuery = () => ( { on: ( name, fn ) => ( handlers[ name.split( '.' )[ 0 ] ] = fn ), ready: () => {}, each: () => {} } );
	const window = { syntaxHLcodes: shortcodes, jQuery };
	vm.runInNewContext( fs.readFileSync( path.join( root, 'syntaxhighlighter.js' ), 'utf8' ), { window, document: {} } );
	return handlers;
}

/**
 * Loads syntaxhighlighter_mce-4.js with a minimal TinyMCE and returns its BeforeSetContent handler.
 */
function loadTinyMcePlugin() {
	let handler;
	const editor = { id: 'content', on: ( name, fn ) => ( handler = fn ) };
	const tinymce = { PluginManager: { add: ( name, plugin ) => plugin( editor ) } };
	const window = { syntaxHLcodes: shortcodes };
	vm.runInNewContext( fs.readFileSync( path.join( root, 'syntaxhighlighter_mce-4.js' ), 'utf8' ), { window, tinymce } );
	return ( content ) => {
		const event = { content, initial: false };
		handler( event );
		return event.content;
	};
}

// Switching from the Visual tab to the Text tab, and saving from the Visual tab.
function visualToText( content ) {
	const obj = { data: content };
	loadEditorScript().afterPreWpautop( {}, obj );
	return obj.data;
}

// Text that WordPress doesn't parse as one of this plugin's shortcodes, so the server leaves it alone.
const notCode = {
	'upper case tag': '[CODE]&lt;script&gt;alert(1)&lt;/script&gt;[/code]',
	'mixed case tag': '[Code]&lt;script&gt;alert(1)&lt;/script&gt;[/code]',
	'upper case closing tag': '[code]&lt;script&gt;alert(1)&lt;/script&gt;[/CODE]',
	'longer tag with a hyphen': '[code-x]&lt;script&gt;alert(1)&lt;/script&gt;[/code]',
	'longer tag': '[codex]&lt;script&gt;alert(1)&lt;/script&gt;[/code]',
	'escaped shortcode': '[[code]&lt;script&gt;alert(1)&lt;/script&gt;[/code]]',
	'self-closing tag': '[code /]&lt;script&gt;alert(1)&lt;/script&gt;[/code]',
};

for ( const [ name, content ] of Object.entries( notCode ) ) {
	test( `Visual to Text leaves text that isn't code alone: ${ name }`, () => {
		assert.equal( visualToText( content ), content );
	} );

	test( `the Visual editor leaves text that isn't code alone: ${ name }`, () => {
		assert.equal( loadTinyMcePlugin()( content ), content );
	} );
}

test( 'Visual to Text decodes the HTML in code', () => {
	assert.equal( visualToText( 'A [code lang="php"]&lt;b&gt;x&lt;/b&gt; &amp;&amp;[/code] B' ), 'A \n[code lang="php"]<b>x</b> &&[/code]\n B' );
} );

test( 'Visual to Text decodes code next to an escaped shortcode', () => {
	assert.equal(
		visualToText( '[[code]&lt;i&gt;[/code]] [php]&lt;b&gt;[/php]' ),
		'[[code]&lt;i&gt;[/code]] \n[php]<b>[/php]\n'
	);
} );

test( 'the Visual editor wraps code in <pre> and encodes it', () => {
	assert.equal( loadTinyMcePlugin()( '<p>[php]<b>x</b>[/php]</p>' ), '<pre>[php]&lt;b&gt;x&lt;/b&gt;[/php]</pre>' );
} );

test( 'Text to Visual keeps each block of code as it was typed', () => {
	const obj = {
		unfiltered: '[[code]<i>[/code]]\n\n[php]<p>x</p>[/php]',
		data: '<p>[[code]<i>[/code]]</p>\n<p>[php]<p>x</p>[/php]</p>',
	};
	loadEditorScript().afterWpautop( {}, obj );
	assert.equal( obj.data, '<p>[[code]<i>[/code]]</p>\n<p><pre>[php]<wp-p>x</wp-p>[/php]</pre></p>' );
} );

/**
 * Brackets around the HTML that code is wrapped in don't escape the code. Only brackets right next to the shortcode do.
 * WordPress moves the brackets into paragraphs of their own when it formats the content, so the code was found
 * in the formatted content but not in the original, and switching to the Visual tab failed.
 */
test( 'Text to Visual works with brackets around the <pre> that code is in', () => {
	const obj = {
		unfiltered: '[<pre>[code]sample[/code]</pre>]',
		data: '<p>[</p>\n<pre>[code]sample[/code]</pre>\n<p>]</p>\n',
	};
	loadEditorScript().afterWpautop( {}, obj );
	assert.equal( obj.data, '<p>[</p>\n<pre><pre>[code]sample[/code]</pre></pre>\n<p>]</p>\n' );
} );

for ( const tag of [ 'p', 'pre' ] ) {
	test( `the Visual editor encodes code with brackets around the <${ tag }> that it is in`, () => {
		assert.equal( loadTinyMcePlugin()( `[<${ tag }>[code]<b>[/code]</${ tag }>]` ), '[<pre>[code]&lt;b&gt;[/code]</pre>]' );
	} );
}

test( 'Visual to Text does not turn code in a <pre> with brackets around it into an escaped shortcode', () => {
	assert.equal( visualToText( '[<pre>[code]&lt;b&gt;[/code]</pre>]' ), '[\n[code]<b>[/code]\n]' );
} );

test( 'Text to Visual leaves code that is only in the formatted content as it is', () => {
	const obj = {
		unfiltered: '[code]a[/code]',
		data: '<p>[code]a[/code]</p>\n<p>[code]b[/code]</p>',
	};
	loadEditorScript().afterWpautop( {}, obj );
	assert.equal( obj.data, '<p><pre>[code]a[/code]</pre></p>\n<p>[code]b[/code]</p>' );
} );

/**
 * WordPress's formatting joins "[co" and "de]" across the line break, which makes a new block of code.
 * Pairing blocks by position gave the new block B's code, so A was lost and B appeared twice.
 * The formatted content in these tests is what WordPress's wp.editor.autop() returns for the original.
 */
test( 'Text to Visual does not give code that formatting made the code of another block', () => {
	const obj = {
		unfiltered: '[code]a[/code]\n\n<object>[co\nde]A[/code]</object>\n\n[code]B[/code]',
		data: '<p>[code]a[/code]</p>\n<p><object>[code]A[/code]</object></p>\n<p>[code]B[/code]</p>\n',
	};
	loadEditorScript().afterWpautop( {}, obj );
	assert.equal( obj.data, '<p><pre>[code]a[/code]</pre></p>\n<p><object>[code]A[/code]</object></p>\n<p><pre>[code]B[/code]</pre></p>\n' );
} );

test( 'Text to Visual gives back code that formatting added tags and line breaks to', () => {
	const obj = {
		unfiltered: '[code]a\nb\n\nc <div>d</div>[/code]\n\n[php]x[/php]',
		data: '<p>[code]a<br />\nb</p>\n<p>c </p>\n<div>d</div>\n<p>[/code]</p>\n<p>[php]x[/php]</p>\n',
	};
	loadEditorScript().afterWpautop( {}, obj );
	assert.equal( obj.data, '<p><pre>[code]a\nb\n\nc <div>d</div>[/code]</pre></p>\n<p><pre>[php]x[/php]</pre></p>\n' );
} );
