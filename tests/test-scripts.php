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

	/**
	 * Extract the declarations of every bare `.syntaxhighlighter` root rule in a
	 * core stylesheet, ignoring comments and rules for descendants. Some files
	 * have a second bare root rule with colors; that one is checked too.
	 *
	 * @param string $relative_path Path to the stylesheet, relative to the plugin directory.
	 * @return string The concatenated bodies with whitespace collapsed.
	 */
	private function get_root_css_body( $relative_path ) {
		$css = file_get_contents( plugin_dir_path( dirname( __FILE__ ) ) . $relative_path );
		$this->assertNotFalse( $css, "Stylesheet {$relative_path} should be readable." );

		// Strip comments so commented out declarations do not count.
		$css = preg_replace( '#/\*.*?\*/#s', '', $css );

		// Match the bare root selector only, not `.syntaxhighlighter div` and similar descendants.
		$this->assertGreaterThanOrEqual( 1, preg_match_all( '/(?<![\w.-])\.syntaxhighlighter\s*\{([^}]*)\}/', $css, $matches ), "Stylesheet {$relative_path} should have at least one bare root rule." );

		return trim( preg_replace( '/\s+/', ' ', implode( ' ', $matches[1] ) ) );
	}

	/**
	 * The root container must use automatic width capped at 100 percent instead
	 * of a forced full width, so it can follow the width of its container.
	 *
	 * @dataProvider data_root_width_stylesheets
	 *
	 * @param string $relative_path Path to the stylesheet, relative to the plugin directory.
	 */
	public function test_root_container_width_is_auto_capped_at_100_percent( $relative_path ) {
		$body = $this->get_root_css_body( $relative_path );

		$this->assertMatchesRegularExpression( '/(^|;)\s*width:\s*auto\s*(?:!important\s*)?;/', $body );
		$this->assertMatchesRegularExpression( '/max-width:\s*100%\s*(?:!important\s*)?;/', $body );
		$this->assertDoesNotMatchRegularExpression( '/(^|;)\s*width:\s*(100|99)%/', $body );
	}

	public static function data_root_width_stylesheets() {
		return array(
			'SH3 core'              => array( 'syntaxhighlighter3/styles/shCore.css' ),
			'SH3 Default bundle'    => array( 'syntaxhighlighter3/styles/shCoreDefault.css' ),
			'SH3 Django bundle'     => array( 'syntaxhighlighter3/styles/shCoreDjango.css' ),
			'SH3 Eclipse bundle'    => array( 'syntaxhighlighter3/styles/shCoreEclipse.css' ),
			'SH3 Emacs bundle'      => array( 'syntaxhighlighter3/styles/shCoreEmacs.css' ),
			'SH3 FadeToGrey bundle' => array( 'syntaxhighlighter3/styles/shCoreFadeToGrey.css' ),
			'SH3 MDUltra bundle'    => array( 'syntaxhighlighter3/styles/shCoreMDUltra.css' ),
			'SH3 Midnight bundle'   => array( 'syntaxhighlighter3/styles/shCoreMidnight.css' ),
			'SH3 RDark bundle'      => array( 'syntaxhighlighter3/styles/shCoreRDark.css' ),
			'SH2 core'              => array( 'syntaxhighlighter2/styles/shCore.css' ),
		);
	}

	/**
	 * The root still needs to scroll long lines instead of letting them stretch
	 * the page, and keep its padding.
	 *
	 * @dataProvider data_root_width_stylesheets
	 *
	 * @param string $relative_path Path to the stylesheet, relative to the plugin directory.
	 */
	public function test_root_container_keeps_overflow_and_padding( $relative_path ) {
		$body = $this->get_root_css_body( $relative_path );

		if ( 'syntaxhighlighter2/styles/shCore.css' === $relative_path ) {
			// Legacy SH2 scrolls in the inner lines element, not the root.
			$this->assertMatchesRegularExpression( '/padding:\s*1px\s*!important/', $body );
		} else {
			$this->assertMatchesRegularExpression( '/overflow:\s*auto\s*!important/', $body );

			// Only the active core stylesheet adds padding; the standalone theme
			// bundles expect a separate theme stylesheet to style the root.
			if ( 'syntaxhighlighter3/styles/shCore.css' === $relative_path ) {
				$this->assertMatchesRegularExpression( '/padding:\s*0\.5em\s+1em\s*!important/', $body );
			}
		}
	}
}
