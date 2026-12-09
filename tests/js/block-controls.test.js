/**
 * Every control in the block inspector needs a stable aria-label. Gutenberg gives each control a generated id
 * that changes as controls are added or removed, so automation and assistive tools can't rely on an id. The
 * visible labels gave the controls accessible names; these tests keep an aria-label with the same text as a
 * stable way to find each input.
 *
 * Run with `node --test tests/js/*.test.js tests/js/wp-autop.js`.
 */
const { test } = require( 'node:test' );
const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const vm = require( 'node:vm' );

const root = path.join( __dirname, '..', '..' );

// The block settings to check, and the aria-label each control should carry.
const controls = [
	{
		name: 'Code Language',
		attributes: { language: 'php' },
		supported: { language: true },
		aria: 'Code Language',
	},
	{
		name: 'Show Line Numbers',
		attributes: { lineNumbers: true },
		supported: { lineNumbers: true },
		aria: 'Show Line Numbers',
	},
	{
		name: 'First Line Number',
		attributes: { lineNumbers: true, firstLineNumber: 1 },
		supported: { lineNumbers: true, firstLineNumber: true },
		aria: [ 'Show Line Numbers', 'First Line Number' ],
	},
	{
		name: 'Highlight Lines',
		attributes: { highlightLines: '1,5' },
		supported: { highlightLines: true },
		aria: 'Highlight Lines',
	},
	{
		name: 'Wrap Long Lines',
		attributes: { wrapLines: true },
		supported: { wrapLines: true },
		aria: 'Wrap Long Lines',
	},
	{
		name: 'Make URLs Clickable',
		attributes: { makeURLsClickable: true },
		supported: { makeURLsClickable: true },
		aria: 'Make URLs Clickable',
	},
	{
		name: 'Enable edit mode on double click',
		attributes: { quickCode: true },
		supported: { quickCode: true },
		aria: 'Enable edit mode on double click',
	},
];

/**
 * Compiles src/code-block/settings.js to plain objects with the JSX runtime stubbed out.
 * The stub records every element and its props, so the tests can read the props the block
 * passes to its controls without rendering anything.
 */
function loadSettings() {
	const babel = require( '@babel/core' );
	// The tests don't render anything, so the JSX runtime only builds plain objects.
	const jsxRuntime = {
		jsx: ( type, props ) => ( { type, props } ),
		jsxs: ( type, props ) => ( { type, props } ),
		Fragment: 'Fragment',
	};
	const source = fs.readFileSync( path.join( root, 'src/code-block/settings.js' ), 'utf8' );
	const { code } = babel.transformSync( source, {
		presets: [ [ require.resolve( '@babel/preset-react' ), { runtime: 'automatic' } ] ],
		plugins: [ '@babel/plugin-transform-modules-commonjs' ],
		filename: 'settings.js',
	} );

	const modules = {
		'@wordpress/components': {
			PanelBody: 'PanelBody',
			PanelRow: 'PanelRow',
			SelectControl: 'SelectControl',
			ToggleControl: 'ToggleControl',
			TextControl: 'TextControl',
			ToolbarGroup: 'ToolbarGroup',
		},
		'@wordpress/element/jsx-runtime': jsxRuntime,
		'react/jsx-runtime': jsxRuntime,
		'@wordpress/element': { Fragment: 'Fragment' },
		'@wordpress/editor': { InspectorControls: 'InspectorControls', BlockControls: 'BlockControls' },
		'@wordpress/i18n': { __: ( text ) => text },
		'./toolbar.language': () => null,
	};
	const sandbox = {
		module: { exports: {} },
		window: {},
		require: ( name ) => {
			if ( ! modules[ name ] ) {
				throw new Error( `Unexpected require: ${ name }` );
			}
			return modules[ name ];
		},
	};
	sandbox.exports = sandbox.module.exports;
	vm.runInNewContext( code, sandbox );
	return { settings: sandbox.module.exports.default, window: sandbox.window };
}

const { settings, window } = loadSettings();

function collectElements( node, found = [] ) {
	if ( Array.isArray( node ) ) {
		node.forEach( ( child ) => collectElements( child, found ) );
	} else if ( node && typeof node === 'object' && node.props ) {
		found.push( node );
		collectElements( node.props.children, found );
	}
	return found;
}

function renderControl( control ) {
	const supported = {
		language: false,
		lineNumbers: false,
		firstLineNumber: false,
		highlightLines: false,
		wrapLines: false,
		makeURLsClickable: false,
		quickCode: false,
		...control.supported,
	};
	for ( const key of Object.keys( supported ) ) {
		supported[ key ] = { supported: supported[ key ] };
	}

	window.syntaxHighlighterData = { settings: supported, brushes: { php: 'PHP' } };

	const defaults = {
		language: '',
		lineNumbers: false,
		firstLineNumber: 1,
		highlightLines: '',
		wrapLines: false,
		makeURLsClickable: false,
		quickCode: false,
	};
	const element = settings( {
		attributes: { ...defaults, ...control.attributes },
		setAttributes: () => {},
	} );

	const ariaLabels = collectElements( element )
		.map( ( el ) => el.props?.[ 'aria-label' ] )
		.filter( ( label ) => label !== undefined );
	const expected = Array.isArray( control.aria ) ? control.aria : [ control.aria ];
	assert.deepEqual( ariaLabels, expected, `aria-labels in ${ control.name }` );
}

for ( const control of controls ) {
	test( `${ control.name } is passed a stable aria-label`, () => {
		renderControl( control );
	} );
}

test( 'Every inspector control has an aria-label matching its visible label', () => {
	const features = [
		'language',
		'lineNumbers',
		'firstLineNumber',
		'highlightLines',
		'wrapLines',
		'makeURLsClickable',
		'quickCode',
	];
	const supported = {};
	for ( const key of features ) {
		supported[ key ] = { supported: true };
	}
	window.syntaxHighlighterData = { settings: supported, brushes: { php: 'PHP' } };

	const element = settings( {
		attributes: {
			language: 'php',
			lineNumbers: true,
			firstLineNumber: 1,
			highlightLines: '1,5',
			wrapLines: true,
			makeURLsClickable: true,
			quickCode: true,
		},
		setAttributes: () => {},
	} );
	const inputControls = collectElements( element ).filter( ( el ) =>
		[ 'SelectControl', 'TextControl', 'ToggleControl' ].includes( el.type )
	);
	assert.equal( inputControls.length, 7 );
	for ( const control of inputControls ) {
		assert.equal( control.props[ 'aria-label' ], control.props.label, `aria-label on ${ control.props.label }` );
	}
} );

