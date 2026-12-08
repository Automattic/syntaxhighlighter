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

	public function test_footer_script_rehighlights_after_infinite_scroll() {
		apply_filters( 'the_content', '[php]echo 1;[/php]' );

		ob_start();
		$GLOBALS['SyntaxHighlighter']->maybe_output_scripts();
		$output = ob_get_clean();

		// The event Jetpack's Infinite Scroll dispatches, and the jQuery event it and some themes trigger.
		$this->assertStringContainsString( "document.addEventListener( 'is.post-load', highlightNewPosts );", $output );
		$this->assertStringContainsString( "$( document.body ).on( 'post-load', highlightNewPosts );", $output );
	}
}
