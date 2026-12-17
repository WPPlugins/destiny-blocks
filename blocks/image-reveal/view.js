/* Allow an image preview to be dismissed without moving the pointer or focus. */
( function () {
	const entries = document.querySelectorAll( '.db-reveal .db-entry' );
	if ( ! entries.length ) {
		return;
	}
	// Plain rows need a tab stop only while their image is hidden until hover or focus.
	const lists = new Set();
	entries.forEach( entry => {
		if ( entry.classList.contains( 'db-entry--preview' ) ) {
			lists.add( entry.closest( '.db-reveal' ) );
		}
	} );
	if ( lists.size ) {
		function syncFocus( block ) {
			const list = block.querySelector( '.db-list' );
			const floating = getComputedStyle( list ).getPropertyValue( '--db-floating-preview' ).trim() === '1';
			list.querySelectorAll( '.db-entry--preview' ).forEach( ( entry ) => {
				if ( floating ) {
					entry.tabIndex = 0;
				} else {
					entry.removeAttribute( 'tabindex' );
					entry.removeAttribute( 'data-dismissed' );
				}
			} );
		}
		const observer = new ResizeObserver( changes => changes.forEach( change => syncFocus( change.target ) ) );
		lists.forEach( block => observer.observe( block ) );
		window.matchMedia( '(hover:hover) and (pointer:fine)' ).addEventListener( 'change', () => lists.forEach( syncFocus ) );
	}

	function restore( event ) {
		const entry = event.currentTarget;
		if ( ! entry.matches( ':hover, :focus-visible' ) ) {
			entry.removeAttribute( 'data-dismissed' );
		}
	}
	entries.forEach( ( entry ) => {
		entry.addEventListener( 'pointerleave', restore );
		entry.addEventListener( 'blur', restore );
	} );
	document.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' ) {
			entries.forEach( ( entry ) => {
				if ( entry.matches( ':hover, :focus-visible' ) ) {
					entry.setAttribute( 'data-dismissed', '' );
				}
			} );
		}
	} );
}() );
