<?php
/**
 * Read-only, configuration-scoped Ajax Search.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * List post types that permit public search and have a public single view.
 *
 * @return string[]
 */
function destiny_blocks_search_types() {
	$types = get_post_types(
		array(
			'public'              => true,
			'exclude_from_search' => false,
		)
	);
	unset( $types['attachment'], $types['product_variation'] );
	return array_values( array_filter( $types, 'is_post_type_viewable' ) );
}

/**
 * Normalise the saved query settings. Never broaden a stale selection to every type.
 *
 * @param array $attributes Block settings.
 * @return array
 */
function destiny_blocks_search_config( $attributes ) {
	$requested = $attributes['postTypes'] ?? array( 'post', 'page' );
	$requested = is_array( $requested ) ? array_filter( $requested, 'is_string' ) : array();
	$types     = in_array( 'any', $requested, true ) ? array( 'any' ) : array_values( array_intersect( destiny_blocks_search_types(), $requested ) );
	$order_by  = $attributes['orderBy'] ?? 'relevance';
	$taxonomy  = $attributes['taxonomy'] ?? '';
	$config    = array(
		'postTypes'     => $types,
		'limit'         => min( 50, max( 1, (int) ( $attributes['limit'] ?? 5 ) ) ),
		'orderBy'       => in_array( $order_by, array( 'title', 'date', 'modified', 'menu_order', 'ID' ), true ) ? $order_by : 'relevance',
		'order'         => 'ASC' === ( $attributes['order'] ?? 'DESC' ) ? 'ASC' : 'DESC',
		'ignoreSticky'  => rest_sanitize_boolean( $attributes['ignoreSticky'] ?? true ),
		'taxonomy'      => is_string( $taxonomy ) ? sanitize_key( $taxonomy ) : '',
		'showExcerpt'   => rest_sanitize_boolean( $attributes['showExcerpt'] ?? true ),
		'excerptLength' => min( 2000, max( 1, (int) ( $attributes['excerptLength'] ?? 80 ) ) ),
	);
	foreach ( array( 'sku', 'skuAndText', 'showSku', 'showPrices', 'showImage', 'showCount' ) as $key ) {
		$config[ $key ] = rest_sanitize_boolean( $attributes[ $key ] ?? false );
	}
	return $config;
}

/**
 * Restrict both text and product-code results to the same visible terms.
 *
 * @param string[] $types    Searchable post types.
 * @param string   $taxonomy Saved taxonomy name.
 * @param int      $term_id  Selected term, zero for all.
 * @return array|WP_Error
 */
function destiny_blocks_search_tax_query( $types, $taxonomy, $term_id ) {
	$filters = array();
	if ( $term_id ) {
		$tax = get_taxonomy( $taxonomy );
		if ( ! $tax || ! $tax->public || ! is_taxonomy_viewable( $tax ) || ! array_intersect( $tax->object_type, $types ) || ! ( get_term( $term_id, $taxonomy ) instanceof WP_Term ) ) {
			return new WP_Error( 'invalid_search_term', __( 'Choose a valid search category.', 'destiny-blocks' ), array( 'status' => 400 ) );
		}
		$filters[] = array(
			'taxonomy'         => $taxonomy,
			'terms'            => array( $term_id ),
			'include_children' => false,
		);
	}
	if ( in_array( 'product', $types, true ) && taxonomy_exists( 'product_visibility' ) ) {
		$excluded = array( 'exclude-from-search' );
		if ( 'yes' === get_option( 'woocommerce_hide_out_of_stock_items' ) ) {
			$excluded[] = 'outofstock';
		}
		$filters[] = array(
			'taxonomy'         => 'product_visibility',
			'field'            => 'slug',
			'terms'            => $excluded,
			'operator'         => 'NOT IN',
			'include_children' => false,
		);
	}
	return $filters;
}

/**
 * Turn formatted titles, excerpts and shop prices into text for textContent.
 *
 * @param string $value Formatted source.
 * @return string
 */
function destiny_blocks_search_plain( $value ) {
	return wp_strip_all_tags( html_entity_decode( (string) $value, ENT_QUOTES | ENT_HTML5, 'UTF-8' ), true );
}

/**
 * Build a public search item. Re-check the results of any third-party query filters.
 *
 * @param WP_Post  $post   Candidate.
 * @param array    $config Block settings.
 * @param string[] $types  Allowed public types.
 * @return array
 */
