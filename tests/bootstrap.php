<?php
/**
 * PHPUnit bootstrap file
 *
 * @package SyntaxHighlighter_Evolved
 */

// Composer's autoloader brings in the PHPUnit polyfills the WordPress test library needs.
if ( file_exists( dirname( __DIR__ ) . '/vendor/autoload.php' ) ) {
	require_once dirname( __DIR__ ) . '/vendor/autoload.php';
}

// wp-env's tests-cli container sets WP_TESTS_DIR to a test library that matches
// its WordPress. Otherwise use where tests/bin/install-wp-tests.sh installs it.
$_tests_dir = getenv( 'WP_TESTS_DIR' );
if ( ! $_tests_dir ) {
	$_tests_dir = '/tmp/wordpress-tests-lib';
}

// Give access to tests_add_filter() function.
require_once $_tests_dir . '/includes/functions.php';

/**
 * Manually load the plugin being tested.
 */
function _manually_load_plugin() {
	require dirname( dirname( __FILE__ ) ) . '/syntaxhighlighter.php';
}
tests_add_filter( 'muplugins_loaded', '_manually_load_plugin' );

// Start up the WP testing environment.
require $_tests_dir . '/includes/bootstrap.php';
