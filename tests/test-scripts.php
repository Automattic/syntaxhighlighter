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
