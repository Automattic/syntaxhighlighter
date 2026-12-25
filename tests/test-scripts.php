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
