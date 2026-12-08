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
	 * @dataProvider data_gherkin_languages
	 */
	public function test_gherkin_languages_load_the_gherkin_brush( $code ) {
		global $SyntaxHighlighter;

		$SyntaxHighlighter->usedbrushes = array();
		apply_filters( 'the_content', $code );

		$this->assertArrayHasKey( 'gherkin', $SyntaxHighlighter->usedbrushes );
		$this->assertStringContainsString( 'third-party-brushes/shBrushGherkin.js', wp_scripts()->registered['syntaxhighlighter-brush-gherkin']->src );
	}

	public function data_gherkin_languages() {
		return array(
			array( '[gherkin]Feature: x[/gherkin]' ),
			array( '[cucumber]Feature: x[/cucumber]' ),
			array( '[code language="gherkin"]Feature: x[/code]' ),
			array( '[code language="cucumber"]Feature: x[/code]' ),
		);
	}
}
