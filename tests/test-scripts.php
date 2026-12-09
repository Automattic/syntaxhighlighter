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
	 * The kotlin shortcode and language attribute load the Kotlin brush.
	 *
	 * @dataProvider data_kotlin_shortcodes
	 *
	 * @param string $content Shortcode content to render.
	 */
	public function test_kotlin_brush_is_loaded( $content ) {
		$GLOBALS['SyntaxHighlighter']->usedbrushes = array();

		apply_filters( 'the_content', $content );

		$this->assertArrayHasKey( 'kotlin', $GLOBALS['SyntaxHighlighter']->usedbrushes );

		$registered = wp_scripts()->registered['syntaxhighlighter-brush-kotlin'];
		$this->assertStringEndsWith( 'third-party-brushes/shBrushKotlin.js', $registered->src );
	}

	public static function data_kotlin_shortcodes() {
		return array(
			'kotlin shortcode'         => array( '[kotlin]fun main() { println("hi") }[/kotlin]' ),
			'code with kotlin lang'    => array( '[code language="kotlin"]fun main() { println("hi") }[/code]' ),
			'sourcecode with kt lang'  => array( '[sourcecode language="kotlin"]val x = 1[/sourcecode]' ),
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
