/* global wp */
( function ( wp ) {
	'use strict';

	const { blockEditor, blocks, components, coreData, data, element, i18n } = wp;
	const { BlockControls, InspectorControls, PanelColorSettings, useBlockProps, useSettings } = blockEditor;
	const { Button, CheckboxControl, Disabled, PanelBody, RangeControl, SelectControl, TextControl, ToggleControl, ToolbarButton, ToolbarGroup } = components;
	const { createElement: el, Fragment, useState } = element;
	const { __ } = i18n;
	const sizes = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };
	const text = value => typeof value === 'string' ? value.trim() : '';
	const labels = {
		label: __( 'Search', 'destiny-blocks' ),
		placeholder: __( 'Search…', 'destiny-blocks' ),
		buttonLabel: __( 'Search', 'destiny-blocks' ),
		allLabel: __( 'All categories', 'destiny-blocks' ),
		countLabel: __( 'Results', 'destiny-blocks' ),
		skuPrefix: __( 'SKU', 'destiny-blocks' ),
		allLabelResults: __( 'View all results', 'destiny-blocks' ),
		noResults: __( 'No results found.', 'destiny-blocks' ),
		suggestionLabel: __( 'Use', 'destiny-blocks' ),
		popularHeading: __( 'Popular searches', 'destiny-blocks' ),
	};
	const option = ( value, label ) => ( { value, label } );
	const directions = [ option( 'ASC', __( 'Ascending', 'destiny-blocks' ) ), option( 'DESC', __( 'Descending', 'destiny-blocks' ) ) ];

	function Content( { attributes: a, setAttributes, preview, setPreview } ) {
		const { types, taxonomies } = data.useSelect( select => {
			const store = select( coreData.store );
			return {
				types: store.getPostTypes( { per_page: -1 } ),
				taxonomies: store.getTaxonomies( { per_page: -1 } ),
			};
		}, [] );

		const selected = Array.isArray( a.postTypes ) ? a.postTypes : [];
		const any = selected.includes( 'any' );
		const choices = ( types || [] ).filter( type => type.viewable && ! [ 'attachment', 'product_variation' ].includes( type.slug ) );
		const taxonomy = ( taxonomies || [] ).find( tax => tax.slug === a.taxonomy );
		const mismatch = ! any && Array.isArray( taxonomy?.types ) && ! taxonomy.types.some( slug => selected.includes( slug ) );
		const terms = ( taxonomies || [] )
			.filter( tax => tax.visibility?.publicly_queryable !== false )
			.map( tax => option( tax.slug, tax.name ) );
		if ( ! terms.some( term => term.value === a.taxonomy ) ) {
			terms.unshift( option( a.taxonomy, a.taxonomy ) );
		}
		function change( key ) {
			return value => setAttributes( { [ key ]: value } );
		}
		function input( key, label, props = {} ) {
			return el( TextControl, { ...sizes, label, value: a[ key ], placeholder: labels[ key ], onChange: change( key ), ...props } );
		}
		function toggle( key, label, help ) {
			return el( ToggleControl, { __nextHasNoMarginBottom: true, label, help, checked: a[ key ], onChange: change( key ) } );
		}
		function select( key, label, options ) {
			return el( SelectControl, { ...sizes, label, options, value: a[ key ], onChange: change( key ) } );
		}
		function range( key, label, max ) {
			return el( RangeControl, { ...sizes, label, min: 1, max, value: a[ key ], onChange: change( key ) } );
		}
		const panel = ( title, ...children ) => el( PanelBody, { title, initialOpen: false, className: 'dbs-editor-controls' }, ...children );

		return el( InspectorControls, null,
			el( PanelBody, { title: __( 'Search form', 'destiny-blocks' ) },
				input( 'placeholder', __( 'Placeholder', 'destiny-blocks' ) ),
				input( 'label', __( 'Accessible label', 'destiny-blocks' ) ),
				select( 'buttonType', __( 'Search button', 'destiny-blocks' ), [
					option( 'icon', __( 'Icon', 'destiny-blocks' ) ),
					option( 'text', __( 'Text', 'destiny-blocks' ) ),
					option( 'none', __( 'No button', 'destiny-blocks' ) ),
				] ),
				a.buttonType !== 'none' && input( 'buttonLabel', __( 'Button label', 'destiny-blocks' ) ),
				input( 'redirectUrl', __( 'Results page URL', 'destiny-blocks' ), {
					inputMode: 'url', spellCheck: false, placeholder: '/search-results/',
					help: __( 'Leave blank to use the WordPress search page.', 'destiny-blocks' ),
				} ),
				select( 'scrollToTop', __( 'Scroll to search on focus', 'destiny-blocks' ), [
					option( 'never', __( 'Never', 'destiny-blocks' ) ),
					option( 'mobile', __( 'Phones', 'destiny-blocks' ) ),
					option( 'tablet', __( 'Phones and tablets', 'destiny-blocks' ) ),
					option( 'always', __( 'All screens', 'destiny-blocks' ) ),
				] ),
				el( ToggleControl, {
					__nextHasNoMarginBottom: true, label: __( 'Preview sample results', 'destiny-blocks' ),
					help: __( 'Only shown in the editor.', 'destiny-blocks' ),
					checked: preview === 'results',
					onChange: checked => {
						setAttributes( { showDummyResults: checked } );
						setPreview( checked ? 'results' : 'form' );
					},
				} )
			),
			panel( __( 'Search query', 'destiny-blocks' ),
				el( 'fieldset', null,
					el( 'legend', null, __( 'Post types', 'destiny-blocks' ) ),
					el( CheckboxControl, {
						__nextHasNoMarginBottom: true,
						label: __( 'All searchable types', 'destiny-blocks' ), checked: any,
						onChange: enabled => setAttributes( { postTypes: enabled ? [ 'any' ] : [ 'post', 'page' ] } ),
					} ),
					! any && choices.map( type => el( CheckboxControl, {
						key: type.slug, __nextHasNoMarginBottom: true,
						label: type.name, checked: selected.includes( type.slug ),
						disabled: selected.length === 1 && selected[ 0 ] === type.slug,
						onChange: enabled => setAttributes( {
							postTypes: enabled ? [ ...selected, type.slug ] : selected.filter( slug => slug !== type.slug ),
						} ),
					} ) )
				),
				range( 'limit', __( 'Results per search', 'destiny-blocks' ), 50 ),
				select( 'orderBy', __( 'Order by', 'destiny-blocks' ), [
					option( 'relevance', __( 'Relevance', 'destiny-blocks' ) ),
					option( 'title', __( 'Title', 'destiny-blocks' ) ),
					option( 'date', __( 'Publication date', 'destiny-blocks' ) ),
					option( 'modified', __( 'Last modified', 'destiny-blocks' ) ),
					option( 'menu_order', __( 'Menu order', 'destiny-blocks' ) ),
					option( 'ID', __( 'Post ID', 'destiny-blocks' ) ),
				] ),
				select( 'order', __( 'Order', 'destiny-blocks' ), directions ),
				toggle( 'ignoreSticky', __( 'Ignore sticky posts', 'destiny-blocks' ) ),
				input( 'noResults', __( 'No results message', 'destiny-blocks' ) )
			),
			panel( __( 'Taxonomy filter', 'destiny-blocks' ),
				toggle( 'includeTaxonomy', __( 'Include a taxonomy dropdown', 'destiny-blocks' ) ),
				a.includeTaxonomy && el( Fragment, null,
					select( 'taxonomy', __( 'Taxonomy', 'destiny-blocks' ), terms ),
					mismatch && el( 'p', null, __( 'This taxonomy is unavailable for the selected post types. Choose a matching type under Search query to display the dropdown.', 'destiny-blocks' ) ),
					input( 'allLabel', __( 'All terms label', 'destiny-blocks' ) ),
					select( 'taxOrderBy', __( 'Order terms by', 'destiny-blocks' ), [
						option( 'name', __( 'Name', 'destiny-blocks' ) ),
						option( 'term_order', __( 'Term order', 'destiny-blocks' ) ),
						option( 'count', __( 'Count', 'destiny-blocks' ) ),
					] ),
					select( 'taxOrder', __( 'Term order', 'destiny-blocks' ), directions ),
					toggle( 'hideEmpty', __( 'Hide empty terms', 'destiny-blocks' ) ),
					toggle( 'showTaxCount', __( 'Show term counts', 'destiny-blocks' ) )
				)
			),
			panel( __( 'Suggestions and popular searches', 'destiny-blocks' ),
				toggle( 'inlineSuggestions', __( 'Inline suggestions', 'destiny-blocks' ) ),
				a.inlineSuggestions && toggle( 'showSuggestionBar', __( 'Show suggestion bar', 'destiny-blocks' ) ),
				a.inlineSuggestions && a.showSuggestionBar && input( 'suggestionLabel', __( 'Suggestion label', 'destiny-blocks' ) ),
				toggle( 'popular', __( 'Popular searches', 'destiny-blocks' ), __( 'Count matches to public title words for up to 90 days since last use. Manage counts under Tools → Ajax Search Log.', 'destiny-blocks' ) ),
				a.popular && input( 'popularHeading', __( 'Heading', 'destiny-blocks' ) )
			),
			panel( __( 'Search results', 'destiny-blocks' ),
				toggle( 'showCount', __( 'Show result count', 'destiny-blocks' ) ),
				a.showCount && input( 'countLabel', __( 'Count label', 'destiny-blocks' ) ),
				toggle( 'showImage', __( 'Show featured image', 'destiny-blocks' ) ),
				toggle( 'showExcerpt', __( 'Show excerpt', 'destiny-blocks' ) ),
				a.showExcerpt && range( 'excerptLength', __( 'Excerpt length in characters', 'destiny-blocks' ), 2000 ),
				toggle( 'showAll', __( 'Show all results button', 'destiny-blocks' ) ),
				a.showAll && input( 'allLabelResults', __( 'View all label', 'destiny-blocks' ) )
			),
			panel( __( 'WooCommerce', 'destiny-blocks' ),
				el( 'p', null, __( 'Include products under Search query to use these options.', 'destiny-blocks' ) ),
				toggle( 'sku', __( 'Search by SKU', 'destiny-blocks' ) ),
				a.sku && toggle( 'skuAndText', __( 'Also match product text', 'destiny-blocks' ) ),
				toggle( 'showPrices', __( 'Show prices', 'destiny-blocks' ) ),
				toggle( 'showSku', __( 'Show SKU', 'destiny-blocks' ) ),
				a.showSku && input( 'skuPrefix', __( 'SKU prefix', 'destiny-blocks' ) )
			)
		);
	}

	// Keep per-area values optional. Empty values inherit the active theme's settings.
	const areas = {
		container: __( 'Search form', 'destiny-blocks' ),
		input: __( 'Search field', 'destiny-blocks' ),
		dropdown: __( 'Taxonomy dropdown', 'destiny-blocks' ),
		option: __( 'Dropdown item', 'destiny-blocks' ),
		taxCount: __( 'Term count', 'destiny-blocks' ),
		button: __( 'Search button', 'destiny-blocks' ),
		suggestion: __( 'Suggestion bar', 'destiny-blocks' ),
		popular: __( 'Popular searches', 'destiny-blocks' ),
		heading: __( 'Popular heading', 'destiny-blocks' ),
		term: __( 'Popular term', 'destiny-blocks' ),
		bar: __( 'Results count', 'destiny-blocks' ),
		results: __( 'Results panel', 'destiny-blocks' ),
		item: __( 'Result row', 'destiny-blocks' ),
		title: __( 'Result title', 'destiny-blocks' ),
		image: __( 'Featured image', 'destiny-blocks' ),
		excerpt: __( 'Excerpt', 'destiny-blocks' ),
		sku: __( 'SKU', 'destiny-blocks' ),
		sale: __( 'Original price', 'destiny-blocks' ),
		price: __( 'Current price', 'destiny-blocks' ),
		all: __( 'View all button', 'destiny-blocks' ),
		spinner: __( 'Loading spinner', 'destiny-blocks' ),
	};
	const presetPattern = /^var:preset\|color\|([a-z0-9_-]+)$/i;
	const hexPattern = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;

	function areaFields( area ) {
		const colours = {};
		const units = {};
		if ( [ 'input', 'dropdown', 'option', 'taxCount', 'button', 'suggestion', 'heading', 'term', 'bar', 'title', 'excerpt', 'sku', 'sale', 'price', 'all' ].includes( area ) ) {
			colours[ area + 'Color' ] = __( 'Text', 'destiny-blocks' );
			units[ area + 'FontSize' ] = [ __( 'Font size (px)', 'destiny-blocks' ), 100, 8 ];
			units[ area + 'Weight' ] = [ __( 'Font weight', 'destiny-blocks' ), 900, 100, 100 ];
		}
		if ( [ 'input', 'dropdown', 'option', 'button', 'suggestion', 'popular', 'bar', 'results', 'item', 'image', 'all' ].includes( area ) ) {
			colours[ area + 'Background' ] = __( 'Background', 'destiny-blocks' );
			colours[ area + 'BorderColor' ] = __( 'Border', 'destiny-blocks' );
			units[ area + 'BorderWidth' ] = [ __( 'Border width (px)', 'destiny-blocks' ), 20 ];
			units[ area + 'Radius' ] = [ __( 'Corner radius (px)', 'destiny-blocks' ), 100 ];
			units[ area + 'Padding' ] = [ __( 'Padding (px)', 'destiny-blocks' ), 100 ];
		}
		if ( [ 'option', 'button', 'suggestion', 'term', 'item', 'all' ].includes( area ) ) {
			colours[ area + 'HoverColor' ] = __( 'Text on hover', 'destiny-blocks' );
			colours[ area + 'HoverBackground' ] = __( 'Background on hover', 'destiny-blocks' );
		}
		if ( [ 'dropdown', 'button', 'suggestion' ].includes( area ) ) {
			colours[ area + 'IconColor' ] = __( 'Icon', 'destiny-blocks' );
			units[ area + 'IconSize' ] = [ __( 'Icon size (px)', 'destiny-blocks' ), 80, 8 ];
		}
		if ( [ 'button', 'dropdown', 'image', 'all' ].includes( area ) ) {
			units[ area + 'Width' ] = [ __( 'Width (px)', 'destiny-blocks' ), 640, 16 ];
		}
		if ( area === 'container' ) {
			units.width = [ __( 'Width (%)', 'destiny-blocks' ), 100, 10 ];
			units.maxWidth = [ __( 'Maximum width (px)', 'destiny-blocks' ), 1920, 100 ];
			units.gap = [ __( 'Gap (px)', 'destiny-blocks' ), 80 ];
		}
		if ( area === 'input' ) {
			colours.inputFocusColor = __( 'Background on focus', 'destiny-blocks' );
			units.inputWidth = [ __( 'Width (%)', 'destiny-blocks' ), 100, 10 ];
		}
		if ( area === 'dropdown' ) {
			units.dropdownIconRight = [ __( 'Icon inset from right (px)', 'destiny-blocks' ), 100 ];
			units.dropdownIconTop = [ __( 'Icon inset from top (px)', 'destiny-blocks' ), 100 ];
		}
		if ( area === 'taxCount' ) units.taxCountGap = [ __( 'Gap (px)', 'destiny-blocks' ), 100 ];
		if ( area === 'results' ) {
			units.resultsMaxHeight = [ __( 'Maximum height (px)', 'destiny-blocks' ), 1500, 80 ];
			units.resultsOffset = [ __( 'Gap below search form (px)', 'destiny-blocks' ), 100 ];
		}
		if ( area === 'image' ) units.imageHeight = [ __( 'Height (px)', 'destiny-blocks' ), 640, 16 ];
		if ( area === 'spinner' ) {
			colours.spinnerColor = __( 'Primary', 'destiny-blocks' );
			colours.spinnerSecondary = __( 'Secondary', 'destiny-blocks' );
			units.spinnerTop = [ __( 'Inset from top (px)', 'destiny-blocks' ), 100 ];
			units.spinnerRight = [ __( 'Inset from right (px)', 'destiny-blocks' ), 100 ];
		}
		return { colours, units };
	}

	const fields = Object.fromEntries( Object.keys( areas ).map( area => [ area, areaFields( area ) ] ) );
	function designStyle( design ) {
		const style = {};
		const cssName = key => '--dbs-' + key.replace( /[A-Z]/g, c => '-' + c.toLowerCase() );
		for ( const { colours, units } of Object.values( fields ) ) {
			for ( const key of Object.keys( colours ) ) {
				const stored = text( design[ key ] );
				const preset = presetPattern.exec( stored );
				if ( preset ) style[ cssName( key ) ] = 'var(--wp--preset--color--' + preset[ 1 ] + ')';
				else if ( hexPattern.test( stored ) ) style[ cssName( key ) ] = stored;
			}
			for ( const key of Object.keys( units ) ) {
				const value = design[ key ];
				if ( ! Number.isFinite( value ) ) continue;
				const unit = [ 'width', 'inputWidth' ].includes( key ) ? '%' : key.endsWith( 'Weight' ) ? '' : 'px';
				style[ cssName( key ) ] = value + unit;
			}
		}
		if ( [ 'flex-start', 'center', 'flex-end' ].includes( design.itemAlign ) ) style[ '--dbs-item-align' ] = design.itemAlign;
		return style;
	}

	function Styles( { design, setAttributes, setPreview } ) {
		const [ area, setArea ] = useState( 'container' );
		const [ custom, theme, defaults, showDefaults ] = useSettings(
			'color.palette.custom', 'color.palette.theme', 'color.palette.default', 'color.defaultPalette'
		);
		const palette = [ custom, theme, showDefaults && defaults ].filter( Array.isArray ).flat();
		const { colours, units } = fields[ area ];
		const keys = [ ...Object.keys( colours ), ...Object.keys( units ) ];
		if ( area === 'item' ) keys.push( 'itemAlign' );

		function change( key, value ) {
			const next = { ...design };
			if ( value === undefined || value === '' || value === null ) delete next[ key ];
			else next[ key ] = value;
			setAttributes( { design: next } );
		}
		function switchArea( key ) {
			setArea( key );
			if ( [ 'dropdown', 'option', 'taxCount' ].includes( key ) ) setPreview( 'dropdown' );
			else if ( [ 'popular', 'heading', 'term' ].includes( key ) ) setPreview( 'popular' );
			else if ( key === 'spinner' ) setPreview( 'spinner' );
			else if ( ! [ 'container', 'input', 'button' ].includes( key ) ) setPreview( 'results' );
		}
		const settings = Object.entries( colours ).map( ( [ key, label ] ) => {
			const stored = text( design[ key ] );
			const match = presetPattern.exec( stored );
			return {
				label,
				value: match ? palette.find( entry => entry.slug === match[ 1 ] )?.color : stored || undefined,
				onChange: value => {
					const slug = value && palette.find( entry => entry.color === value )?.slug;
					change( key, slug ? 'var:preset|color|' + slug : value );
				},
			};
		} );
		return el( InspectorControls, { group: 'styles' },
			el( PanelBody, { title: __( 'Search design', 'destiny-blocks' ) },
				el( SelectControl, {
					...sizes, label: __( 'Style area', 'destiny-blocks' ), value: area,
					options: Object.entries( areas ).map( ( [ key, label ] ) => option( key, label ) ),
					onChange: switchArea,
				} ),
				area === 'item' && el( SelectControl, {
					...sizes, label: __( 'Vertical alignment', 'destiny-blocks' ),
					value: design.itemAlign || '', onChange: value => change( 'itemAlign', value ),
					options: [
						option( '', __( 'Default', 'destiny-blocks' ) ), option( 'flex-start', __( 'Top', 'destiny-blocks' ) ),
						option( 'center', __( 'Centre', 'destiny-blocks' ) ), option( 'flex-end', __( 'Bottom', 'destiny-blocks' ) ),
					],
				} ),
				Object.entries( units ).map( ( [ key, [ label, max, min = 0, step = 1 ] ] ) =>
					el( RangeControl, {
						...sizes, key, label, min, max, step, allowReset: true,
						value: design[ key ], onChange: value => change( key, value ),
					} )
				),
				el( Button, {
					variant: 'tertiary',
					disabled: ! keys.some( key => design[ key ] !== undefined ),
					onClick: () => setAttributes( { design: Object.fromEntries( Object.entries( design ).filter( ( [ key ] ) => ! keys.includes( key ) ) ) } ),
				}, __( 'Reset this area', 'destiny-blocks' ) )
			),
			settings.length > 0 && el( PanelColorSettings, {
				key: area, title: areas[ area ], enableAlpha: false, colorSettings: settings,
			} )
		);
	}

	function Icon( { name } ) {
		const paths = {
			search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
			clear: 'M6 6l12 12M18 6 6 18',
			down: 'M5 9l7 7 7-7',
			arrow: 'M4 12h16m-7-7 7 7-7 7',
			image: 'M3 4h18v16H3zM3 17l5-5 4 4 4-6 5 7M10 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
		};
		return el( 'svg', {
			width: 20, height: 20, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: false, fill: 'none',
			stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round',
		}, el( 'path', { d: paths[ name ] } ) );
	}

	const modes = {
		form: __( 'Search form', 'destiny-blocks' ),
		results: __( 'Sample results', 'destiny-blocks' ),
		empty: __( 'No results', 'destiny-blocks' ),
		dropdown: __( 'Taxonomy dropdown', 'destiny-blocks' ),
		popular: __( 'Popular searches', 'destiny-blocks' ),
		spinner: __( 'Loading', 'destiny-blocks' ),
	};

	function Preview( { attributes: a, preview } ) {
		const label = key => text( a[ key ] ) || labels[ key ];
		const results = preview === 'results';
		const dropdown = preview === 'dropdown';
		const loading = preview === 'spinner';
		const empty = preview === 'empty';
		const popular = preview === 'popular';
		const products = a.postTypes?.includes( 'product' ) || a.showSku || a.sku;
		const titles = products
			? [ __( 'Coastal print', 'destiny-blocks' ), __( 'Coastal notebook', 'destiny-blocks' ) ]
			: [ __( 'Coastal walks', 'destiny-blocks' ), __( 'Coastal towns', 'destiny-blocks' ) ];
		const descriptions = [
			__( 'A guide to the paths and landmarks along the shore.', 'destiny-blocks' ),
			__( 'Discover the harbour, local studios and galleries.', 'destiny-blocks' ),
		];
		const categories = [ __( 'Guides', 'destiny-blocks' ), __( 'News', 'destiny-blocks' ) ];
		const query = results || loading ? __( 'Coast', 'destiny-blocks' ) : '';
		const section = ( name, ...children ) => el( 'div', { className: 'dbs-' + name }, ...children );
		const button = ( name, ...children ) => el( 'button', { type: 'button', className: 'dbs-' + name }, ...children );
		const icon = name => el( Icon, { name } );

		return el( Fragment, null,
			el( Disabled, { className: 'dbs-form' },
				( a.includeTaxonomy || dropdown ) && section( 'category',
					button( 'tax', el( 'span', null, label( 'allLabel' ) ), icon( 'down' ) ),
					dropdown && section( 'options',
						button( 'option', label( 'allLabel' ) ),
						categories.map( ( name, i ) => el( 'button', { key: name, type: 'button', className: 'dbs-option' }, name,
							a.showTaxCount && el( 'span', { className: 'dbs-tax-count' }, i + 2 )
						) )
					)
				),
				section( 'field',
					el( 'input', { className: 'dbs-input', type: 'search', readOnly: true, 'aria-label': label( 'label' ), placeholder: label( 'placeholder' ), value: query } ),
					loading && el( 'span', { className: 'dbs-spinner' } ),
					results && button( 'clear', icon( 'clear' ) )
				),
				a.buttonType !== 'none' && button( 'submit wp-element-button', a.buttonType === 'icon' ? icon( 'search' ) : label( 'buttonLabel' ) )
			),
			( results || empty || popular ) && el( Disabled, { className: 'dbs-panel' },
				popular && section( 'popular',
					el( 'strong', { className: 'dbs-heading' }, label( 'popularHeading' ) ),
					titles.map( name => el( 'button', { key: name, type: 'button', className: 'dbs-term' }, name ) )
				),
				empty && section( 'empty', label( 'noResults' ) ),
				results && a.inlineSuggestions && a.showSuggestionBar &&
					button( 'suggestion', el( 'span', null, label( 'suggestionLabel' ) ), el( 'strong', null, titles[ 0 ] ), icon( 'arrow' ) ),
				results && a.showCount && section( 'top', el( 'span', null, label( 'countLabel' ) + ' ' + titles.length ) ),
				results && section( 'items', titles.slice( 0, a.limit ).map( ( title, i ) =>
					el( 'a', { key: title, className: 'dbs-item' },
						a.showImage && el( 'span', { className: 'dbs-image' }, icon( 'image' ) ),
						el( 'span', { className: 'dbs-body' },
							el( 'strong', { className: 'dbs-title' }, title ),
							a.showExcerpt && el( 'span', { className: 'dbs-excerpt' }, descriptions[ i ].slice( 0, a.excerptLength ) ),
							a.showSku && el( 'span', { className: 'dbs-sku' }, label( 'skuPrefix' ) + ' A10' + i ),
							a.showPrices && el( 'span', { className: 'dbs-price' }, el( 'del', { className: 'dbs-sale' }, '€24' ), ' ', el( 'span', { className: 'dbs-current' }, '€19' ) )
						)
					)
				) ),
				results && a.showAll && el( 'a', { className: 'dbs-all wp-element-button' }, label( 'allLabelResults' ) )
			),
			preview !== 'form' && el( 'small', { className: 'dbs-editor__note' }, __( 'Editor preview only. Open the page to try a live search.', 'destiny-blocks' ) )
		);
	}

	function Edit( { attributes, setAttributes } ) {
		const [ preview, setPreview ] = useState( attributes.showDummyResults ? 'results' : 'form' );
		const design = attributes.design || {};
		const props = useBlockProps( { className: 'db-search dbs-editor', style: designStyle( design ) } );
		return el( Fragment, null,
			el( BlockControls, null,
				el( ToolbarGroup, null,
					el( ToolbarButton, {
						icon: 'visibility', label: __( 'Preview sample results', 'destiny-blocks' ), isPressed: preview === 'results',
						onClick: () => setPreview( preview === 'results' ? 'form' : 'results' ),
					} ),
					el( components.ToolbarDropdownMenu, {
						icon: 'list-view', label: __( 'Search previews', 'destiny-blocks' ),
						controls: Object.entries( modes ).map( ( [ key, title ] ) => ( {
							title, isActive: preview === key, onClick: () => setPreview( key ),
						} ) ),
					} )
				)
			),
			el( Content, { attributes, setAttributes, preview, setPreview } ),
			el( Styles, { design, setAttributes, setPreview } ),
			el( 'div', props, el( Preview, { attributes, preview } ) )
		);
	}

	blocks.registerBlockType( 'destiny-blocks/ajax-search', { edit: Edit, save: () => null } );
} )( wp );
