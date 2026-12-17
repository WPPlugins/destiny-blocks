/* global wp */
( function ( wp ) {
	'use strict';

	const { a11y, blocks, blockEditor, components, element, i18n } = wp;
	const { InspectorControls, PanelColorSettings, useBlockProps, useSettings } = blockEditor;
	const { Button, PanelBody, SelectControl, TextControl, ToggleControl } = components;
	const { createElement: el, Fragment, useLayoutEffect, useRef, useState } = element;
	const { __, sprintf } = i18n;
	const controlSize = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };
	const text = value => typeof value === 'string' ? value : '';

	function safeUrl( value ) {
		const url = text( value ).trim();
		if ( ! url ) return '';
		try {
			const { protocol } = new URL( url, 'https://example.invalid/' );
			return [ 'http:', 'https:', 'mailto:', 'tel:' ].includes( protocol ) ? url : '';
		} catch {
			return '';
		}
	}

	// Keep the preset identity when a theme colour is chosen. Custom hex colours stay literal.
	const preset = /^var:preset\|color\|([a-z0-9-]+)$/;
	const hex = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

	function tableColor( value ) {
		const match = preset.exec( text( value ) );
		if ( match ) return 'var(--wp--preset--color--' + match[ 1 ] + ')';
		return hex.test( text( value ) ) ? value : undefined;
	}

	function Settings( { attributes, setAttributes } ) {
		const [ theme, custom, defaults, showDefaults ] = useSettings(
			'color.palette.theme', 'color.palette.custom', 'color.palette.default', 'color.defaultPalette'
		);
		const palette = [ ...( custom || [] ), ...( theme || [] ), ...( showDefaults && defaults || [] ) ];
		const toggle = ( name, label ) => el( ToggleControl, {
			__nextHasNoMarginBottom: true, label,
			checked: attributes[ name ],
			onChange: value => setAttributes( { [ name ]: value } ),
		} );
		const colour = ( name, label ) => {
			const stored = attributes[ name ];
			const match = preset.exec( text( stored ) );
			return {
				label,
				value: match ? palette.find( item => item.slug === match[ 1 ] )?.color : tableColor( stored ),
				onChange: value => {
					const slug = value && palette.find( item => item.color === value )?.slug;
					const next = slug && /^[a-z0-9-]+$/.test( slug ) ? 'var:preset|color|' + slug : value;
					setAttributes( { [ name ]: next || '' } );
				},
			};
		};
		return el( InspectorControls, null,
			el( PanelBody, { title: __( 'Table layout', 'destiny-blocks' ) },
				toggle( 'rowHeaders', __( 'Use first column as row headers', 'destiny-blocks' ) ),
				el( SelectControl, {
					...controlSize,
					label: __( 'Small screens', 'destiny-blocks' ),
					value: attributes.mobile,
					options: [
						{ value: 'rows', label: __( 'Expand rows', 'destiny-blocks' ) },
						{ value: 'columns', label: __( 'Expand columns', 'destiny-blocks' ) },
						{ value: 'scroll', label: __( 'Scroll horizontally', 'destiny-blocks' ) },
					],
					onChange: mobile => setAttributes( { mobile } ),
				} ),
				attributes.mobile !== 'scroll' && el( SelectControl, {
					...controlSize,
					label: __( 'Switch layout at', 'destiny-blocks' ),
					value: attributes.breakpoint,
					options: [ '480', '640', '768', '960' ].map( value => ( { value, label: value + ' px' } ) ),
					onChange: breakpoint => setAttributes( { breakpoint } ),
				} ),
				attributes.mobile !== 'scroll' && toggle( 'firstOpen', __( 'Expand the first item by default', 'destiny-blocks' ) )
			),
			el( PanelColorSettings, {
				title: __( 'Header colours', 'destiny-blocks' ),
				colorSettings: [
					colour( 'headBackground', __( 'Column header background', 'destiny-blocks' ) ),
					colour( 'headColor', __( 'Column header text', 'destiny-blocks' ) ),
					colour( 'rowBackground', __( 'Row header background', 'destiny-blocks' ) ),
					colour( 'rowColor', __( 'Row header text', 'destiny-blocks' ) ),
				],
			} )
		);
	}

	// Share the semantic table structure between the editor and plugin-free fallback.
	function table( { caption, headers, rows, rowHeaders }, renderCell ) {
		const cells = row => headers.map( ( header, column ) => {
			const scope = row < 0 ? 'col' : rowHeaders && ! column ? 'row' : undefined;
			const value = text( row < 0 ? header : rows[ row ]?.[ column ] );
			return el( scope ? 'th' : 'td', { key: column, scope }, renderCell( value, row, column ) );
		} );
		return el( 'table', null,
			text( caption ) && el( 'caption', null, caption ),
			el( 'thead', null, el( 'tr', null, cells( -1 ) ) ),
			el( 'tbody', null, rows.map( ( _, row ) => el( 'tr', { key: row }, cells( row ) ) ) )
		);
	}

	function Edit( { attributes, setAttributes } ) {
		const { headers, rows, links } = attributes;
		const [ selection, select ] = useState( [ 0, 0 ] );
		const row = Math.min( selection[ 0 ], rows.length - 1 );
		const column = Math.min( selection[ 1 ], headers.length - 1 );
		const key = row + ':' + column;
		const link = links[ key ];
		const grid = useRef( null );
		const focus = useRef( false );
		const props = useBlockProps( {
			className: 'db-table db-table-edit',
			style: {
				'--db-head-background': tableColor( attributes.headBackground ),
				'--db-head-color': tableColor( attributes.headColor ),
				'--db-row-background': tableColor( attributes.rowBackground ),
				'--db-row-color': tableColor( attributes.rowColor ),
			},
		} );

		useLayoutEffect( () => {
			if ( ! headers.length && ! rows.length ) {
				setAttributes( {
					headers: [ __( 'Pass', 'destiny-blocks' ), __( 'Price', 'destiny-blocks' ), __( 'Days', 'destiny-blocks' ), __( 'Nights', 'destiny-blocks' ) ],
					rows: [
						[ __( 'Day', 'destiny-blocks' ), '€65', '1', '0' ],
						[ __( 'Weekend', 'destiny-blocks' ), '€155', '3', '0' ],
						[ __( 'Camping', 'destiny-blocks' ), '€195', '3', '3' ],
					],
				} );
			}
			if ( focus.current ) {
				grid.current?.querySelector( '[data-cell="' + key + '"]' )?.focus();
				focus.current = false;
			}
		}, [ headers, rows, key, setAttributes ] );

		// Project values and links through the same permutation. A null index adds a blank cell.
		function change( isRow, action, message ) {
			const rr = rows.map( ( _, i ) => i );
			const cc = headers.map( ( _, i ) => i );
			const order = isRow ? rr : cc;
			const index = isRow ? row : column;
			let next = index;
			if ( action === 'add' ) {
				next = order.push( null ) - 1;
			} else if ( action === 'remove' ) {
				order.splice( index, 1 );
				next = Math.min( index, order.length - 1 );
			} else {
				next += action;
				[ order[ index ], order[ next ] ] = [ order[ next ], order[ index ] ];
			}
			const newLinks = {};
			const newRows = rr.map( ( r, i ) => cc.map( ( c, j ) => {
				const source = links[ r + ':' + c ];
				if ( source ) newLinks[ i + ':' + j ] = source;
				return text( rows[ r ]?.[ c ] );
			} ) );
			focus.current = true;
			select( isRow ? [ next, column ] : [ row, next ] );
			setAttributes( { headers: cc.map( c => text( headers[ c ] ) ), rows: newRows, links: newLinks } );
			a11y.speak( message );
		}

		function field( value, r, c ) {
			const cellKey = r + ':' + c;
			return el( 'input', {
				type: 'text', value, 'data-cell': cellKey,
				className: links[ cellKey ]?.url ? 'is-linked' : undefined,
				'aria-label': r < 0
					/* translators: %d is the column number. */
					? sprintf( __( 'Column %d heading', 'destiny-blocks' ), c + 1 )
					/* translators: 1: row number, 2: column number, 3: column title. */
					: sprintf( __( 'Row %1$d, column %2$d, %3$s', 'destiny-blocks' ), r + 1, c + 1, text( headers[ c ] ) ),
				onFocus: () => select( [ r, c ] ),
				onChange: event => {
					const updated = ( r < 0 ? headers : rows[ r ] || [] ).slice();
					updated[ c ] = event.target.value;
					setAttributes( r < 0 ? { headers: updated } : { rows: rows.map( ( item, i ) => i === r ? updated : item ) } );
				},
			} );
		}

		function setLink( url, newTab ) {
			const updated = { ...links };
			if ( url ) updated[ key ] = { url, newTab: !! newTab };
			else delete updated[ key ];
			setAttributes( { links: updated } );
		}

		const button = ( label, isRow, action, message, disabled = false ) => el( Button, {
			variant: action === 'add' ? 'secondary' : 'tertiary',
			isDestructive: action === 'remove', disabled,
			onClick: () => change( isRow, action, message ),
		}, label );

		return el( Fragment, null,
			el( Settings, { attributes, setAttributes } ),
			el( 'div', props,
				el( TextControl, {
					...controlSize,
					label: __( 'Table caption (optional)', 'destiny-blocks' ),
					value: text( attributes.caption ),
					onChange: caption => setAttributes( { caption } ),
				} ),
				el( 'div', { className: 'db-table-edit__grid', ref: grid }, table( attributes, field ) ),
				el( 'div', { className: 'db-table-edit__controls' },
					button( __( 'Add column', 'destiny-blocks' ), false, 'add', __( 'Column added.', 'destiny-blocks' ) ),
					button( __( 'Move column left', 'destiny-blocks' ), false, -1, __( 'Column moved left.', 'destiny-blocks' ), column <= 0 ),
					button( __( 'Move column right', 'destiny-blocks' ), false, 1, __( 'Column moved right.', 'destiny-blocks' ), column === headers.length - 1 ),
					button( __( 'Remove column', 'destiny-blocks' ), false, 'remove', __( 'Column removed.', 'destiny-blocks' ), headers.length <= 2 )
				),
				el( 'div', { className: 'db-table-edit__controls' },
					button( __( 'Add row', 'destiny-blocks' ), true, 'add', __( 'Row added.', 'destiny-blocks' ) ),
					button( __( 'Move row up', 'destiny-blocks' ), true, -1, __( 'Row moved up.', 'destiny-blocks' ), row <= 0 ),
					button( __( 'Move row down', 'destiny-blocks' ), true, 1, __( 'Row moved down.', 'destiny-blocks' ), row < 0 || row === rows.length - 1 ),
					button( __( 'Remove row', 'destiny-blocks' ), true, 'remove', __( 'Row removed.', 'destiny-blocks' ), row < 0 || rows.length <= 1 )
				),
				row >= 0 && el( 'div', { className: 'db-table-edit__controls', key },
					el( TextControl, {
						...controlSize,
						/* translators: 1: row number, 2: column number. */
						label: sprintf( __( 'Link for row %1$d, column %2$d (optional)', 'destiny-blocks' ), row + 1, column + 1 ),
						value: text( link?.url ),
						help: link?.url && ! safeUrl( link.url ) ? __( 'Enter a valid website, email or telephone link.', 'destiny-blocks' ) : undefined,
						onChange: url => setLink( url, link?.newTab ),
					} ),
					!! link?.url && el( ToggleControl, {
						__nextHasNoMarginBottom: true,
						label: __( 'Open in new tab', 'destiny-blocks' ),
						checked: !! link.newTab,
						onChange: newTab => setLink( link.url, newTab ),
					} )
				)
			)
		);
	}

	function Save( { attributes } ) {
		const props = useBlockProps.save();
		if ( ! attributes.headers.length ) return null;
		return el( 'div', props, table( attributes, ( value, row, column ) => {
			const link = row >= 0 && attributes.links[ row + ':' + column ];
			const href = safeUrl( link?.url );
			if ( ! href || ! value.trim() ) return value;
			return el( 'a', {
				href,
				target: link.newTab ? '_blank' : undefined,
				rel: link.newTab ? 'noopener noreferrer' : undefined,
			}, value );
		} ) );
	}

	blocks.registerBlockType( 'destiny-blocks/responsive-table', { edit: Edit, save: Save } );
} )( wp );
