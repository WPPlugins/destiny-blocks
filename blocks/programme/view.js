( function () {
	document.querySelectorAll( '.db-schedule' ).forEach( ( block ) => {
		const bar = block.querySelector( '.db-filters' );
		if ( ! bar ) {
			return;
		}
		const buttons = bar.querySelectorAll( 'button' );
		const groups = block.querySelectorAll( '.db-day' );
		buttons.forEach( ( button, choice ) => {
			button.addEventListener( 'click', () => {
				buttons.forEach( ( item ) => item.setAttribute( 'aria-pressed', String( button === item ) ) );
				groups.forEach( ( group, i ) => {
					group.hidden = choice !== 0 && choice !== i + 1;
				} );
				block.classList.toggle( 'db-one', choice > 0 );
			} );
		} );
		bar.hidden = false;
	} );
}() );
