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

	public function test_block_editor_script_declares_dependencies() {
		$GLOBALS['SyntaxHighlighter']->enqueue_block_editor_assets();

		$script = wp_scripts()->registered['syntaxhighlighter-blocks'];

		// The block bundle imports these packages, so they need to load before it runs.
		foreach ( array( 'wp-blocks', 'wp-components', 'wp-editor', 'wp-element', 'wp-escape-html', 'wp-i18n' ) as $dependency ) {
			$this->assertContains( $dependency, $script->deps );
		}
		$this->assertStringEndsWith( 'dist/blocks.build.js', $script->src );
	}
}
