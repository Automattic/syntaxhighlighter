/**
 * Gherkin brush for SyntaxHighlighter 2.x and 3.x.
 *
 * Syntax: https://cucumber.io/docs/gherkin/reference/
 * License: GPL-2.0-or-later
 */
SyntaxHighlighter.brushes.Gherkin = function()
{
	var docString = '^[^\\S\\n]*"{3}(?=[^\\S\\n]*(?:\\n|$))[\\s\\S]*?(?:^[^\\S\\n]*"{3}[^\\S\\n]*(?=\\n|$)|(?![\\s\\S]))|^[^\\S\\n]*`{3}(?=[^\\S\\n]*(?:\\n|$))[\\s\\S]*?(?:^[^\\S\\n]*`{3}[^\\S\\n]*(?=\\n|$)|(?![\\s\\S]))|^[^\\S\\n]*(?:&(?:amp;)?quot;){3}(?=[^\\S\\n]*(?:\\n|$))[\\s\\S]*?(?:^[^\\S\\n]*(?:&(?:amp;)?quot;){3}[^\\S\\n]*(?=\\n|$)|(?![\\s\\S]))',
		quoted = '"(?:[^\\\\"]|\\\\[\\s\\S])*?"|"(?:[^\\\\"]|\\\\[\\s\\S])*$',
		comment = '^[^\\S\n]*#[^\n]*$';

	// Matched together, so none of them is started inside another.
	// Unclosed ones are matched too, which keeps the regex fast.
	function stringCommentOrDoc( match )
	{
		var css = /^[\s]*#/.test( match[0] ) ? 'comments' : 'string';

		return [ new SyntaxHighlighter.Match( match[0], match.index, css ) ];
	}

	this.regexList = [
		{ regex: new RegExp( docString + '|' + quoted + '|' + comment, 'gm' ), func: stringCommentOrDoc },
		{ regex: /^[^\S\n]*(?:Given|When|Then|And|But)\b/gm, css: 'keyword' },
		{ regex: /^[^\S\n]*(?:Scenario[^\S\n]+(?:Outline|Template)|Scenario|Examples|Scenarios|Background|Feature|Rule|Example)\b(?=[^\S\n]*:)/gm, css: 'keyword' },
		{ regex: /^[^\S\n]*\*/gm, css: 'keyword' },
		{ regex: /@[^\s#]+/g, css: 'color1' },
		{ regex: /(?:&(?:amp;)?lt;|<)[\w][^\n<>&;]*?(?:>|&(?:amp;)?gt;)/g, css: 'value' }
	];
};
SyntaxHighlighter.brushes.Gherkin.prototype = new SyntaxHighlighter.Highlighter();
SyntaxHighlighter.brushes.Gherkin.aliases   = ['gherkin', 'cucumber'];