function destiny_blocks_search_item( $post, $config, $types ) {
	if ( ! ( $post instanceof WP_Post ) || 'publish' !== $post->post_status || '' !== $post->post_password || ! in_array( $post->post_type, $types, true ) || ! is_post_publicly_viewable( $post ) ) {
		return array();
	}
	$item = array(
		'id'    => (int) $post->ID,
		'title' => destiny_blocks_search_plain( get_the_title( $post ) ),
		'url'   => esc_url_raw( get_permalink( $post ), array( 'https', 'http' ) ),
	);
	if ( ! $item['url'] ) {
		return array();
	}
	if ( '' === $item['title'] ) {
		$item['title'] = __( 'Untitled', 'destiny-blocks' );
	}
	if ( 'product' === $post->post_type && function_exists( 'wc_get_product' ) ) {
		$product = wc_get_product( $post->ID );
		if ( ! $product || ! in_array( $product->get_catalog_visibility(), array( 'visible', 'search' ), true ) || ( 'yes' === get_option( 'woocommerce_hide_out_of_stock_items' ) && ! $product->is_in_stock() ) ) {
			return array();
		}
		if ( $config['showSku'] ) {
			$item['sku'] = destiny_blocks_search_plain( $product->get_sku() );
		}
		if ( $config['showPrices'] && '' !== $product->get_price() ) {
			$item['price'] = destiny_blocks_search_plain( wc_price( wc_get_price_to_display( $product ) ) );
			$regular       = $product->get_regular_price();
			if ( '' !== $regular && (float) $regular > (float) $product->get_price() && $product->is_on_sale() ) {
				$item['regularPrice'] = destiny_blocks_search_plain( wc_price( wc_get_price_to_display( $product, array( 'price' => $regular ) ) ) );
			}
		}
	}
	if ( $config['showImage'] ) {
		$item['image'] = esc_url_raw( get_the_post_thumbnail_url( $post, 'thumbnail' ), array( 'https', 'http' ) );
	}
	if ( $config['showExcerpt'] ) {
		$item['excerpt'] = wp_html_excerpt( destiny_blocks_search_plain( get_the_excerpt( $post ) ), $config['excerptLength'], '…' );
	}
	return $item;
}

/**
 * Apply a signed search to either a new REST query or the ordinary results page.
 * Callers handle an empty list or error without running an unrestricted query.
 *
 * @param WP_Query $query   WordPress query instance.
 * @param array    $config  Verified query settings.
 * @param string   $search  Search text.
 * @param int      $term_id Optional term.
 * @return string[]|WP_Error Selected public post types on success.
 */
function destiny_blocks_search_prepare( $query, $config, $search, $term_id = 0 ) {
	$config = destiny_blocks_search_config( $config );
	$types  = $config['postTypes'];
	if ( array( 'any' ) === $types ) {
		$types = destiny_blocks_search_types();
	}
	$search = is_string( $search ) ? trim( sanitize_text_field( $search ) ) : '';
	if ( ! preg_match( '/\A.{2,100}\z/us', $search ) || ! is_int( $term_id ) || $term_id < 0 ) {
		return new WP_Error( 'invalid_search', __( 'Enter a search of 2 to 100 characters.', 'destiny-blocks' ), array( 'status' => 400 ) );
	}

	$sku      = $config['sku'] && in_array( 'product', $types, true ) && function_exists( 'wc_get_product' );
	$sku_only = $config['sku'] && ! $config['skuAndText'];
	if ( ! $types || ( $sku_only && ! $sku ) ) {
		return array();
	}
	if ( $sku_only ) {
		$types = array( 'product' );
	}
	$filters = destiny_blocks_search_tax_query( $types, $config['taxonomy'], $term_id );
	if ( is_wp_error( $filters ) ) {
		return $filters;
	}
	$args = array(
		'post_type'           => $types,
		'post_status'         => 'publish',
		'has_password'        => false,
		'posts_per_page'      => $config['limit'],
		'ignore_sticky_posts' => $config['ignoreSticky'],
		'no_found_rows'       => ! $config['showCount'],
		'cache_results'       => true,
		'orderby'             => $config['orderBy'],
		'order'               => $config['order'],
		's'                   => $search,
	);
	if ( $filters ) {
		$query->set( 'tax_query', $filters );
	}
	foreach ( $args as $key => $value ) {
		$query->set( $key, $value );
	}
	// Private query vars keep the filters scoped to this lookup, not secondary queries.
	$query->set( '_destiny_blocks_sku', $sku ? ( $sku_only ? 'only' : 'combined' ) : '' );
	$query->set( '_destiny_blocks_rank', 'relevance' === $config['orderBy'] );
	return $types;
}

/**
 * Include matching product codes inside the search predicate only. One query
 * keeps status, password and taxonomy rules intact and prevents double counting.
 *
 * @param string   $sql   Core search fragment.
 * @param WP_Query $query Current query.
 * @return string
 */
