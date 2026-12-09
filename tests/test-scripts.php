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
	private $original_scripts;
	private $original_styles;
	private $original_block;

	public function set_up() {
		parent::set_up();

		$this->original_scripts = wp_scripts();
		$this->original_styles  = wp_styles();
		$this->original_block   = WP_Block_Type_Registry::get_instance()->get_registered( 'syntaxhighlighter/code' );
	}

	public function tear_down() {
		$GLOBALS['wp_scripts'] = $this->original_scripts;
		$GLOBALS['wp_styles']  = $this->original_styles;

		unregister_block_type( 'syntaxhighlighter/code' );
		register_block_type( $this->original_block );

		parent::tear_down();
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

	public function data_library_versions() {
		return array(
			'2.x' => array( 2 ),
			'3.x' => array( 3 ),
		);
	}

	/**
	 * @dataProvider data_library_versions
	 */
	public function test_every_registered_brush_file_exists( $version ) {
		$this->load_plugin_with_library( $version );

		$plugin_url = plugins_url( '/', dirname( __DIR__ ) . '/syntaxhighlighter.php' );
		$missing    = array();

		foreach ( wp_scripts()->registered as $handle => $script ) {
			if ( 0 !== strpos( $handle, 'syntaxhighlighter-brush-' ) ) {
				continue;
			}

			$file = str_replace( $plugin_url, dirname( __DIR__ ) . '/', $script->src );
			if ( ! file_exists( $file ) ) {
				$missing[] = $handle;
			}
		}

		$this->assertSame( array(), $missing );
	}

	public function test_core_stylesheet_url_changes_with_the_plugin_version() {
		apply_filters( 'the_content', '[php]echo 1;[/php]' );

		ob_start();
		$GLOBALS['SyntaxHighlighter']->maybe_output_scripts();
		$output = ob_get_clean();

		$this->assertMatchesRegularExpression( '/shCore\.css\?ver=[^"]*' . preg_quote( SYNTAXHIGHLIGHTER_VERSION, '/' ) . '/', $output );
	}

	/**
	 * Registers the scripts again, as a site set to this library version would.
	 */
	private function load_plugin_with_library( $version ) {
		update_option( 'syntaxhighlighter_settings', array( 'shversion' => $version ) );

		$GLOBALS['wp_scripts'] = null;
		$GLOBALS['wp_styles']  = null;
		unregister_block_type( 'syntaxhighlighter/code' );

		new SyntaxHighlighter();
	}
}
