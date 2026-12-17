/* global wp */
( function ( wp ) {
	'use strict';

	const { a11y, blocks, blockEditor, components, element, i18n } = wp;
	const { InspectorControls, MediaUpload, MediaUploadCheck, PanelColorSettings, useBlockProps, useSettings } = blockEditor;
	const { Button, PanelBody, RangeControl, SelectControl, TextControl, TextareaControl } = components;
	const { createElement: el, Fragment, useLayoutEffect, useRef, useState } = element;
	const { __, sprintf } = i18n;
	const sizes = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };
	const text = value => typeof value === 'string' ? value : '';
	const pointsOf = attributes => Array.isArray( attributes.points ) ? attributes.points : [];
	const coordinate = value => Number.isFinite( value ) ? Math.max( 0, Math.min( 100, Math.round( value * 10 ) / 10 ) ) : 50;

	function imageSource( value ) {
		const url = text( value ).trim();
		return /^(https?:\/\/|\/)[^\s]+$/i.test( url ) ? url : '';
	}

	function pointName( point, index ) {
		/* translators: %d: marker number. */
		return text( point?.label ).trim() || sprintf( __( 'Hotspot %d', 'destiny-blocks' ), index + 1 );
	}

	function useMarkerColor( attributes, setAttributes ) {
		const [ custom, theme, defaults, allowDefaults ] = useSettings(
			'color.palette.custom', 'color.palette.theme', 'color.palette.default', 'color.defaultPalette'
		);
		const palette = [ custom, theme, allowDefaults && defaults ].filter( Array.isArray ).flat();
		const stored = text( attributes.markerColor );
		const preset = /^var:preset\|color\|([a-z0-9_-]+)$/i.exec( stored );
		return {
			label: __( 'Marker colour', 'destiny-blocks' ),
			value: preset ? palette.find( swatch => swatch.slug === preset[ 1 ] )?.color : stored || undefined,
			onChange( color ) {
				const slug = palette.find( swatch => swatch.color === color )?.slug;
				setAttributes( { markerColor: slug ? 'var:preset|color|' + slug : color || '' } );
			},
		};
	}

	function markerStyles( attributes, marker ) {
		const style = { '--db-marker-size': attributes.markerSize + 'px' };
		const color = text( marker ).replace( /^#([a-f\d])([a-f\d])([a-f\d])$/i, '#$1$1$2$2$3$3' );
		if ( ! /^#[a-f0-9]{6}$/i.test( color ) ) {
			return style;
		}
		const light = [ .2126, .7152, .0722 ].reduce( ( sum, weight, index ) => {
			const c = parseInt( color.slice( 1 + index * 2, 3 + index * 2 ), 16 ) / 255;
			return sum + weight * ( c <= .04045 ? c / 12.92 : ( ( c + .055 ) / 1.055 ) ** 2.4 );
		}, 0 );
		style[ '--db-marker-color' ] = color;
		style[ '--db-marker-text' ] = light > .1791287847 ? '#000' : '#fff';
		return style;
	}

	function Settings( { attributes, setAttributes } ) {
		return el( InspectorControls, null,
			el( PanelBody, { title: __( 'Hotspot settings', 'destiny-blocks' ) },
				el( TextareaControl, {
					__nextHasNoMarginBottom: true,
					label: __( 'Image alternative text', 'destiny-blocks' ),
					help: __( 'Describe important image details that the markers do not cover.', 'destiny-blocks' ),
					value: text( attributes.alt ),
					onChange: alt => setAttributes( { alt } ),
				} ),
				el( SelectControl, {
					...sizes, label: __( 'Display', 'destiny-blocks' ),
					options: [
						{ label: __( 'Accordion', 'destiny-blocks' ), value: 'accordion' },
						{ label: __( 'Tooltips only', 'destiny-blocks' ), value: 'tooltips' },
						{ label: __( 'Accordion and tooltips', 'destiny-blocks' ), value: 'both' },
					],
					value: attributes.displayMode,
					onChange: displayMode => setAttributes( { displayMode } ),
					help: attributes.displayMode === 'accordion'
						? __( 'Select a marker to open its description in the list.', 'destiny-blocks' )
						: __( 'Hover, focus or tap a marker to show the tooltip. Press Escape to close it.', 'destiny-blocks' ),
				} ),
				attributes.displayMode !== 'tooltips' && el( SelectControl, {
					...sizes, label: __( 'Accordion position', 'destiny-blocks' ),
					options: [
						{ label: __( 'Beside the image on wide screens', 'destiny-blocks' ), value: 'auto' },
						{ label: __( 'Below the image', 'destiny-blocks' ), value: 'below' },
					],
					value: attributes.placement,
					onChange: placement => setAttributes( { placement } ),
				} ),
				el( RangeControl, {
					...sizes, label: __( 'Marker size (px)', 'destiny-blocks' ), min: 32, max: 64,
					value: attributes.markerSize,
					onChange: markerSize => setAttributes( { markerSize } ),
				} )
			)
		);
	}

	function Edit( { attributes, setAttributes, isSelected } ) {
		const src = imageSource( attributes.imageUrl );
		const points = pointsOf( attributes );
		const tips = [ 'tooltips', 'both' ].includes( attributes.displayMode );
		const [ selected, select ] = useState( 0 );
		const [ placing, setPlacing ] = useState( false );
		const index = Math.min( selected, points.length - 1 );
		const point = points[ index ];
		const panel = useRef( null );
		const addButton = useRef( null );
		const nextFocus = useRef( false );
		const marker = useMarkerColor( attributes, setAttributes );
		const blockProps = useBlockProps( {
			className: 'db-hotspots db-hotspots-edit' + ( attributes.placement === 'below' ? ' db-hotspots--below' : '' ),
			style: markerStyles( attributes, marker.value ),
		} );

		useLayoutEffect( () => {
			if ( nextFocus.current ) {
				nextFocus.current = false;
				( panel.current?.querySelector( 'input' ) || addButton.current )?.focus();
			}
		}, [ points ] );

		function change( target, update ) {
			const updated = points.slice();
			updated[ target ] = { ...updated[ target ], ...update };
			setAttributes( { points: updated } );
		}

		function choose( target ) {
			select( target );
			setPlacing( false );
		}

		function add( x, y ) {
			choose( points.length );
			nextFocus.current = true;
			setAttributes( { points: [ ...points, { x, y, label: '', description: '' } ] } );
			a11y.speak( __( 'Hotspot added. Enter a label to show it on the page.', 'destiny-blocks' ) );
		}

		function remove() {
			nextFocus.current = true;
			choose( Math.max( 0, Math.min( index, points.length - 2 ) ) );
			setAttributes( { points: points.filter( ( _, i ) => i !== index ) } );
			/* translators: %s: marker label. */
			a11y.speak( sprintf( __( '%s removed.', 'destiny-blocks' ), pointName( point, index ) ) );
		}

		function place( event ) {
			const rect = event.currentTarget.getBoundingClientRect();
			const x = event.detail ? coordinate( ( event.clientX - rect.left ) / rect.width * 100 ) : 50;
			const y = event.detail ? coordinate( ( event.clientY - rect.top ) / rect.height * 100 ) : 50;
			if ( placing && point ) {
				change( index, { x, y } );
				setPlacing( false );
				a11y.speak( __( 'Hotspot moved.', 'destiny-blocks' ) );
			} else {
				add( x, y );
			}
		}

		function pin( item, i ) {
			function nudge( event ) {
				if ( event.altKey || event.ctrlKey || event.metaKey ) {
					return;
				}
				const offset = { ArrowLeft: [ -1, 0 ], ArrowRight: [ 1, 0 ], ArrowUp: [ 0, -1 ], ArrowDown: [ 0, 1 ] }[ event.key ];
				if ( ! offset ) {
					return;
				}
				event.stopPropagation();
				event.preventDefault();
				const step = event.shiftKey ? 5 : 1;
				const x = coordinate( coordinate( item?.x ) + offset[ 0 ] * step );
				const y = coordinate( coordinate( item?.y ) + offset[ 1 ] * step );
				choose( i );
				change( i, { x, y } );
				/* translators: 1: horizontal percentage, 2: vertical percentage. */
				a11y.speak( sprintf( __( '%1$s%% from the left, %2$s%% from the top.', 'destiny-blocks' ), x, y ) );
			}

			return el( 'div', {
				key: i, className: 'db-hotspots__position',
				style: { '--db-x': coordinate( item?.x ) + 'cqi', '--db-y': coordinate( item?.y ) + '%' },
			}, el( 'button', {
				type: 'button', className: 'db-hotspots__pin',
				'aria-pressed': isSelected && index === i, 'aria-label': ( i + 1 ) + '. ' + pointName( item, i ),
				onClick: () => choose( i ), onKeyDown: nudge,
			}, i + 1 ),
			tips && isSelected && ! placing && index === i && el( 'div', {
				className: 'db-hotspots__tip' + ( coordinate( item?.y ) > 50 ? ' db-hotspots__tip--above' : '' ),
				'aria-hidden': true,
			},
			el( 'strong', null, pointName( item, i ) ),
			text( item?.description ) && el( 'p', null, item.description )
			) );
		}

		function position( key, label ) {
			return el( RangeControl, {
				...sizes, label, min: 0, max: 100, step: .1, value: coordinate( point?.[ key ] ),
				onChange: value => change( index, { [ key ]: coordinate( value ) } ),
			} );
		}

		const mediaPicker = el( MediaUploadCheck, null,
			el( MediaUpload, {
				allowedTypes: [ 'image' ],
				value: attributes.imageId || undefined,
				onSelect: media => {
					if ( imageSource( media?.url ) ) {
						setAttributes( { imageId: media.id || 0, imageUrl: media.url, alt: text( media.alt ) } );
					}
				},
				render: ( { open } ) => el( Button, { variant: src ? 'secondary' : 'primary', onClick: open },
					src ? __( 'Replace image', 'destiny-blocks' ) : __( 'Choose image', 'destiny-blocks' )
				),
			} )
		);

		return el( Fragment, null,
			el( Settings, { attributes, setAttributes } ),
			el( InspectorControls, { group: 'styles' },
				el( PanelColorSettings, {
					title: __( 'Hotspot colours', 'destiny-blocks' ), enableAlpha: false, colorSettings: [ marker ],
				} )
			),
			el( 'div', blockProps,
				el( 'div', { className: 'db-hotspots__layout' },
					src && el( 'div', { className: 'db-hotspots__image' },
						el( 'img', { src, alt: text( attributes.alt ) } ),
						el( 'button', {
							type: 'button', className: 'db-hotspots-edit__canvas', onClick: place,
							'aria-label': placing
								? __( 'Move selected hotspot to the centre', 'destiny-blocks' )
								: __( 'Add a hotspot at the centre', 'destiny-blocks' ),
						} ),
						points.map( pin )
					),
					( ! src || attributes.displayMode !== 'tooltips' ) && points.length > 0 && el( 'ol', { className: 'db-hotspots__key' },
						points.map( ( item, i ) => el( 'li', { key: i },
							el( 'button', {
								type: 'button', className: 'db-hotspots__label',
								'aria-pressed': isSelected && index === i, onClick: () => choose( i ),
							},
								el( 'span', { className: 'db-hotspots__number' }, i + 1 ),
								el( 'strong', null, pointName( item, i ) )
							),
							isSelected && index === i && text( item?.description ) && el( 'p', null, item.description )
						) )
					)
				),
				( isSelected || ! src || ! points.length ) && el( 'div', { className: 'db-hotspots-edit__panel' },
					el( 'div', { className: 'db-hotspots-edit__actions' },
						mediaPicker,
						el( Button, { variant: 'primary', ref: addButton, onClick: () => add( 50, 50 ), icon: 'plus' }, __( 'Add hotspot', 'destiny-blocks' ) ),
						src && point && el( Button, { variant: 'secondary', isPressed: placing, onClick: () => setPlacing( ! placing ) },
							placing ? __( 'Cancel move', 'destiny-blocks' ) : __( 'Move on image', 'destiny-blocks' )
						)
					),
					el( 'p', null, placing
						? __( 'Select a new position on the image or use the position controls below.', 'destiny-blocks' )
						: __( 'Select an empty spot to add a marker. Choose a marker to edit it or use its arrow keys to move it.', 'destiny-blocks' )
					),
					points.length > 0 && el( SelectControl, {
						...sizes, label: __( 'Selected hotspot', 'destiny-blocks' ), value: String( index ),
						options: points.map( ( item, i ) => ( { value: String( i ), label: ( i + 1 ) + '. ' + pointName( item, i ) } ) ),
						onChange: value => choose( Number( value ) ),
					} ),
					index >= 0 && el( 'div', { ref: panel, className: 'db-hotspots-edit__fields' },
						el( TextControl, {
							...sizes, label: __( 'Label (required)', 'destiny-blocks' ), 'aria-required': true, value: text( point?.label ),
							onChange: label => change( index, { label } ),
						} ),
						el( TextareaControl, {
							__nextHasNoMarginBottom: true, label: __( 'Description', 'destiny-blocks' ), value: text( point?.description ),
							help: tips
								? __( 'Leave blank to display only the label in the tooltip.', 'destiny-blocks' )
								: __( 'Add a description to make this marker interactive.', 'destiny-blocks' ),
							onChange: description => change( index, { description } ),
						} ),
						position( 'x', __( 'From left (%)', 'destiny-blocks' ) ),
						position( 'y', __( 'From top (%)', 'destiny-blocks' ) ),
						el( Button, { variant: 'tertiary', isDestructive: true, onClick: remove }, __( 'Remove hotspot', 'destiny-blocks' ) )
					)
				)
			)
		);
	}

	function Save( { attributes } ) {
		const props = useBlockProps.save();
		const src = imageSource( attributes.imageUrl );
		const points = pointsOf( attributes ).filter( item => text( item?.label ).trim() );
		return src || points.length ? el( 'div', props,
			src && el( 'img', { src, alt: text( attributes.alt ) } ),
			points.length > 0 && el( 'ol', null, points.map( ( item, index ) =>
				el( 'li', { key: index },
					el( 'strong', null, item.label ),
					text( item.description ) && el( 'p', null, item.description )
				)
			) )
		) : null;
	}

	blocks.registerBlockType( 'destiny-blocks/image-hotspots', { edit: Edit, save: Save } );
} )( wp );
