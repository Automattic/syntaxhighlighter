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
	 * @dataProvider data_dockerfile_languages
	 */
	public function test_dockerfile_languages_load_the_docker_brush( $code ) {
		global $SyntaxHighlighter;

		$SyntaxHighlighter->usedbrushes = array();
		apply_filters( 'the_content', $code );

		$this->assertArrayHasKey( 'docker', $SyntaxHighlighter->usedbrushes );
		$this->assertStringContainsString( 'third-party-brushes/shBrushDocker.js', wp_scripts()->registered['syntaxhighlighter-brush-docker']->src );
	}

	public function data_dockerfile_languages() {
		return array(
			array( '[dockerfile]FROM ubuntu:22.04[/dockerfile]' ),
			array( '[docker]FROM ubuntu:22.04[/docker]' ),
			array( '[code language="docker"]FROM ubuntu:22.04[/code]' ),
			array( '[code language="dockerfile"]FROM ubuntu:22.04[/code]' ),
		);
	}
}
