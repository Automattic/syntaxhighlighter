=== SyntaxHighlighter Evolved ===
Contributors: Viper007Bond, automattic, donncha
Donate link: https://alex.blog/2019/03/13/in-memory-of-alex-donation-link-update/
Tags: code, source, sourcecode, php, syntax highlighting, syntax, highlight, highlighting, highlighter, WordPress.com
Requires at least: 5.7
Tested up to: 7.1
Stable tag: 3.7.6

Easily post syntax-highlighted code to your site without having to modify the code at all. As seen on WordPress.com.

== Description ==

*Now with support for the new block editor in WordPress 5.0!*

SyntaxHighlighter Evolved allows you to easily post syntax-highlighted code to your site without losing its formatting or making any manual changes. It uses the [SyntaxHighlighter JavaScript package by Alex Gorbatchev](https://github.com/syntaxhighlighter/syntaxhighlighter).

For a live demo, see [this plugin's homepage](https://alex.blog/wordpress-plugins/syntaxhighlighter/).

For a list of supported languages (most widely used languages are supported), see the [WordPress.com support document](http://en.support.wordpress.com/code/posting-source-code/).

Development of this plugin is [on GitHub](https://github.com/Automattic/syntaxhighlighter).
Translation of the plugin into different languages is on the [translation page](https://translate.wordpress.org/projects/wp-plugins/syntaxhighlighter).

*[As seen on WordPress.com.](http://en.blog.wordpress.com/2009/12/02/better-source-code-posting/)*

== Usage ==

In the block editor, use the "SyntaxHighlighter Code" block. In the classic editor, use a shortcode. Shortcodes also work in the block editor's Shortcode block and in text widgets.

Wrap your code in a `code`, `source`, or `sourcecode` shortcode and set the language with the `language` attribute:

```
[code language="php"]
<?php echo 'Hello, world!'; ?>
[/code]
```

`source` and `sourcecode` do the same thing:

```
[sourcecode language="python"]
print("Hello, world!")
[/sourcecode]
```

You can also use the language name itself as the tag:

```
[php]
<?php echo 'Hello, world!'; ?>
[/php]
```

The `r` and `latex` languages cannot be used as tags, so use `[code language="r"]` or `[code language="latex"]` for those.

If you do not set a language, the code is shown as plain text. `lang` works the same way as `language`, and `type` is accepted as a language name too, as long as it is a language the plugin knows.

= Shortcode attributes =

Any attribute you leave out uses the default from Settings > SyntaxHighlighter. Boolean attributes accept `true` or `false`, `1` or `0`, and `on` or `off`.

* `language` - Language of the code, for example `php`, `javascript`, or `css`.
* `highlight` - Line or lines to highlight, for example `highlight="3"` or `highlight="2,4-6"`.
* `firstline` - Number of the first line, for example `firstline="100"`.
* `gutter` - Show line numbers. `gutter="false"` hides them.
* `title` - Text shown above the code block.
* `collapse` - Start the code block collapsed. `collapse="true"` also turns the toolbar on.
* `toolbar` - Show the toolbar above the code block.
* `light` - Show the code in light mode, without the toolbar.
* `autolinks` - Make URLs in the code clickable.
* `classname` - Extra CSS class name added to the code block.
* `fontsize` - Size of the code text as a percentage, up to 1000. For example `fontsize="115"`.
* `tabsize` - Number of spaces a tab is replaced with, up to 32.
* `padlinenumbers` - Pad line numbers with leading zeroes, or a number of digits. For example `padlinenumbers="true"` or `padlinenumbers="3"`.
* `smarttabs` - Use smart tab handling.
* `wraplines` - Wrap long lines instead of scrolling. Version 3 does not wrap, so this only works with a 2.x theme.
* `htmlscript` - Highlight HTML mixed in with the code, such as PHP inside an HTML page.
* `quickcode` - Let visitors double-click a code block to edit it.

If you do not set a language, the code is shown as plain text with its formatting kept. If the language you set is not one the plugin knows, the code is shown as plain text without a code box, and its indentation and line breaks can be lost. Use `language="plain"` if you want plain text with formatting kept.

== Frequently Asked Questions ==

= How do I post code in the classic editor?  =

Use a shortcode, for example `[code language="php"] ... [/code]`. See the Usage section above for the full list of shortcodes and attributes.

= The code is just being displayed raw. It isn't being converted into a code box or anything. What's wrong?  =

Make sure your theme's `footer.php` file has `<?php wp_footer(); ?>` somewhere inside of it, otherwise the plugin won't be able to do it's thing.

= Highlighting doesn't work and my browser hangs, why?

Try excluding this plugin's Javascript from any performance optimizations your site may be doing that involve minifying or concatenating JS.

== Screenshots ==

1. Example display of some PHP code.
2. An example use of the editor block.

== Changelog ==

### 3.7.6 - 2026-12-04
* Fix an error when switching from the Text tab to the Visual tab in the classic editor when square brackets are around the code #326
* Fix code with square brackets around it being saved as an escaped shortcode from the Visual tab #326

### 3.7.5 - 2026-12-02
This is a security release. Please update as soon as you can.

- Security: Keep the opening tag of a code shortcode as it was written when content is edited and saved
- Encode single quotes in code the same way on every version of PHP
- Security: Find the same code shortcodes in the classic editor as when a post is saved
- Security: Keep the class name of a code block to class name characters when it's printed (SyntaxHighlighter 2.x)
- Security: Highlight unclosed strings and CDATA sections quickly in Python, Objective-C, PowerShell and XML
- Load changed scripts with the plugin's version, so browsers fetch the new copies after an update
- Remove the script for TinyMCE 3, which supported versions of WordPress don't use

### 3.7.4 - 2026-12-02
- Security: Only output the title in the `title` attribute, so that text in a title can't change other settings #319
- Security: Only output settings whose value is a single word #319
- Fix code inside of another shortcode not being highlighted, or losing its HTML when saved #320
- Fix text such as `data[c]`, or a `[php]` without a closing tag, being removed from posts and text widgets #320 #321
- Fix code shortcodes being left in automatic excerpts after other code was displayed #320
- Fix coding standards in recently changed code #318

Note for developers: the title is no longer in the `<pre>` element's class as `title: ...;`, only in its `title` attribute. The `do_shortcode()` function leaves this plugin's shortcodes as they were written; they are only displayed by the plugin's own filters, such as `the_content`.

### 3.7.3 - 2026-11-24
- Security: Fix escaping of block code when the block's language is changed by another attribute #315
- Security: Limit highlighted line ranges to the lines of the code #315
- Security: Limit the tab size, line number padding and font size #315
- Fix Plain Text blocks displaying `<` and `&` as `&lt;` and `&amp;` #315
- Use the `type` shortcode attribute as the language when it's a known one #315
- Add translation context to language names #314
- Re-highlight code after Jetpack's Infinite Scroll loads more posts, without needing jQuery #314
- PHP 8.5 compatibility: use a colon after `case` in switch statements #291
- Remove the redundant `type` attribute from inline script tags #292
- Update build dependencies #293 #294

### 3.7.2 - 2025-03-03
- Add more explicit license information #266
- Fix escaping when language is unknown #283

== Upgrade Notice ==

= 3.7.6 =
Fixes a classic editor error introduced in 3.7.5. Includes the 3.7.5 security fixes. Please update as soon as you can.

= 3.7.5 =
Security release. It fixes security problems in how code is edited, printed and highlighted. Please update as soon as you can.
