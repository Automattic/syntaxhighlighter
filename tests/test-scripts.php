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
