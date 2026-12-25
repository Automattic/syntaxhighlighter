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

	public function test_frontend_styles_load_with_shortcode_without_current_post() {
		$syntaxhighlighter = $GLOBALS['SyntaxHighlighter'];
		$syntaxhighlighter->usedbrushes = array();
		unset( $GLOBALS['post'] );

		apply_filters( 'the_content', '[php]echo 1;[/php]' );

		ob_start();
		$syntaxhighlighter->maybe_output_scripts();
		$output = ob_get_clean();

		$expected_url = add_query_arg( 'ver', $syntaxhighlighter->pluginver, wp_styles()->registered['syntaxhighlighter-frontend-css']->src );
		$this->assertStringContainsString( 'var frontendcssurl = "' . esc_js( $expected_url ) . '";', $output );
		$this->assertStringContainsString( 'document.head.appendChild( frontendcss );', $output );
	}

	public function test_frontend_and_editor_styles_use_distinct_handles() {
		$syntaxhighlighter = $GLOBALS['SyntaxHighlighter'];
		$styles = wp_styles();

		$this->assertArrayHasKey( 'syntaxhighlighter-frontend-css', $styles->registered );
		$this->assertStringContainsString( '/dist/blocks.style.build.css', $styles->registered['syntaxhighlighter-frontend-css']->src );
		$this->assertSame( $syntaxhighlighter->pluginver, $styles->registered['syntaxhighlighter-frontend-css']->ver );

		$syntaxhighlighter->enqueue_block_editor_assets();

		$this->assertStringEndsWith( '/dist/blocks.editor.build.css', $styles->registered['syntaxhighlighter-blocks-css']->src );
	}
}
