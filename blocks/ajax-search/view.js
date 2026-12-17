/* Progressive enhancement. Search links and submit continue to use normal navigation. */
( function () {
	'use strict';
	const popularCache = new Map();

	function create( tag, name, text ) {
		const node = document.createElement( tag );
		node.className = 'dbs-' + name;
		if ( text !== undefined ) node.textContent = text;
		if ( tag === 'button' ) node.type = 'button';
		return node;
	}

	function icon( path ) {
		const ns = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS( ns, 'svg' );
		const line = document.createElementNS( ns, 'path' );
		svg.setAttribute( 'aria-hidden', 'true' );
		svg.setAttribute( 'viewBox', '0 0 24 24' );
		svg.setAttribute( 'fill', 'none' );
		svg.setAttribute( 'stroke', 'currentColor' );
		svg.setAttribute( 'stroke-width', '2' );
		line.setAttribute( 'd', path );
		svg.append( line );
		return svg;
	}

	function address( href ) {
		if ( ! href || typeof href !== 'string' ) return '';
		try {
			const url = new URL( href, document.baseURI );
			return [ 'http:', 'https:' ].includes( url.protocol ) ? url.href : '';
		} catch {
			return '';
		}
	}

	function getJSON( endpoint, fields, signal ) {
		const url = new URL( endpoint, document.baseURI );
		for ( const [ key, value ] of Object.entries( fields ) ) url.searchParams.set( key, value );
		return fetch( url, { signal, credentials: 'omit', headers: { Accept: 'application/json' } } )
			.then( response => {
				if ( ! response.ok ) throw new Error( 'Search unavailable' );
				return response.json();
			} );
	}

	function popular( options ) {
		const key = options.popularUrl + options.config;
		const prior = popularCache.get( key );
		if ( prior && prior.until > Date.now() ) return prior.promise;
		const promise = getJSON( options.popularUrl, { config: options.config } ).catch( error => {
			popularCache.delete( key );
			throw error;
		} );
		popularCache.set( key, { promise, until: Date.now() + 60000 } );
		return promise;
	}

	// The native select remains the submitted field. Each choice is an ordinary button.
	function category( select, label, onChange, onOpen ) {
		const trigger = create( 'button', 'tax' );
		const title = create( 'span', 'selected' );
		const list = create( 'div', 'options' );
		list.id = select.closest( 'form' ).querySelector( '.dbs-input' ).id + '-filters';
		trigger.append( title, icon( 'M5 9l7 7 7-7' ) );
		trigger.setAttribute( 'aria-controls', list.id );
		list.setAttribute( 'role', 'group' );
		list.setAttribute( 'aria-label', label );
		let choices;
		function close() {
			list.hidden = true;
			trigger.setAttribute( 'aria-expanded', 'false' );
			title.textContent = select.selectedOptions[ 0 ].text;
			trigger.setAttribute( 'aria-label', label + ' — ' + title.textContent );
		}
		function open() {
			onOpen();
			if ( ! choices ) {
				choices = Array.from( select.options, option => {
					const item = create( 'button', 'option', option.dataset.name || option.text );
					if ( option.dataset.count ) item.append( create( 'span', 'tax-count', option.dataset.count ) );
					item.tabIndex = -1;
					item.addEventListener( 'click', () => {
						select.value = option.value;
						close();
						trigger.focus();
						onChange();
					} );
					list.append( item );
					return item;
				} );
			}
			list.hidden = false;
			trigger.setAttribute( 'aria-expanded', 'true' );
			choices.forEach( ( choice, i ) => choice.setAttribute( 'aria-pressed', String( i === select.selectedIndex ) ) );
			choices[ select.selectedIndex ].focus();
		}
		trigger.addEventListener( 'click', () => list.hidden ? open() : close() );
		select.parentElement.addEventListener( 'keydown', event => {
			const key = event.key;
			if ( list.hidden && ! [ 'ArrowDown', 'ArrowUp' ].includes( key ) ) return;
			if ( key === 'Tab' ) {
				close();
				trigger.focus();
				return;
			}
			if ( ! [ 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Escape' ].includes( key ) ) return;
			event.preventDefault();
			event.stopPropagation();
			if ( key === 'Escape' ) {
				close();
				trigger.focus();
			} else if ( list.hidden ) {
				open();
			} else {
				const index = choices.indexOf( document.activeElement );
				const next = key === 'Home' ? 0 : key === 'End' ? choices.length - 1 : index + ( key === 'ArrowDown' ? 1 : -1 );
				choices[ ( next + choices.length ) % choices.length ].focus();
			}
		} );
		select.parentElement.addEventListener( 'focusout', event => {
			if ( event.relatedTarget && ! select.parentElement.contains( event.relatedTarget ) ) close();
		} );
		close();
		select.hidden = true;
		select.after( trigger, list );
		return close;
	}

	function enhance( block ) {
		const options = JSON.parse( block.dataset.dbsConfig );
		const form = block.querySelector( '.dbs-form' );
		const input = form.querySelector( '.dbs-input' );
		const panel = block.querySelector( '.dbs-panel' );
		const status = block.querySelector( '.dbs-status' );
		const clear = form.querySelector( '.dbs-clear' );
		const spinner = form.querySelector( '.dbs-spinner' );
		const select = form.querySelector( 'select' );
		const help = create( 'span', 'sr', options.help );
		const ghost = create( 'span', 'ghost' );
		help.id = input.id + '-help';
		block.append( help );
		panel.id = input.id + '-results';
		panel.setAttribute( 'role', 'region' );
		panel.setAttribute( 'aria-label', options.resultList );
		input.setAttribute( 'aria-controls', panel.id );
		input.setAttribute( 'aria-describedby', help.id );
		input.autocomplete = 'off';
		// In Safari, mouse clicks on buttons can blur the field and close a navigation dialog.
		form.addEventListener( 'mousedown', event => {
			if ( event.button === 0 && event.target.closest( 'button' ) && form.contains( document.activeElement ) ) {
				event.preventDefault();
			}
		} );
		ghost.setAttribute( 'aria-hidden', 'true' );
		ghost.hidden = true;
		input.after( ghost );
		const query = () => input.value.trim();
		let controller, debounce, countTimer, pendingCount, completion = '', revision = 0, composing = false;
		let counted = false;
		const hideCategory = select ? category( select, options.category, () => {
			counted = false;
			input.focus();
			update();
		}, dismiss ) : () => {};

		function countSearch() {
			if ( ! options.popularUrl || ! pendingCount || counted ) return;
			counted = true;
			const data = pendingCount;
			pendingCount = null;
			fetch( options.popularUrl, {
				method: 'POST', credentials: 'omit', keepalive: true,
				headers: { 'Content-Type': 'application/json' }, body: JSON.stringify( data ),
			} ).catch( () => {} );
		}
		function busy( state ) {
			spinner.hidden = ! state;
			clear.hidden = state || ! input.value;
			panel.setAttribute( 'aria-busy', String( state ) );
		}
		function dismiss() {
			revision++;
			clearTimeout( debounce );
			debounce = null;
			clearTimeout( countTimer );
			controller?.abort();
			controller = null;
			pendingCount = null;
			completion = '';
			status.textContent = '';
			panel.hidden = true;
			ghost.hidden = true;
			busy( false );
		}
		function choose( value ) {
			input.value = value;
			input.focus();
			input.setSelectionRange( value.length, value.length );
			counted = false;
			update( true );
		}
		function message( text ) {
			panel.replaceChildren( create( 'div', 'empty', text ) );
			status.textContent = text;
			panel.hidden = false;
		}
		function showTerms( terms ) {
			const box = create( 'div', 'popular' );
			box.append( create( 'strong', 'heading', options.popularHeading ) );
			for ( const name of terms ) {
				const term = create( 'button', 'term', name );
				term.addEventListener( 'click', () => choose( name ) );
				box.append( term );
			}
			if ( ! terms.length ) box.append( create( 'div', 'empty', options.empty ) );
			panel.replaceChildren( box );
			panel.hidden = false;
			status.textContent = terms.length ? options.popularHeading + ' ' + terms.length : options.empty;
		}
		function preview() {
			const value = input.value;
			ghost.hidden = true;
			if ( ! completion || input.selectionStart !== value.length || input.selectionEnd !== value.length || input.scrollLeft ) return;
			const typed = create( 'span', 'typed', value );
			const suffix = create( 'span', 'suffix', completion.slice( value.length ) );
			ghost.replaceChildren( typed, suffix );
			ghost.hidden = false;
			if ( ghost.scrollWidth > ghost.clientWidth ) ghost.hidden = true;
		}
		function suggest( items ) {
			if ( ! options.suggest || input.value !== query() ) return;
			const value = input.value.toLocaleLowerCase();
			const match = items.map( row => options.skuOnly ? row.sku : row.title ).find( title =>
				title && title.length > value.length && title.length <= input.maxLength && title.toLocaleLowerCase().startsWith( value )
			);
			if ( ! match ) return;
			completion = match;
			preview();
			if ( options.bar ) {
				const accept = create( 'button', 'suggestion' );
				accept.append( create( 'span', 'use', options.suggestionLabel ), create( 'strong', 'completion', match ), icon( 'M4 12h16m-7-7 7 7-7 7' ) );
				accept.addEventListener( 'click', () => choose( match ) );
				panel.append( accept );
			}
		}
		function result( row ) {
			const link = create( 'a', 'item' );
			link.href = address( row.url );
			if ( address( row.image ) ) {
				const image = create( 'img', 'image' );
				image.alt = '';
				image.loading = 'lazy';
				image.src = address( row.image );
				link.append( image );
			}
			const body = create( 'span', 'body' );
			body.append( create( 'strong', 'title', row.title ) );
			if ( row.excerpt ) body.append( create( 'span', 'excerpt', row.excerpt ) );
			if ( row.sku ) body.append( create( 'span', 'sku', options.skuPrefix + ' ' + row.sku ) );
			if ( row.price ) {
				const price = create( 'span', 'price' );
				if ( row.regularPrice ) price.append( create( 'span', 'sr', options.was ), create( 'del', 'sale', row.regularPrice ), ' ' );
				price.append( create( 'span', 'sr', options.now ), create( 'span', 'current', row.price ) );
				body.append( price );
			}
			link.append( body );
			return link;
		}
		function showResults( data ) {
			const items = data.items.filter( item => address( item.url ) );
			if ( ! items.length ) return message( options.noResults );
			panel.replaceChildren();
			suggest( items );
			const label = options.countLabel + ' ' + data.total;
			if ( options.count ) panel.append( create( 'div', 'top', label ) );
			const list = create( 'div', 'items' );
			list.append( ...items.map( result ) );
			panel.append( list );
			if ( options.all ) {
				const all = create( 'a', 'all wp-element-button', options.allLabelResults );
				const url = new URL( form.getAttribute( 'action' ), document.baseURI );
				url.search = new URLSearchParams( new FormData( form ) );
				all.href = url.href;
				panel.append( all );
			}
			panel.hidden = false;
			const hint = getComputedStyle( input ).direction === 'rtl' ? options.left : options.right;
			status.textContent = label + ( completion ? '. ' + completion + '. ' + hint : '' );
			if ( options.popularUrl && ! counted ) {
				pendingCount = { q: query(), config: options.config, ids: items.map( item => item.id ) };
				countTimer = setTimeout( countSearch, 1200 );
			}
		}
		function update( immediate = false ) {
			dismiss();
			const current = revision;
			const term = query();
			if ( composing ) return;
			if ( Array.from( term ).length < 2 ) {
				if ( options.popularUrl ) popular( options ).then( data => {
					if ( revision === current ) showTerms( data.terms );
				} ).catch( () => {} );
				return;
			}
			debounce = setTimeout( async () => {
				debounce = null;
				busy( true );
				status.textContent = options.loading;
				const request = new AbortController();
				controller = request;
				const timeout = setTimeout( () => request.abort(), 9000 );
				try {
					const data = await getJSON( options.endpoint, { config: options.config, q: term, term: select?.value || 0 }, controller.signal );
					if ( revision === current && query() === term ) showResults( data );
				} catch {
					if ( revision === current ) message( options.error );
				} finally {
					clearTimeout( timeout );
					if ( revision === current ) {
						controller = null;
						busy( false );
					}
				}
			}, immediate ? 0 : 240 );
		}
		ghost.addEventListener( 'pointerdown', event => event.preventDefault() );
		ghost.addEventListener( 'click', () => { if ( completion ) choose( completion ); } );
		form.addEventListener( 'submit', countSearch );
		panel.addEventListener( 'click', event => { if ( event.target.closest( 'a' ) ) countSearch(); } );
		input.addEventListener( 'focus', () => {
			const threshold = { mobile: 600, tablet: 1024, always: Infinity }[ options.scroll ];
			if ( window.innerWidth <= threshold ) input.scrollIntoView( { block: 'start' } );
			if ( panel.hidden ) update();
		} );
		input.addEventListener( 'compositionstart', () => { composing = true; dismiss(); } );
		input.addEventListener( 'compositionend', () => { composing = false; update(); } );
		input.addEventListener( 'input', () => { counted = false; update(); } );
		input.addEventListener( 'select', preview );
		input.addEventListener( 'click', () => {
			if ( panel.hidden && ! debounce && ! controller && ( query() || options.popularUrl ) ) update();
			else preview();
		} );
		input.addEventListener( 'keyup', preview );
		clear.addEventListener( 'click', () => choose( '' ) );
		block.addEventListener( 'keydown', event => {
			if ( event.isComposing || composing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ) return;
			const key = event.key;
			if ( key === 'Escape' && ( ! panel.hidden || completion || ! spinner.hidden || debounce ) ) {
				event.preventDefault();
				event.stopPropagation();
				input.focus();
				dismiss();
				return;
			}
			if ( event.target === input && completion && key === ( getComputedStyle( input ).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight' ) &&
				input.selectionStart === input.value.length && input.selectionEnd === input.value.length ) {
				event.preventDefault();
				choose( completion );
				return;
			}
			if ( panel.hidden || ( event.target !== input && ! panel.contains( event.target ) ) || ! [ 'ArrowDown', 'ArrowUp' ].includes( key ) ) return;
			const choices = Array.from( panel.querySelectorAll( '.dbs-item, .dbs-term, .dbs-all' ) );
			if ( ! choices.length ) return;
			event.preventDefault();
			event.stopPropagation();
			const index = choices.indexOf( event.target );
			const next = index === -1 ? ( key === 'ArrowDown' ? 0 : choices.length - 1 ) : index + ( key === 'ArrowDown' ? 1 : -1 );
			( choices[ next ] || input ).focus();
		} );
		block.addEventListener( 'focusout', event => {
			if ( event.relatedTarget && ! block.contains( event.relatedTarget ) ) dismiss();
		} );
		function outside( event ) {
			if ( ! block.contains( event.target ) && ( ! panel.hidden || controller || debounce || select || options.popularUrl ) ) {
				hideCategory();
				dismiss();
			}
		}
		document.addEventListener( 'pointerdown', outside );
		document.addEventListener( 'focusin', outside );
		busy( false );
	}

	document.querySelectorAll( '.db-search[data-dbs-config]' ).forEach( enhance );
}() );
