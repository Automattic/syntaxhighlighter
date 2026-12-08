/**
 * Dockerfile brush for SyntaxHighlighter 2.x and 3.x.
 *
 * Syntax: https://docs.docker.com/reference/dockerfile/#usage
 * License: GPL-2.0-or-later
 */
SyntaxHighlighter.brushes.Docker = function()
{
	var instructions = 'ADD ARG CMD COPY ENTRYPOINT ENV EXPOSE FROM HEALTHCHECK LABEL ' +
			'MAINTAINER ONBUILD RUN SHELL STOPSIGNAL USER VOLUME WORKDIR';

	// A comment runs to the end of the line. The "escape" parser directive can
	// change the line continuation character, but not what starts a comment.
	var comment = '^[\\t ]*#[^\\n]*';
	// Directives are only special at the top of the file. They are matched here
	// as one piece, so the value is not coloured as anything else.
	var directive = '^[\\t ]*#\\s*(?:syntax|escape|check)\\s*=\\s*[^\\s\\n]+';
	// A string ends at the next matching quote or at the end of the line.
	// Unclosed ones are matched too, which keeps the regex fast.
	var string = "'[^'\\n]*'?|\"(?:[^\"\\\\\\n]|\\\\.)*\"?";
	// Environment replacement is $name or ${name...}. The name decides which of
	// them was matched, so one is never started inside a string or a comment.
	var variable = '(?:\\$(?:\\{[^\\s}]\\S*|`[^$`]*)|\\$[A-Za-z_]\\w*)';

	// Matched together, so one is never started inside another.
	function classify( match )
	{
		var text = match[0],
			token = text.replace( /^[\t ]+/, '' ),
			css;

		if ( '#' === token.charAt( 0 ) ) {
			css = /^#[\t\s]*(?:syntax|escape|check)[\t\s]*=/i.test( token ) ? 'preprocessor' : 'comments';
		} else if ( '"' === token.charAt( 0 ) || "'" === token.charAt( 0 ) ) {
			css = 'string';
		} else {
			css = 'variable';
		}

		return [ new SyntaxHighlighter.Match( text, match.index, css ) ];
	}

	// Keep the option's leading whitespace out of its colour, without using a
	// lookbehind, which the browsers supported by these libraries lack.
	function option( match )
	{
		return [ new SyntaxHighlighter.Match( match[2], match.index + match[1].length, 'color1' ) ];
	}

	this.regexList = [
		{ regex: new RegExp( directive + '|' + comment + '|' + string + '|' + variable, 'gm' ), func: classify },
		// Instruction names are case-insensitive and start the line.
		{ regex: new RegExp( '^\\s*(?:' + instructions.replace( / /g, '|' ) + ')\\b', 'gmi' ), css: 'keyword' },
		// Instruction options such as --from in COPY.
		{ regex: /(^|[\t ])(--[A-Za-z][\w-]*(?:=[^\s\\]+)?)/gm, func: option },
		// Numbers such as the port in EXPOSE.
		{ regex: /\b\d+(?:\/tcp|\/udp)?\b/gi, css: 'value' }
	];
};
SyntaxHighlighter.brushes.Docker.prototype = new SyntaxHighlighter.Highlighter();
SyntaxHighlighter.brushes.Docker.aliases   = ['dockerfile', 'docker'];
