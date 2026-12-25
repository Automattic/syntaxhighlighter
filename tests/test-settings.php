<?php
/**
 * Class SyntaxHighlighter_Evolved_Tests_Settings
 *
 * @package    SyntaxHighlighter_Evolved
 */

/**
 * Tests for saving the settings page.
 */
class SyntaxHighlighter_Evolved_Tests_Settings extends WP_UnitTestCase {
	/**
	 * WordPress says "Settings saved." unless it's given another message, so the plugin has to say that it reset them.
	 */
	public function test_resetting_the_settings_restores_the_defaults_and_says_so_once() {
		require_once ABSPATH . 'wp-admin/includes/template.php';
		$plugin                              = $GLOBALS['SyntaxHighlighter'];
		$_POST['syntaxhighlighter-defaults'] = 'Reset to Defaults';

		$settings = $plugin->validate_settings( array( 'tabsize' => 8 ) );
		// WordPress runs this twice when the settings are saved for the first time
		$plugin->validate_settings( $settings );

		unset( $_POST['syntaxhighlighter-defaults'] );
		$this->assertSame( $plugin->defaultsettings, $settings );
		$this->assertSame(
			array( 'Settings reset to defaults.' ),
			wp_list_pluck( get_settings_errors( 'syntaxhighlighter_settings' ), 'message' )
		);
	}
}
