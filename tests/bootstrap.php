<?php
/**
 * PHPUnit bootstrap file
 *
 * @package SyntaxHighlighter_Evolved
 */

// Composer's autoloader brings in the PHPUnit polyfills and, through
// wp-phpunit, sets WP_PHPUNIT__DIR to the bundled WordPress test library.
if ( file_exists( dirname( __DIR__ ) . '/vendor/autoload.php' ) ) {
	require_once dirname( __DIR__ ) . '/vendor/autoload.php';
}

// An explicit WP_TESTS_DIR wins, then the Composer-installed library, then the
// location that tests/bin/install-wp-tests.sh installs to.
$_tests_dir = getenv( 'WP_TESTS_DIR' );
if ( ! $_tests_dir ) {
	$_tests_dir = getenv( 'WP_PHPUNIT__DIR' );
}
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
