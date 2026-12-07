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
const autop = require( './wp-autop.js' );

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

/**
 * Switching from the Text tab to the Visual tab. This is what WordPress's wp.editor.autop() does:
 * it fires beforeWpautop, formats the content, then fires afterWpautop with the same object.
 */
function textToVisual( content ) {
	const handlers = loadEditorScript();
	const obj = { data: content, unfiltered: content };
	if ( handlers.beforeWpautop ) {
		handlers.beforeWpautop( {}, obj );
	}
	obj.data = autop( obj.data );
	handlers.afterWpautop( {}, obj );
	return obj.data;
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
	assert.equal(
		textToVisual( '[[code]<i>[/code]]\n\n[php]<p>x</p>[/php]' ),
		'<p>[[code]<i>[/code]]</p>\n<p><pre>[php]<wp-p>x</wp-p>[/php]</pre></p>\n'
	);
} );

test( 'Text to Visual keeps code that formatting adds tags and line breaks to', () => {
	assert.equal(
		textToVisual( '[code]a\nb\n\nc <div>d</div>[/code]\n\n[php]x[/php]' ),
		'<p><pre>[code]a\nb\n\nc <div>d</div>[/code]</pre></p>\n<p><pre>[php]x[/php]</pre></p>\n'
	);
} );

test( 'Text to Visual keeps code with a "<" and a blank line in it', () => {
	assert.equal(
		textToVisual( '[code]if (a<b)\n\nstd::cout << x;[/code]' ),
		'<p><pre>[code]if (a<b)\n\nstd::cout << x;[/code]</pre></p>\n'
	);
} );

/**
 * Brackets around the HTML that code is wrapped in don't escape the code. Only brackets right next to the shortcode do.
 * WordPress moves the brackets into paragraphs of their own when it formats the content, so the code was found
 * in the formatted content but not in the original, and switching to the Visual tab failed.
 */
test( 'Text to Visual works with brackets around the <pre> that code is in', () => {
	assert.equal( textToVisual( '[<pre>[code]sample[/code]</pre>]' ), '<p>[</p>\n<pre><pre>[code]sample[/code]</pre></pre>\n<p>]</p>\n' );
} );

for ( const tag of [ 'p', 'pre' ] ) {
	test( `the Visual editor encodes code with brackets around the <${ tag }> that it is in`, () => {
		assert.equal( loadTinyMcePlugin()( `[<${ tag }>[code]<b>[/code]</${ tag }>]` ), '[<pre>[code]&lt;b&gt;[/code]</pre>]' );
	} );
}

test( 'Visual to Text does not turn code in a <pre> with brackets around it into an escaped shortcode', () => {
	assert.equal( visualToText( '[<pre>[code]&lt;b&gt;[/code]</pre>]' ), '[\n[code]<b>[/code]\n]' );
} );

/**
 * WordPress's formatting joins "[co" and "de]" across the line break, which makes a new block of code.
 * Pairing blocks by position gave the new block B's code, so A was lost and B appeared twice.
 */
test( 'Text to Visual leaves code that formatting made as it is', () => {
	assert.equal(
		textToVisual( '[code]a[/code]\n\n<object>[co\nde]A[/code]</object>\n\n[code]B[/code]' ),
		'<p><pre>[code]a[/code]</pre></p>\n<p><object>[code]A[/code]</object></p>\n<p><pre>[code]B[/code]</pre></p>\n'
	);
} );

test( 'Text to Visual leaves code that formatting made as it is, when its text is the same as another block', () => {
	assert.equal(
		textToVisual( '<object>[co\nde]B[/code]</object>\n\n[code]B[/code]' ),
		'<p><object>[code]B[/code]</object></p>\n<p><pre>[code]B[/code]</pre></p>\n'
	);
} );