function destiny_blocks_search_match_sku( $sql, $query ) {
	global $wpdb;
	$mode = $query->get( '_destiny_blocks_sku' );
	if ( ! in_array( $mode, array( 'only', 'combined' ), true ) ) {
		return $sql;
	}
	$code = $wpdb->prepare(
		"({$wpdb->posts}.post_type = 'product' AND {$wpdb->posts}.post_password = '' AND EXISTS (SELECT 1 FROM {$wpdb->postmeta} AS db_sku WHERE db_sku.post_id = {$wpdb->posts}.ID AND db_sku.meta_key = '_sku' AND db_sku.meta_value LIKE %s))",
		'%' . $wpdb->esc_like( $query->get( 's' ) ) . '%'
	);
	$text = preg_replace( '/^\s*AND\s+/i', '', $sql );
	return 'only' === $mode || '' === trim( $text ) ? " AND $code " : " AND ( ( $text ) OR $code ) ";
}
add_filter( 'posts_search', 'destiny_blocks_search_match_sku', 5, 2 );

/**
 * Exact titles precede prefix matches, then WordPress relevance breaks ties.
 *
 * @param string   $sql   Core sorting expression.
 * @param WP_Query $query Current query.
 * @return string
 */
function destiny_blocks_search_rank( $sql, $query ) {
	global $wpdb;
	if ( true !== $query->get( '_destiny_blocks_rank' ) ) {
		return $sql;
	}
	$search = $query->get( 's' );
	$rank   = $wpdb->prepare(
		"({$wpdb->posts}.post_title = %s) DESC, ({$wpdb->posts}.post_title LIKE %s) DESC",
		$search,
		$wpdb->esc_like( $search ) . '%'
	);
	return $rank . ( $sql ? ', ' . $sql : '' ) . ", {$wpdb->posts}.ID DESC";
}
add_filter( 'posts_orderby', 'destiny_blocks_search_rank', 10, 2 );

/**
 * Run a bounded WP_Query using the normal WordPress object cache.
 *
 * @param array  $config  Verified query settings.
 * @param string $search  Search text.
 * @param int    $term_id Optional term.
 * @return array|WP_Error
 */
function destiny_blocks_search_results( $config, $search, $term_id = 0 ) {
	$query  = new WP_Query();
	$config = destiny_blocks_search_config( $config );
	$types  = destiny_blocks_search_prepare( $query, $config, $search, $term_id );
	if ( is_wp_error( $types ) ) {
		return $types;
	}
	if ( ! $types ) {
		return array(
			'items' => array(),
			'total' => 0,
		);
	}

	$query->query( $query->query_vars );
	$items = array();
	foreach ( array_slice( $query->posts, 0, $config['limit'] ) as $post ) {
		$item = destiny_blocks_search_item( $post, $config, $types );
		if ( $item ) {
			$items[ $item['id'] ] = $item;
		}
	}
	return array(
		'items' => array_values( $items ),
		'total' => $config['showCount'] && count( $items ) === count( $query->posts ) ? (int) $query->found_posts : count( $items ),
	);
}

/**
 * Public lookup. Only the search text and a term from the configured taxonomy are visitor inputs.
 *
 * @param WP_REST_Request $request Incoming request.
 * @return WP_REST_Response|WP_Error
 */
function destiny_blocks_search_rest( $request ) {
	$config = destiny_blocks_search_decode( $request['config'] );
	if ( ! is_array( $config ) ) {
		return new WP_Error( 'invalid_search_config', __( 'Refresh the page and search again.', 'destiny-blocks' ), array( 'status' => 400 ) );
	}
	return rest_ensure_response( destiny_blocks_search_results( $config, $request['q'], (int) $request['term'] ) );
}

/**
 * Register the public search endpoint.
 */
function destiny_blocks_search_route() {
	register_rest_route(
		'destiny-blocks/v1',
		'/search',
		array(
			'methods'             => WP_REST_Server::READABLE,
			'callback'            => 'destiny_blocks_search_rest',
			'permission_callback' => '__return_true',
			'args'                => array(
				'config' => array(
					'type'      => 'string',
					'required'  => true,
					'minLength' => 1,
					'maxLength' => 2048,
				),
				'q'      => array(
					'type'      => 'string',
					'required'  => true,
					'minLength' => 2,
					'maxLength' => 100,
				),
				'term'   => array(
					'type'    => 'integer',
					'default' => 0,
					'minimum' => 0,
					'maximum' => PHP_INT_MAX,
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'destiny_blocks_search_route' );
