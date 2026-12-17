/* global wp */
( function ( wp ) {
	'use strict';

	const { blocks, blockEditor, components, element, i18n, richText, a11y } = wp;

	const { createElement: el, Fragment, useLayoutEffect, useRef, useState } = element;
	const { InspectorControls, MediaUpload, MediaUploadCheck, RichText, useBlockProps } = blockEditor;
	const { Button, PanelBody, Placeholder, RangeControl, SelectControl, TextControl, TextareaControl, ToggleControl } = components;
	const { __, sprintf } = i18n;
	const controlSize = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };
	const text = value => typeof value === 'string' ? value : '';
	const itemsOf = attributes => Array.isArray( attributes.items ) ? attributes.items : [];
	const revealHint = __( 'Hover over a row or tab to it to reveal its image. Descriptions and links are optional. Images stay visible on touchscreens and in narrow layouts.', 'destiny-blocks' );

	function safeUrl( value ) {
		const url = text( value ).trim();
		if ( ! url ) {
			return '';
		}
		try {
			const parsed = new URL( url, 'https://example.invalid/' );
			return [ 'http:', 'https:' ].includes( parsed.protocol ) ? url : '';
		} catch {
			return '';
		}
	}

	function Settings( { attributes, setAttributes } ) {
		function range( key, label, min, max ) {
			return el( RangeControl, {
				...controlSize,
				label, min, max,
				value: attributes[ key ],
				onChange: value => setAttributes( { [ key ]: value } ),
			} );
		}

		return el( InspectorControls, null,
			el( PanelBody, { title: __( 'Image reveal', 'destiny-blocks' ) },
				el( 'p', null, revealHint ),
				range( 'imageSize', __( 'Image size (px)', 'destiny-blocks' ), 120, 340 ),
				range( 'tilt', __( 'Tilt (degrees)', 'destiny-blocks' ), -15, 15 ),
				range( 'duration', __( 'Transition time (ms)', 'destiny-blocks' ), 0, 600 ),
				el( SelectControl, {
					...controlSize,
					label: __( 'Mobile layout', 'destiny-blocks' ),
					value: attributes.mobileLayout,
					options: [
						{ label: __( 'Thumbnail beside text', 'destiny-blocks' ), value: 'thumbnail' },
						{ label: __( 'Stacked', 'destiny-blocks' ), value: 'stacked' },
					],
					onChange: mobileLayout => setAttributes( { mobileLayout } ),
				} ),
				el( ToggleControl, {
					__nextHasNoMarginBottom: true,
					label: __( 'Show dividers', 'destiny-blocks' ),
					checked: attributes.showDividers,
					onChange: showDividers => setAttributes( { showDividers } ),
				} )
			)
		);
	}

	function ItemImage( { item, label, update } ) {
		const src = safeUrl( item.imageUrl );
		const preview = src && el( 'img', { src, alt: '', loading: 'lazy' } );
		/* translators: %s: name of a list item. */
		const action = src ? __( 'Replace image for %s', 'destiny-blocks' ) : __( 'Add image for %s', 'destiny-blocks' );

		return el( MediaUploadCheck, { fallback: preview },
			el( MediaUpload, {
				allowedTypes: [ 'image' ],
				value: item.imageId || undefined,
				onSelect: media => {
					if ( media && safeUrl( media.url ) ) {
						update( { imageId: media.id, imageUrl: media.url, alt: text( media.alt ) } );
					}
				},
				render: ( { open } ) => el( Button, {
					className: 'destiny-reveal-edit__image',
					label: sprintf( action, label ),
					onClick: open,
				}, preview, el( 'span', null, src ? __( 'Replace', 'destiny-blocks' ) : __( 'Add image', 'destiny-blocks' ) ) ),
			} )
		);
	}

	// RichText manages caret placement. The public block attributes contain plain text.
	function inlineText( value, label, placeholder, onChange, required = false ) {
		return el( RichText, {
			tagName: 'div',
			className: required ? 'destiny-reveal-edit__name' : 'destiny-reveal-edit__meta',
			'aria-label': label,
			'aria-required': required,
			value: richText.toHTMLString( { value: richText.create( { text: text( value ) } ) } ),
			onChange: html => onChange( richText.getTextContent( richText.create( { html } ) ) ),
			placeholder,
			allowedFormats: [],
			disableLineBreaks: true,
		} );
	}

	function Options( { id, item, update, remove, clearImage } ) {
		return el( 'div', { className: 'destiny-reveal-edit__options', id },
			el( TextareaControl, {
				__nextHasNoMarginBottom: true,
				label: __( 'Description', 'destiny-blocks' ),
				help: __( 'Add a description to let visitors expand this item.', 'destiny-blocks' ),
				value: text( item.description ),
				rows: 3,
				onChange: description => update( { description } ),
			} ),
			el( TextControl, {
				...controlSize,
				label: __( 'Link URL (optional)', 'destiny-blocks' ),
				help: item.url && ! safeUrl( item.url )
					? __( 'Use an HTTP, HTTPS or relative link.', 'destiny-blocks' )
					: undefined,
				value: text( item.url ),
				onChange: url => update( { url } ),
			} ),
			text( item.description ).trim() && safeUrl( item.url ) && el( TextControl, {
				...controlSize,
				label: __( 'Button label (optional)', 'destiny-blocks' ),
				help: __( 'Show a direct link beside the closed row. Leave blank to keep the link inside the description.', 'destiny-blocks' ),
				value: text( item.buttonLabel ),
				onChange: buttonLabel => update( { buttonLabel } ),
			} ),
			item.imageUrl && el( TextControl, {
				...controlSize,
				label: __( 'Alternative text', 'destiny-blocks' ),
				help: __( 'Describe the image, or leave blank for a decorative image.', 'destiny-blocks' ),
				value: text( item.alt ),
				onChange: alt => update( { alt } ),
			} ),
			el( 'div', { className: 'destiny-reveal-edit__buttons' },
				item.imageUrl && el( Button, { variant: 'secondary', onClick: clearImage }, __( 'Remove image', 'destiny-blocks' ) ),
				el( Button, { variant: 'tertiary', isDestructive: true, onClick: remove }, __( 'Remove item', 'destiny-blocks' ) )
			)
		);
	}

	function Edit( { attributes, setAttributes, clientId } ) {
		const items = itemsOf( attributes );
		const [ opened, setOpened ] = useState( null );
		const list = useRef( null );
		const addButton = useRef( null );
		const nextFocus = useRef( null );
		const blockProps = useBlockProps( { className: 'destiny-reveal-edit' } );

		// Restore keyboard focus only on structural changes, never during typing.
		useLayoutEffect( () => {
			if ( nextFocus.current ) {
				const { index, selector } = nextFocus.current;
				const target = list.current?.children[ index ]?.querySelector( selector );
				nextFocus.current = null;
				( target || addButton.current )?.focus();
			}
		}, [ items ] );

		function add() {
			setOpened( null );
			nextFocus.current = { index: items.length, selector: '.destiny-reveal-edit__name' };
			setAttributes( { items: [ ...items, {
				name: '', meta: '', url: '', imageId: 0, imageUrl: '', alt: '', description: '',
			} ] } );
			a11y.speak( __( 'Item added.', 'destiny-blocks' ) );
		}

		function row( entry, index ) {
			const item = entry || {};
			const expanded = opened === index;
			const id = 'destiny-options-' + clientId + '-' + index;
			/* translators: %d: position in the list. */
			const label = text( item.name ).trim() || sprintf( __( 'Item %d', 'destiny-blocks' ), index + 1 );

			function update( patch ) {
				const updated = items.slice();
				updated[ index ] = { ...item, ...patch };
				setAttributes( { items: updated } );
			}

			function move( direction ) {
				const target = index + direction;
				const atEdge = target < 0 || target >= items.length;
				/* translators: %s: name of a list item. */
				const action = direction < 0 ? __( 'Move %s up', 'destiny-blocks' ) : __( 'Move %s down', 'destiny-blocks' );
				const buttonClass = direction < 0 ? 'destiny-reveal-edit__up' : 'destiny-reveal-edit__down';
				return el( Button, {
					label: sprintf( action, label ),
					className: buttonClass,
					icon: direction < 0 ? 'arrow-up-alt2' : 'arrow-down-alt2',
					// Keep focus on the same action after moving to the first or last row.
					'aria-disabled': atEdge,
					onClick: () => {
						if ( atEdge ) {
							return;
						}
						const reordered = items.slice();
						reordered.splice( target, 0, reordered.splice( index, 1 )[ 0 ] );
						nextFocus.current = { index: target, selector: '.' + buttonClass };
						setOpened( expanded ? target : null );
						setAttributes( { items: reordered } );
						/* translators: 1: item name, 2: new position, 3: total number of items. */
						a11y.speak( sprintf( __( '%1$s moved to position %2$d of %3$d.', 'destiny-blocks' ), label, target + 1, items.length ) );
					},
				} );
			}

			return el( 'li', { key: index, className: 'destiny-reveal-edit__row' },
				el( ItemImage, { item, label, update } ),
				el( 'div', { className: 'destiny-reveal-edit__copy' },
					/* translators: %d: position in the list. */
					inlineText( item.name, sprintf( __( 'Name for item %d', 'destiny-blocks' ), index + 1 ), __( 'Name (required)', 'destiny-blocks' ), name => update( { name } ), true ),
					/* translators: %d: position in the list. */
					inlineText( item.meta, sprintf( __( 'Details for item %d', 'destiny-blocks' ), index + 1 ), __( 'Time, genre or subtitle', 'destiny-blocks' ), meta => update( { meta } ) )
				),
				text( item.description ).trim() && safeUrl( item.url ) && text( item.buttonLabel ).trim() &&
					el( 'span', { className: 'wp-element-button db-action', 'aria-hidden': true }, item.buttonLabel ),
				el( 'div', { className: 'destiny-reveal-edit__buttons' },
					move( -1 ), move( 1 ),
					el( Button, {
						variant: 'tertiary',
						className: 'destiny-reveal-edit__toggle',
						/* translators: %s: name of a list item. */
						label: sprintf( __( 'Options for %s', 'destiny-blocks' ), label ),
						'aria-expanded': expanded,
						'aria-controls': expanded ? id : undefined,
						onClick: () => setOpened( expanded ? null : index ),
					}, __( 'Options', 'destiny-blocks' ) )
				),
				expanded && el( Options, {
					id, item, update,
					clearImage: () => {
						nextFocus.current = { index, selector: '.destiny-reveal-edit__toggle' };
						update( { imageId: 0, imageUrl: '', alt: '' } );
					},
					remove: () => {
						setOpened( null );
						nextFocus.current = { index: Math.min( index, items.length - 2 ), selector: '.destiny-reveal-edit__name' };
						setAttributes( { items: items.filter( ( _, i ) => i !== index ) } );
						/* translators: %s: name of the removed item. */
						a11y.speak( sprintf( __( '%s removed.', 'destiny-blocks' ), label ) );
					},
				} )
			);
		}

		const addAction = el( Button, { variant: items.length ? 'secondary' : 'primary', icon: 'plus', ref: addButton, onClick: add }, __( 'Add item', 'destiny-blocks' ) );
		return el( Fragment, null,
			el( Settings, { attributes, setAttributes } ),
			el( 'div', blockProps,
				items.length ? el( Fragment, null,
					el( 'ul', { ref: list, className: 'destiny-reveal-edit__list', 'data-dividers': attributes.showDividers }, items.map( row ) ),
					addAction
				) : el( Placeholder, {
					label: __( 'Image Reveal List', 'destiny-blocks' ),
					instructions: __( 'Add a name and photo to start your list.', 'destiny-blocks' ) + ' ' + revealHint,
				}, addAction )
			)
		);
	}

	// Preserve content on sites where the interactive renderer isn't active.
	function Save( { attributes } ) {
		const props = useBlockProps.save();
		const populated = itemsOf( attributes ).filter( item => text( item?.name ).trim() );
		return populated.length ? el( 'ul', props, populated.map( ( item, index ) => {
			const href = safeUrl( item.url );
			return el( 'li', { key: index },
				el( 'strong', null, href ? el( 'a', { href }, item.name ) : item.name ),
				text( item.meta ) && el( 'span', null, ' — ', item.meta ),
				text( item.description ) && el( 'p', null, item.description )
			);
		} ) ) : null;
	}

	blocks.registerBlockType( 'destiny-blocks/image-reveal', { edit: Edit, save: Save } );
} )( wp );
