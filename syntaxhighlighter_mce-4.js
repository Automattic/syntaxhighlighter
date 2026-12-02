/*
 * SyntaxHighlighter shortcode plugin
 * by Andrew Ozz of Automattic
 */
tinymce.PluginManager.add( 'syntaxhighlighter', function( editor ) {
	editor.on( 'BeforeSetContent', function( event ) {
		var shortcodes = window.syntaxHLcodes || 'sourcecode',
			// The same shortcode regex as in syntaxhighlighter.js, which explains it. It has to match what the server treats as code.
			regex = new RegExp( '(?:<p>\\s*)?(?:<pre>\\s*)?(\\[(' + shortcodes + ')(?![\\w-])[^\\]\\/]*(?:\\/(?!\\])[^\\]\\/]*)*\\][^\\[]*(?:\\[(?!\\/\\2\\])[^\\[]*)*\\[\\/\\2\\])(?:\\s*<\\/pre>)?(?:\\s*<\\/p>)?', 'g' );

		if ( event.content && event.content.indexOf( '[' ) !== -1 ) {
			event.content = event.content.replace( regex, function( match, shortcode, tag, offset, string ) {
				// An escaped shortcode, such as [[code]...[/code]], isn't code
				if ( string.charAt( offset - 1 ) === '[' && string.charAt( offset + match.length ) === ']' ) {
					return match;
				}

				shortcode = shortcode.replace( /\r/, '' );
				shortcode = shortcode.replace( /<br ?\/?>\n?/g, '\n' ).replace( /<\/?p( [^>]*)?>\n?/g, '\n' );

				if ( ! event.initial || ( window.syntaxHLescape && window.syntaxHLescape[ editor.id ] ) ) {
					shortcode = shortcode.replace( /&/g, '&amp;' ).replace( /</g, '&lt;' ).replace( />/g, '&gt;' );
				}

				return '<pre>' + shortcode + '</pre>';
			});
		}
	});
});
