/**
 * HCL / Terraform brush for SyntaxHighlighter 2.x and 3.x.
 *
 * Syntax: https://github.com/hashicorp/hcl/blob/main/hclsyntax/spec.md
 * License: GPL-2.0-or-later
 */
SyntaxHighlighter.brushes.Hcl = function()
{
	// HCL names can have non-ASCII letters and dashes.
	var start  = '[A-Za-z_\u0080-\uFFFF]',
		name   = start + '[\\w\u0080-\uFFFF-]*',
		quoted = '"(?:[^\\\\"$\\n]|\\$(?!\\{)|\\\\.)*"',
		inside = '[^{}"$%\\n]|[$%](?!\\{)|' + quoted,
		// "$${" and "%%{" are plain text, "${" and "%{" can hold quotes and one level of braces.
		string = '"(?:\\$\\$\\{|%%\\{|[$%]\\{(?:' + inside + '|\\{(?:' + inside + ')*\\})*\\}|\\\\.|[^\\\\"\\n])*"?',
		// The code can arrive with "<" still written as "&lt;".
		heredoc = '(?:<|&lt;){2}-?(' + name + ')[ \\t]*$[\\s\\S]*?(?:^[ \\t]*\\1[ \\t]*$|(?![\\s\\S]))',
		comment = '/\\*[\\s\\S]*?(?:\\*/|(?![\\s\\S]))|(?:#|//).*$';

	// Matched together, so one is never started inside another.
	// Unclosed ones are matched too, which keeps the regex fast.
	// shortcut: deeper nesting inside "${}" is not understood, that needs a parser.
	function stringOrComment( match )
	{
		var css = /^["<&]/.test( match[0] ) ? 'string' : 'comments';

		return [ new SyntaxHighlighter.Match( match[0], match.index, css ) ];
	}

	function attribute( match )
	{
		var index = match.index + match[0].length - match[1].length;

		return [ new SyntaxHighlighter.Match( match[1], index, 'variable' ) ];
	}

	// Whole words are matched, so nothing is coloured inside a name like "web-1".
	function word( match )
	{
		var value = match[0],
			css = null;

		if ( /^(for|in|if|else|endif|endfor)$/.test( value ) )
			css = 'keyword';
		else if ( /^(true|false|null)$/.test( value ) )
			css = 'constants';
		else if ( match[1] )
			css = 'functions';
		else if ( /^\d+(\.\d+)?([eE][+-]?\d+)?$/.test( value ) )
			css = 'value';

		return css ? [ new SyntaxHighlighter.Match( value, match.index, css ) ] : [];
	}

	this.regexList = [
		{ regex: new RegExp( heredoc + '|' + string + '|' + comment, 'gm' ), func: stringOrComment },
		// block type
		{ regex: new RegExp( '^[ \\t]*' + name + '(?=(?:[ \\t]+(?:"[^"\\n]*"|' + name + '))*[ \\t]*\\{)', 'gm' ), css: 'keyword' },
		// attribute name, also after the "{" of a one-line block
		{ regex: new RegExp( '(?:^|\\{)[ \\t]*(' + name + ')(?=[ \\t]*=(?![=>]|&gt;))', 'gm' ), func: attribute },
		{ regex: new RegExp( '\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?[\\w\u0080-\uFFFF]*|' + name + '(?=([ \\t]*\\()?)', 'g' ), func: word }
	];
};
SyntaxHighlighter.brushes.Hcl.prototype = new SyntaxHighlighter.Highlighter();
SyntaxHighlighter.brushes.Hcl.aliases   = ['hcl', 'terraform'];
