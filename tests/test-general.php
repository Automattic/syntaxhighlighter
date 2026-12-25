<?php
/**
 * Class SyntaxHighlighter_Evolved_Tests_General
 *
 * @package    SyntaxHighlighter_Evolved
 */

/**
 * Tests for SyntaxHighlighter Evolved.
 */
class SyntaxHighlighter_Evolved_Tests_General extends WP_UnitTestCase {
	public function test_verify_no_parse_errors() {
		$this->assertTrue( true );
	}

	/**
	 * @dataProvider data_maxheight_values
	 */
	public function test_validate_settings_maxheight( $value, $expected ) {
		$settings = array(
			'shversion'     => 3,
			'theme'         => 'default',
			'padlinenumbers' => 'false',
			'firstline'     => 1,
			'tabsize'       => 4,
			'maxheight'     => $value,
		);

		$validated = $GLOBALS['SyntaxHighlighter']->validate_settings( $settings );

		$this->assertSame( $expected, $validated['maxheight'] );
	}

	public static function data_maxheight_values() {
		return array(
			'negative'   => array( '-5', 0 ),
			'empty'      => array( '', 0 ),
			'non-numeric' => array( 'abc', 0 ),
			'disabled'   => array( '0', 0 ),
			'positive'   => array( '300', 300 ),
			'with suffix' => array( '300px', 300 ),
		);
	}

	public function test_validate_settings_missing_maxheight() {
		$settings = array(
			'shversion'      => 3,
			'theme'          => 'default',
			'padlinenumbers' => 'false',
			'firstline'      => 1,
			'tabsize'        => 4,
		);

		$validated = $GLOBALS['SyntaxHighlighter']->validate_settings( $settings );

		$this->assertSame( 0, $validated['maxheight'] );
	}
}
