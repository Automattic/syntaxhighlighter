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

	// The text of some code without its tags and white space, which formatting the content adds to and removes.
	function textOf( code ) {
		return code.replace( /<[^>]*>/g, '' ).replace( /\s+/g, '' );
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
		afterWpautop: function( event, obj ) {
			if ( obj.data && obj.data.indexOf( '[' ) === -1 ) {
				return;
			}

			const unfilteredCodes = [];
			let next = 0;

			replaceCode( obj.unfiltered, function( match, shortcode ) {
				unfilteredCodes.push( { match: match, text: textOf( shortcode ) } );
				return match;
			} );

			obj.data = replaceCode( obj.data, function( match, shortcode ) {
				// Formatting adds tags and line breaks to code, so give it back the code as it was typed.
				// Formatting can also make code that wasn't there before. It has no code of its own to get back,
				// so only use code whose text is the same, and leave the rest as it is.
				const text = textOf( shortcode );

				for ( let i = next; i < unfilteredCodes.length; i++ ) {
					if ( unfilteredCodes[ i ].text === text ) {
						next = i + 1;
						return `<pre>${ preserveTags( unfilteredCodes[ i ].match ) }</pre>`;
					}
				}

				return match;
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
	$DOC.on( 'afterWpautop.syntaxhighlighter', events.afterWpautop );
	$DOC.ready( events.documentReady );
}( window.jQuery ) );
