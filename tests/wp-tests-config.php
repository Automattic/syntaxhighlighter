<?php
/**
 * WordPress test-suite configuration, used when running the tests in wp-env.
 *
 * wp-phpunit loads this file when WP_PHPUNIT__TESTS_CONFIG points to it, which
 * `make test` arranges. The database settings come from the environment, and
 * the fallbacks are the wp-env test database.
 *
 * WARNING: the WordPress test suite installs and DROPS tables with $table_prefix
 * in DB_NAME. Never point it at a database you care about.
 *
 * @package SyntaxHighlighter_Evolved
 */

// phpcs:disable WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedConstantFound -- WordPress core constants.

/**
 * Read an environment variable, returning a default when it is not set.
 *
 * @param string $name     Environment variable name.
 * @param string $fallback Value to use when the variable is unset.
 * @return string
 */
function syntaxhighlighter_test_env( $name, $fallback ) {
	$value = getenv( $name );
	return ( false === $value ) ? $fallback : $value;
}

define( 'DB_NAME', syntaxhighlighter_test_env( 'WP_PHPUNIT__DB_NAME', 'tests-wordpress' ) );
define( 'DB_USER', syntaxhighlighter_test_env( 'WP_PHPUNIT__DB_USER', 'root' ) );
define( 'DB_PASSWORD', syntaxhighlighter_test_env( 'WP_PHPUNIT__DB_PASSWORD', 'password' ) );
define( 'DB_HOST', syntaxhighlighter_test_env( 'WP_PHPUNIT__DB_HOST', 'tests-mysql' ) );
define( 'DB_CHARSET', 'utf8' );
define( 'DB_COLLATE', '' );

// A dedicated prefix so the suite never touches the wp-env site's own tables.
// phpcs:ignore WordPress.WP.GlobalVariablesOverride.Prohibited, VariableAnalysis.CodeAnalysis.VariableAnalysis.UnusedVariable
$table_prefix = 'wptests_';

define( 'WP_TESTS_DOMAIN', 'localhost' );
define( 'WP_TESTS_EMAIL', 'admin@example.org' );
define( 'WP_TESTS_TITLE', 'SyntaxHighlighter Evolved Tests' );

define( 'WP_PHP_BINARY', 'php' );

if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', syntaxhighlighter_test_env( 'WP_PHPUNIT__ABSPATH', '/var/www/html/' ) );
}
