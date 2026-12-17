/* global wp */
( function ( wp ) {
	'use strict';

	const { a11y, blocks, blockEditor, components, element, i18n } = wp;
	const { BlockControls, InspectorControls, useBlockProps } = blockEditor;
	const { Button, Disabled, PanelBody, Placeholder, TextControl, ToggleControl, ToolbarButton, ToolbarGroup } = components;
	const { createElement: el, Fragment, useLayoutEffect, useRef, useState } = element;
	const { __, sprintf } = i18n;
	const controlSize = { __next40pxDefaultSize: true, __nextHasNoMarginBottom: true };
	const text = value => typeof value === 'string' ? value : '';
	const entriesOf = attributes => Array.isArray( attributes.entries ) ? attributes.entries : [];

	// Match the renderer's web links, site paths and in-page anchors.
	function eventUrl( value ) {
		const url = text( value ).trim();
		return ! url.includes( '\\' ) && /^(?:https?:\/\/[^/\s]+|\/(?!\/)|#\S+)\S*$/i.test( url ) ? url : '';
	}

	function Settings( { attributes, setAttributes } ) {
		return el( InspectorControls, null,
			el( PanelBody, { title: __( 'List filters', 'destiny-blocks' ) },
				el( ToggleControl, {
					__nextHasNoMarginBottom: true,
					label: __( 'Show filters', 'destiny-blocks' ),
					checked: attributes.showFilters,
					onChange: showFilters => setAttributes( { showFilters } ),
				} ),
				attributes.showFilters && el( TextControl, {
					...controlSize,
					label: __( 'Filter label', 'destiny-blocks' ),
					value: text( attributes.filterLabel ),
					placeholder: __( 'Filter list', 'destiny-blocks' ),
					onChange: filterLabel => setAttributes( { filterLabel } ),
				} ),
				attributes.showFilters && el( TextControl, {
					...controlSize,
					label: __( 'All items button label', 'destiny-blocks' ),
					value: text( attributes.allLabel ),
					placeholder: __( 'All', 'destiny-blocks' ),
					onChange: allLabel => setAttributes( { allLabel } ),
				} )
			)
		);
	}

	// Mirror the public list in the editor so theme and block styles are visible.
	function Preview( { attributes, entries } ) {
		const days = new Map();
		entries.forEach( entry => {
			const day = text( entry.group ).trim() || __( 'Items', 'destiny-blocks' );
			if ( ! days.has( day ) ) {
				days.set( day, [] );
			}
			days.get( day ).push( entry );
		} );
		const labels = [ text( attributes.allLabel ).trim() || __( 'All', 'destiny-blocks' ), ...days.keys() ];

		function event( entry, index ) {
			const name = text( entry.name ).trim();
			const href = eventUrl( entry.url );
			return el( 'li', { key: index },
				el( 'strong', { className: 'db-event' }, href ? el( 'a', { href }, name ) : name ),
				el( 'span', { className: 'db-when' }, text( entry.time ).trim() ),
				el( 'span', null, text( entry.place ).trim() )
			);
		}

		return el( Disabled, null,
			attributes.showFilters && days.size > 1 && el( 'div', { className: 'db-filters' },
				labels.map( ( label, index ) => el( 'button', {
					key: index, type: 'button', className: 'wp-element-button', 'aria-pressed': index === 0,
				}, label ) )
			),
			el( 'div', { className: 'db-days' }, Array.from( days, ( [ day, events ] ) =>
				el( 'div', { key: day, className: 'db-day' },
					el( 'p', { className: 'db-day-title' }, el( 'strong', null, day ) ),
					el( 'ul', { role: 'list', 'aria-label': day }, events.map( event ) )
				)
			) )
		);
	}

	function Edit( { attributes, setAttributes, clientId, isSelected } ) {
		const entries = entriesOf( attributes );
		const populated = entries.filter( entry => text( entry?.name ).trim() );
		const [ editing, setEditing ] = useState( ! populated.length );
		const preview = populated.length > 0 && ( ! isSelected || ! editing );
		const groups = [ ...new Set( entries.map( entry => text( entry?.group ).trim() ).filter( Boolean ) ) ];
		const groupId = 'destiny-programme-groups-' + clientId;
		const blockProps = useBlockProps( { className: preview ? 'db-schedule' : 'destiny-programme-edit' } );
		const list = useRef( null );
		const addButton = useRef( null );
		const nextFocus = useRef( null );

		// Track keyboard position across changes to the order or number of items.
		useLayoutEffect( () => {
			if ( nextFocus.current ) {
				const { index, selector } = nextFocus.current;
				const target = list.current?.children[ index ]?.querySelector( selector );
				nextFocus.current = null;
				( target || addButton.current )?.focus();
			}
		}, [ entries ] );

		function add() {
			const group = text( entries[ entries.length - 1 ]?.group );
			nextFocus.current = { index: entries.length, selector: 'input' };
			setAttributes( { entries: [ ...entries, { group, name: '', time: '', place: '' } ] } );
			a11y.speak( __( 'Item added.', 'destiny-blocks' ) );
		}

		function row( entry, index ) {
			/* translators: %d: item number in the list. */
			const label = sprintf( __( 'Item %d', 'destiny-blocks' ), index + 1 );
			const eventName = text( entry?.name ).trim() || label;

			function field( key, caption, extra = {} ) {
				return el( TextControl, {
					...controlSize,
					...extra,
					label: caption,
					value: text( entry?.[ key ] ),
					onChange: value => {
						const updated = entries.slice();
						updated[ index ] = { ...entry, [ key ]: value };
						setAttributes( { entries: updated } );
					},
				} );
			}

			function move( direction ) {
				const target = index + direction;
				const up = direction < 0;
				const atEdge = target < 0 || target >= entries.length;
				const buttonClass = up ? 'destiny-programme-edit__up' : 'destiny-programme-edit__down';
				return el( Button, {
					className: buttonClass,
					label: up
						/* translators: %s: item name or number. */
						? sprintf( __( 'Move %s up', 'destiny-blocks' ), eventName )
						/* translators: %s: item name or number. */
						: sprintf( __( 'Move %s down', 'destiny-blocks' ), eventName ),
					icon: up ? 'arrow-up-alt2' : 'arrow-down-alt2',
					'aria-disabled': atEdge,
					onClick: () => {
						if ( atEdge ) {
							return;
						}
						const updated = entries.slice();
						updated.splice( target, 0, updated.splice( index, 1 )[ 0 ] );
						nextFocus.current = { index: target, selector: '.' + buttonClass };
						setAttributes( { entries: updated } );
						/* translators: 1: item name, 2: new position, 3: total number of items. */
						a11y.speak( sprintf( __( '%1$s moved to position %2$d of %3$d.', 'destiny-blocks' ), eventName, target + 1, entries.length ) );
					},
				} );
			}

			function remove() {
				nextFocus.current = { index: Math.min( index, entries.length - 2 ), selector: 'input' };
				setAttributes( { entries: entries.filter( ( _, i ) => i !== index ) } );
				/* translators: %s: item name or number. */
				a11y.speak( sprintf( __( '%s removed.', 'destiny-blocks' ), eventName ) );
			}

			return el( 'li', { key: index, className: 'destiny-programme-edit__row' },
				el( 'fieldset', null,
					el( 'legend', null, label ),
					el( 'div', { className: 'destiny-programme-edit__fields' },
						field( 'group', __( 'Group', 'destiny-blocks' ), {
							list: groups.length ? groupId : undefined,
							placeholder: __( 'Design or Friday', 'destiny-blocks' ),
						} ),
						field( 'name', __( 'Item name (required)', 'destiny-blocks' ), { 'aria-required': true } ),
						field( 'time', __( 'Date, time or other detail (optional)', 'destiny-blocks' ), { placeholder: __( '2027 or 21:00', 'destiny-blocks' ) } ),
						field( 'place', __( 'Location or other detail (optional)', 'destiny-blocks' ) ),
						el( 'div', { style: { gridColumn: '1 / -1' } },
							field( 'url', __( 'Item link (optional)', 'destiny-blocks' ), {
								inputMode: 'url',
								spellCheck: false,
								placeholder: __( 'https://example.com/project/ or #details', 'destiny-blocks' ),
								help: text( entry?.url ).trim() && ! eventUrl( entry.url )
									? __( 'Use an http or https address, a path starting with / or an anchor starting with #.', 'destiny-blocks' )
									: undefined,
							} )
						)
					),
					el( 'div', { className: 'destiny-programme-edit__actions' },
						move( -1 ), move( 1 ),
						el( Button, {
							variant: 'tertiary',
							isDestructive: true,
							/* translators: %s: item name or number. */
							label: sprintf( __( 'Remove %s', 'destiny-blocks' ), eventName ),
							onClick: remove,
						}, __( 'Remove', 'destiny-blocks' ) )
					)
				)
			);
		}

		const addAction = el( Button, {
			ref: addButton,
			icon: 'plus',
			variant: entries.length ? 'secondary' : 'primary',
			onClick: add,
		}, __( 'Add item', 'destiny-blocks' ) );

		return el( Fragment, null,
			el( Settings, { attributes, setAttributes } ),
			populated.length > 0 && el( BlockControls, null,
				el( ToolbarGroup, null,
					el( ToolbarButton, {
						icon: preview ? 'edit' : 'visibility',
						label: preview ? __( 'Edit items', 'destiny-blocks' ) : __( 'Preview list', 'destiny-blocks' ),
						onClick: () => setEditing( preview ),
					} )
				)
			),
			el( 'div', blockProps,
				preview ? el( Preview, { attributes, entries: populated } ) :
				entries.length ? el( 'div', { className: 'destiny-programme-edit__canvas' },
					attributes.showFilters && el( 'div', null, __( 'Give items the same group name to put them under one filter. You can group by category, year or day.', 'destiny-blocks' ) ),
					groups.length > 0 && el( 'datalist', { id: groupId }, groups.map( group => el( 'option', { key: group, value: group } ) ) ),
					el( 'ol', { className: 'destiny-programme-edit__list', ref: list }, entries.map( row ) ),
					addAction
				) : el( Placeholder, {
					label: __( 'Filterable List', 'destiny-blocks' ),
					instructions: __( 'Add an item to start your list.', 'destiny-blocks' ),
				}, addAction )
			)
		);
	}

	// Keep the full list readable when the plugin is inactive.
	function Save( { attributes } ) {
		const props = useBlockProps.save();
		const populated = entriesOf( attributes ).filter( entry => text( entry?.name ).trim() );
		return populated.length ? el( 'ol', props, populated.map( ( entry, index ) => {
			const prefix = [ text( entry.group ).trim(), text( entry.time ).trim() ].filter( Boolean ).join( ' · ' );
			const venue = text( entry.place ).trim();
			const href = eventUrl( entry.url );
			return el( 'li', { key: index },
				prefix && el( 'span', null, prefix, ' — ' ),
				el( 'strong', null, href ? el( 'a', { href }, entry.name ) : entry.name ),
				venue && el( 'span', null, ' — ', venue )
			);
		} ) ) : null;
	}

	blocks.registerBlockType( 'destiny-blocks/programme', { edit: Edit, save: Save } );
} )( wp );
