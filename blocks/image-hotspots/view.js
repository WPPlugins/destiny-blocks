( function () {
	'use strict';

	document.querySelectorAll( '.db-hotspots' ).forEach( block => {
		const pins = block.querySelectorAll( 'button.db-hotspots__pin[hidden]' );
		const key = block.querySelector( '.db-hotspots__key' );
		const notice = block.querySelector( '.db-hotspots__notice' );
		const destinations = new Map(
			Array.from( block.querySelectorAll( '.db-hotspots__key details' ), item => [ item.id, item ] )
		);
		let origin;
		let active;
		let pinned = false;

		function hideTip() {
			if ( active ) {
				active.hidden = true;
				active = null;
			}
			pinned = false;
		}

		function positionTip() {
			if ( ! active ) {
				return;
			}
			const marker = active.parentElement.getBoundingClientRect();
			const image = active.closest( '.db-hotspots__image' ).getBoundingClientRect();
			const above = marker.top - Math.max( 0, image.top );
			const below = Math.min( window.innerHeight, image.bottom ) - marker.bottom;
			// Prefer the image area, then the side with room in the viewport.
			const height = active.offsetHeight + 12;
			const fitsAbove = marker.top >= height;
			const fitsBelow = window.innerHeight - marker.bottom >= height;
			const up = fitsAbove !== fitsBelow ? fitsAbove : above > below;
			active.classList.toggle( 'db-hotspots__tip--above', up );
		}

		function showTip( tip ) {
			if ( active !== tip ) {
				hideTip();
				active = tip;
				tip.hidden = false;
			}
			positionTip();
		}

		if ( block.querySelector( '.db-hotspots__tip' ) ) {
			document.addEventListener( 'pointerdown', event => {
				if ( active && ! active.parentElement.contains( event.target ) ) {
					hideTip();
				}
			} );
			document.addEventListener( 'keydown', event => {
				if ( event.key === 'Escape' ) {
					hideTip();
				}
			} );
			window.addEventListener( 'resize', positionTip );
		}

		pins.forEach( pin => {
			const item = destinations.get( pin.getAttribute( 'aria-controls' ) );
			const marker = pin.parentElement;
			const tip = marker.querySelector( '.db-hotspots__tip' );
			if ( tip ) {
				marker.addEventListener( 'pointerenter', event => {
					if ( event.pointerType !== 'touch' ) {
						showTip( tip );
					}
				} );
				marker.addEventListener( 'pointerleave', event => {
					if ( event.pointerType !== 'touch' && active === tip && ! pinned && ! pin.matches( ':focus-visible' ) ) {
						hideTip();
					}
				} );
				pin.addEventListener( 'focus', () => {
					if ( pin.matches( ':focus-visible' ) ) {
						showTip( tip );
					}
				} );
				pin.addEventListener( 'blur', () => {
					if ( active === tip ) {
						hideTip();
					}
				} );
			}

			const summary = item?.querySelector( 'summary' );
			const sync = () => {
				pin.setAttribute( 'aria-expanded', String( item.open ) );
				if ( ! item.open && origin === pin ) {
					notice.textContent = '';
					origin = null;
				}
			};
			pin.addEventListener( 'click', () => {
				// A dismissed tooltip can leave its accordion open. The next tap should show it again.
				const opening = tip ? ! ( active === tip && pinned ) : ! item.open;
				if ( tip ) {
					if ( opening ) {
						showTip( tip );
						pinned = true;
					} else {
						hideTip();
					}
				}
				if ( ! item ) {
					return;
				}
				origin = pin;
				item.open = opening;
				sync();
				if ( ! opening || tip ) {
					return;
				}
				const bounds = item.getBoundingClientRect();
				if ( bounds.top < 0 || bounds.bottom > window.innerHeight ) {
					summary.focus( { preventScroll: true } );
					item.scrollIntoView( { block: 'center', behavior: 'instant' } );
				}
				notice.textContent = item.querySelector( 'p' ).textContent;
			} );
			pin.hidden = false;
			if ( ! item ) {
				return;
			}
			item.addEventListener( 'toggle', sync );
			const escape = event => {
				if ( event.key === 'Escape' && item.open ) {
					event.stopPropagation();
					item.open = false;
					if ( origin === pin ) {
						pin.focus();
					}
					hideTip();
					sync();
				}
			};
			pin.addEventListener( 'keydown', escape );
			summary.addEventListener( 'keydown', escape );
			sync();
		} );

		// Keep the full text key when scripting or the image is unavailable.
		if ( block.dataset.display === 'tooltips' && pins.length && key ) {
			const image = block.querySelector( '.db-hotspots__image img' );
			const syncKey = () => {
				key.hidden = image.naturalWidth > 0;
			};
			image.addEventListener( 'load', syncKey );
			image.addEventListener( 'error', syncKey );
			syncKey();
		}
	} );
}() );
