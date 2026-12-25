/**
 * Rust brush for SyntaxHighlighter 2.x and 3.x.
 *
 * Syntax: https://doc.rust-lang.org/reference/tokens.html
 * License: GPL-2.0-or-later
 */
SyntaxHighlighter.brushes.Rust = function()
{
	var keywords = 'abstract as async await become box break const continue crate do dyn else enum ' +
			'extern final fn for gen if impl in let loop macro match mod move mut override priv ' +
			'pub ref return self Self static struct super trait try type typeof unsafe unsized ' +
			'use virtual where while yield',
		types = 'bool char str u8 u16 u32 u64 u128 usize i8 i16 i32 i64 i128 isize f32 f64 ' +
			'String Vec Box Option Result',
		constants = 'true false Some None Ok Err';

	// The code can arrive with "<", ">" and "&" still written as entities.
	var chr = "(?:\\bb)?'(?:\\\\(?:u\\{[0-9a-fA-F_]*\\}|.)[0-9a-fA-F]{0,2}|&(?:lt|gt|amp);|[\\uD800-\\uDBFF][\\uDC00-\\uDFFF]|[^\\\\'\\n])'",
		// The number of "#" must be the same on both sides.
		rawString = '\\b[bc]?r(#*)"[\\s\\S]*?(?:"\\1|(?![\\s\\S]))',
		string = '(?:\\b[bc])?"(?:[^\\\\"]|\\\\[\\s\\S])*"?',
		// shortcut: block comments are read nested one level deep, more needs a parser.
		comment = '//.*$|/\\*(?:[^*/]|\\*(?!/)|/(?!\\*)|/\\*(?:[^*]|\\*(?!/))*(?:\\*/|(?![\\s\\S])))*(?:\\*/|(?![\\s\\S]))';

	// Matched together, so one is never started inside another.
	// Unclosed ones are matched too, which keeps the regex fast.
	function stringOrComment( match )
	{
		var css = /^\//.test( match[0] ) ? 'comments' : 'string';

		return [ new SyntaxHighlighter.Match( match[0], match.index, css ) ];
	}

	this.regexList = [
		{ regex: new RegExp( rawString + '|' + string + '|' + chr + '|' + comment, 'gm' ), func: stringOrComment },
		// attribute, its strings keep their own colour
		{ regex: /#!?\[[\w:]*/g, css: 'preprocessor' },
		// lifetime or loop label
		{ regex: /'[A-Za-z_]\w*(?!')\b/g, css: 'color1' },
		// raw identifier, so "r#type" is not coloured as a keyword
		{ regex: /\br#\w+/g, css: 'plain' },
		{ regex: /\b(?:0x[0-9a-fA-F_]+|0o[0-7_]+|0b[01_]+|\d[\d_]*(?:\.\d[\d_]*)?(?:[eE][+-]?[\d_]+)?)(?:[iu](?:8|16|32|64|128|size)|f32|f64)?\b/g, css: 'value' },
		// macro, but not "a!=b"
		{ regex: /\b[A-Za-z_]\w*!(?!=)/g, css: 'functions' },
		{ regex: new RegExp( this.getKeywords( keywords ), 'gm' ), css: 'keyword' },
		{ regex: new RegExp( this.getKeywords( types ), 'gm' ), css: 'color2' },
		{ regex: new RegExp( this.getKeywords( constants ), 'gm' ), css: 'constants' }
	];
};
SyntaxHighlighter.brushes.Rust.prototype = new SyntaxHighlighter.Highlighter();
SyntaxHighlighter.brushes.Rust.aliases   = ['rust', 'rs'];
