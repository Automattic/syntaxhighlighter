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
	public function test_footer_script_rehighlights_after_infinite_scroll() {
		apply_filters( 'the_content', '[php]echo 1;[/php]' );

		ob_start();
		$GLOBALS['SyntaxHighlighter']->maybe_output_scripts();
		$output = ob_get_clean();

		// The event Jetpack's Infinite Scroll dispatches, and the jQuery event it and some themes trigger.
		$this->assertStringContainsString( "document.addEventListener( 'is.post-load', highlightNewPosts );", $output );
		$this->assertStringContainsString( "$( document.body ).on( 'post-load', highlightNewPosts );", $output );
	}

	/**
	 * @dataProvider data_rust_languages
	 */
	public function test_rust_languages_load_the_rust_brush( $code ) {
		global $SyntaxHighlighter;

		$SyntaxHighlighter->usedbrushes = array();
		apply_filters( 'the_content', $code );

		$this->assertArrayHasKey( 'rust', $SyntaxHighlighter->usedbrushes );
		$this->assertStringContainsString( 'third-party-brushes/shBrushRust.js', wp_scripts()->registered['syntaxhighlighter-brush-rust']->src );
	}

	public function data_rust_languages() {
		return array(
			array( '[rust]let a = 1;[/rust]' ),
			array( '[code language="rs"]let a = 1;[/code]' ),
		);
	}

	public function test_rs_is_not_a_shortcode() {
		$this->assertSame( 'a[rs] = 1', trim( strip_tags( apply_filters( 'the_content', 'a[rs] = 1' ) ) ) );
	}
}
