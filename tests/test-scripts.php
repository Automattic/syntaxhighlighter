<?php
/**
 * Class SyntaxHighlighter_Evolved_Tests_Scripts
 *
 * @package    SyntaxHighlighter_Evolved
 */

/**
 * Tests for the scripts printed in the footer.
 */
class SyntaxHighlighter_Evolved_Tests_Scripts extends WP_UnitTestCase {

	/**
	 * The Apache and conf aliases load the Apache brush.
	 *
	 * @dataProvider data_apache_shortcodes
	 *
	 * @param string $content Shortcode content to render.
	 */
	public function test_apache_brush_is_loaded( $content ) {
		$GLOBALS['SyntaxHighlighter']->usedbrushes = array();

		apply_filters( 'the_content', $content );

		$this->assertArrayHasKey( 'apache', $GLOBALS['SyntaxHighlighter']->usedbrushes );

		$registered = wp_scripts()->registered['syntaxhighlighter-brush-apache'];
		$this->assertStringEndsWith( 'third-party-brushes/shBrushApache.js', $registered->src );
	}

	public static function data_apache_shortcodes() {
		return array(
			'apache shortcode'       => array( '[apache]RewriteEngine On[/apache]' ),
			'conf shortcode'         => array( '[conf]RewriteEngine On[/conf]' ),
			'code with apache lang'  => array( '[code language="apache"]RewriteEngine On[/code]' ),
			'code with conf lang'    => array( '[code language="conf"]RewriteEngine On[/code]' ),
		);
	}

	/**
	 * Returns what's printed in the footer of a page with code on it.
	 *
	 * @return string The footer scripts.
	 */
	private function footer_scripts() {
		apply_filters( 'the_content', '[php]echo 1;[/php]' );

		ob_start();
		$GLOBALS['SyntaxHighlighter']->maybe_output_scripts();

		return ob_get_clean();
	}

	public function test_footer_script_rehighlights_after_infinite_scroll() {
		$output = $this->footer_scripts();

		// The event Jetpack's Infinite Scroll dispatches, and the jQuery event it and some themes trigger.
		$this->assertStringContainsString( "document.addEventListener( 'is.post-load', highlightNewPosts );", $output );
		$this->assertStringContainsString( "$( document.body ).on( 'post-load', highlightNewPosts );", $output );
	}

	/**
	 * Translations are printed in the script, and can have any characters in them.
	 */
	public function test_translation_cannot_end_the_string_or_script_it_is_in() {
		$translation = "It's a \\ </script><b> \"brush\": ";
		add_filter(
			'gettext_syntaxhighlighter',
			function ( $translated, $text ) use ( $translation ) {
				return "Can't find brush for: " === $text ? $translation : $translated;
			},
			10,
			2
		);

		$output = $this->footer_scripts();

		$this->assertStringNotContainsString( '</script><b>', $output );
		$this->assertSame( 1, preg_match( '/strings\.noBrush = (".*");$/m', $output, $match ) );
		$this->assertSame( $translation, json_decode( $match[1] ) );
	}

	/**
	 * The text that can be translated has "\n" in it, as two characters, for a line break in the alert.
	 */
	public function test_alert_title_is_followed_by_line_breaks() {
		$this->assertStringContainsString( 'strings.alert = "SyntaxHighlighter\n\n";', $this->footer_scripts() );
	}
}
