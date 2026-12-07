( function( $ ) {
	const shortcodes = window.syntaxHLcodes || 'sourcecode',
		// The code has to be exactly what the server treats as code, or the HTML that is decoded here is
		// saved without being encoded again. This is WordPress's get_shortcode_regex() for a shortcode with
		// a closing tag: case-sensitive, the name can't be followed by a letter, digit, "_" or "-", and a
		// tag that ends in "/]" closes itself. The same regex is in syntaxhighlighter_mce-4.js.
		regex = new RegExp( '(?:<pre>\\s*)?(\\[(' + shortcodes + ')(?![\\w-])[^\\]\\/]*(?:\\/(?!\\])[^\\]\\/]*)*\\][^\\[]*(?:\\[(?!\\/\\2\\])[^\\[]*)*\\[\\/\\2\\])(?:\\s*<\\/pre>)?', 'g' );

	/**
	 * Calls a function for each of this plugin's shortcodes in some content, and replaces the shortcode with what it returns.
	 * An escaped shortcode, such as [[code]...[/code]], isn't code, so it's left alone, as it is on the server.
	 *
	 * @param {string}   content  The editor's content.
	 * @param {Function} callback Gets the match, including any <pre> around it, and the shortcode.
	 * @return {string} The content.
	 */
	function replaceCode( content, callback ) {
		return content.replace( regex, function( match, shortcode, tag, offset, string ) {
			const shortcodeOffset = offset + match.indexOf( shortcode );
			if ( string.charAt( shortcodeOffset - 1 ) === '[' && string.charAt( shortcodeOffset + shortcode.length ) === ']' ) {
				return match;
			}

			return callback( match, shortcode );
		} );
	}

	window.syntaxHLescape = {};

	if ( typeof $ === 'undefined' ) {
		return;
	}

	// Constants.
	const $DOC = $( document );
	const PRESERVE = 'PRESERVE';
	const RESTORE = 'RESTORE';

	// Tags that are removed by the core and their replacement to prevent being removed.
	const tagsToPreserve = [
		[ 'p', 'wp-p' ],
		[ 'br', 'wp-br' ],
	];

	function replaceTag( code, from, to ) {
		const tagRegex = new RegExp( `<(\/?)${ from }([>\\s\/]+)`, 'gi' );
		return code.replace( tagRegex, `<$1${ to }$2` );
	}

	function replaceTagsToPreserve( code, action ) {
		const indexReplaced = action === PRESERVE ? 0 : 1;
		const indexReplacement = action === PRESERVE ? 1 : 0;
		let newCode = code;

		tagsToPreserve.forEach( function( tags ) {
			newCode = replaceTag( newCode, tags[ indexReplaced ], tags[ indexReplacement ] );
		} );

		return newCode;
	}

	function preserveTags( code ) {
		return replaceTagsToPreserve( code, PRESERVE );
	}

	function restoreTags( code ) {
		return replaceTagsToPreserve( code, RESTORE );
	}

	function unescapeTags( code ) {
		return code.replace( /&lt;/g, '<' ).replace( /&gt;/g, '>' ).replace( /&amp;/g, '&' );
	}

	const events = {
		afterPreWpautop: function( event, obj ) {
			if ( obj.data && obj.data.indexOf( '[' ) === -1 ) {
				return;
			}

			obj.data = replaceCode( obj.data, function( match, shortcode ) {
				return '\n' + restoreTags( unescapeTags( shortcode ) ) + '\n';
			} );
		},
		// Switching from the Text tab to the Visual tab formats the content, which would add <p> and <br>
		// tags to code. So each block of code is swapped for a placeholder before formatting, and put back
		// as it was typed afterwards. WordPress passes the same object to both events.
		// A placeholder is plain text, so the content around it is formatted just as it would be around the code.
		beforeWpautop: function( event, obj ) {
			if ( ! obj.data || obj.data.indexOf( '[' ) === -1 ) {
				return;
			}

			const codes = [];
			const id = Math.random().toString( 36 ).slice( 2 );

			obj.data = replaceCode( obj.data, function( match, shortcode ) {
				codes.push( match );
				return match.replace( shortcode, function() {
					return `syntaxhighlighter-${ id }-${ codes.length - 1 }-`;
				} );
			} );

			obj.syntaxhighlighterCodes = { id: id, codes: codes };
		},
		afterWpautop: function( event, obj ) {
			const saved = obj.syntaxhighlighterCodes;

			if ( ! saved ) {
				return;
			}

			delete obj.syntaxhighlighterCodes;

			// Code that formatting makes, such as by joining "[co" and "de]" across a line break, has no placeholder, so it's left as it is.
			const placeholder = new RegExp( `(?:<pre>\\s*)?syntaxhighlighter-${ saved.id }-(\\d+)-(?:\\s*<\\/pre>)?`, 'g' );

			obj.data = obj.data.replace( placeholder, function( match, index ) {
				return `<pre>${ preserveTags( saved.codes[ index ] ) }</pre>`;
			} );
		},
		documentReady: function() {
			$( '.wp-editor-wrap.html-active' ).each( function( i, element ) {
				const id = $( element ).find( 'textarea.wp-editor-area' ).attr( 'id' );

				if ( id ) {
					window.syntaxHLescape[ id ] = true;
				}
			} );
		},
	};

	$DOC.on( 'afterPreWpautop.syntaxhighlighter', events.afterPreWpautop );
	$DOC.on( 'beforeWpautop.syntaxhighlighter', events.beforeWpautop );
	$DOC.on( 'afterWpautop.syntaxhighlighter', events.afterWpautop );
	$DOC.ready( events.documentReady );
}( window.jQuery ) );
