/**
 * Kotlin brush for SyntaxHighlighter 2.x and 3.x.
 *
 * Based on the Kotlin brush from PR #230 by Dharmeshg4u.
 *
 * Syntax: https://kotlinlang.org/docs/keyword-reference.html
 * License: GPL-2.0-or-later
 */
SyntaxHighlighter.brushes.Kotlin = function()
{
	var keywords = 'as break class continue do else for fun if in interface is object package return super this throw try typealias typeof val var when while by catch constructor delegate dynamic field file finally get import init param property receiver set setparam value where actual abstract annotation companion const crossinline data enum expect external final infix inner inline internal lateinit noinline open operator out override private protected public reified sealed suspend tailrec vararg',
		types = 'Any Array Boolean Byte Char Double Enum Float Int Long Nothing Number Short String Unit UByte UChar UInt ULong UShort',
		constants = 'this super true false null';

	// Matched together, so one is never started inside another.
	// Unclosed block comments and strings are matched too, which keeps the regex fast.
	// Nested block comments are read one level deep, more needs a parser.
	var rawString = '"""[\\s\\S]*?(?:"{3,}|(?![\\s\\S]))',
		// Template expressions may contain their own quoted strings.
		stringTemplate = '\\$\\{(?:[^"{}]|"(?:\\\\.|[^"\\\\\\n])*"|\\{(?:[^"{}]|"(?:\\\\.|[^"\\\\\\n])*")*\\})*\\}',
		quotedString = '"(?:\\\\.|' + stringTemplate + '|[^"\\\\\\n])*"?',
		character = "'(?:\\\\u[0-9a-fA-F]{4}|\\\\.|[^'\\\\\\n])'",
		lineComment = '//[^\\n]*';

	// Nested block comments are read one level deep, more needs a parser.
	var commentBody = '(?:[^*/]|\\*(?!/)|/(?!\\*)|/\\*(?:[^*]|\\*(?!/))*(?:\\*/|(?![\\s\\S])))*',
		blockComment = '/\\*' + commentBody + '(?:\\*/|(?![\\s\\S]))';

	function stringOrComment( match )
	{
		var text = match[0],
			css = 'string';

		if ( '/' === text.charAt( 0 ) ) {
			// A doc comment starts with /** followed by content, not /**/.
			css = /^\/\*\*(?!\/)/.test( text ) ? 'preprocessor' : 'comments';
		} else if ( "'" === text.charAt( 0 ) ) {
			css = 'color1';
		}

		return [ new SyntaxHighlighter.Match( text, match.index, css ) ];
	}

	this.regexList = [
		{ regex: new RegExp( blockComment + '|' + lineComment + '|' + rawString + '|' + quotedString + '|' + character, 'gm' ), func: stringOrComment },
		// Numbers with underscores and unsigned, long, float suffixes
		{ regex: /\b(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*\.\d[\d_]*(?:[eE][+-]?\d[\d_]*)?|\d[\d_]*(?:[eE][+-]?\d[\d_]*)?)(?:[uU]L?|L|f|F)?\b/g, css: 'value' },
		// Labels such as loop@ and break@outer
		{ regex: /[\w]+@[\w]*/g, css: 'color2' },
		// Annotations such as @Deprecated
		{ regex: /@[\w:<]+/g, css: 'color1' },
		{ regex: new RegExp( this.getKeywords( types ), 'gm' ), css: 'color2' },
		{ regex: new RegExp( this.getKeywords( constants ), 'gm' ), css: 'constants' },
		{ regex: new RegExp( this.getKeywords( keywords ), 'gm' ), css: 'keyword' }
	];

	this.forHtmlScript({
		left	: /(&lt;|<)%[@!=]?/g,
		right	: /%(&gt;|>)/g
	});
};
SyntaxHighlighter.brushes.Kotlin.prototype = new SyntaxHighlighter.Highlighter();
SyntaxHighlighter.brushes.Kotlin.aliases   = ['kotlin'];
