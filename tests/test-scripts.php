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
	 * @dataProvider data_maxheight_styles
	 */
	public function test_maxheight_rule( $version, $expected_selector, $other_selector ) {
		$plugin = $GLOBALS['SyntaxHighlighter'];
		$settings = $plugin->settings;

		try {
			$plugin->settings['shversion'] = $version;
			$plugin->settings['maxheight'] = 300;

			ob_start();
			$plugin->output_maxheight_style();
			$output = ob_get_clean();

			$this->assertStringContainsString( '@media screen', $output );
			$this->assertStringContainsString( $expected_selector . ' { max-height: 300px !important;', $output );
			$this->assertStringContainsString( '@media print', $output );
			$this->assertStringContainsString( $expected_selector . ' { max-height: none !important;', $output );
			$this->assertStringContainsString( '.printing', $output );
			$this->assertStringContainsString( ':focus', $output );
			$this->assertStringNotContainsString( $other_selector . ' { max-height: 300px', $output );
		} finally {
			$plugin->settings = $settings;
		}
	}

	public static function data_maxheight_styles() {
		return array(
			'v2' => array( 2, '.syntaxhighlighter .lines.no-wrap', '.syntaxhighlighter > .wp-block-syntaxhighlighter-code-container' ),
			'v3' => array( 3, '.syntaxhighlighter > .wp-block-syntaxhighlighter-code-container', '.syntaxhighlighter .lines.no-wrap' ),
		);
	}

	public function test_maxheight_rule_absent_when_disabled_or_missing() {
		$plugin = $GLOBALS['SyntaxHighlighter'];
		$settings = $plugin->settings;

		try {
			$plugin->settings['maxheight'] = 0;
			ob_start();
			$plugin->output_maxheight_style();
			$this->assertSame( '', ob_get_clean() );

			unset( $plugin->settings['maxheight'] );
			ob_start();
			$plugin->output_maxheight_style();
			$this->assertSame( '', ob_get_clean() );
		} finally {
			$plugin->settings = $settings;
		}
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
