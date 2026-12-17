<?php
/**
 * Optional title-based search suggestions. No raw queries or visitor identifiers.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

if ( is_admin() ) {
	require_once __DIR__ . '/log-admin.php';
}

/**
 * Authorize the signed block configuration, including its opt-in flag.
 *
 * @param WP_REST_Request $request Incoming request.
 * @return bool
 */
function destiny_blocks_popular_permission( $request ) {
	$token = $request->get_param( 'config' );
	if ( ! is_string( $token ) || 'cross-site' === $request->get_header( 'sec-fetch-site' ) ) {
		return false;
	}
	if ( 'POST' === $request->get_method() ) {
		$origin = $request->get_header( 'origin' );
		$site   = preg_replace( '~^(https?://[^/]+).*$~i', '$1', home_url() );
		if ( ! $request->is_json_content_type() || ( $origin && $site !== $origin ) ) {
			return false;
		}
	}
	$config = destiny_blocks_search_decode( $token );
	return ! empty( $config['popular'] );
}

/**
 * Submit one completed search, or return only the top five eligible titles.
 *
 * @param WP_REST_Request $request Incoming request.
 * @return WP_REST_Response
 */
function destiny_blocks_popular_request( $request ) {
	$config = destiny_blocks_search_decode( $request->get_param( 'config' ) );
	$types  = destiny_blocks_search_types();
	if ( ! in_array( 'any', $config['postTypes'], true ) ) {
		$types = array_values( array_intersect( $types, $config['postTypes'] ) );
	}
	sort( $types );
	$scope = md5( wp_json_encode( array( $types, $config['locale'], $config['sku'], $config['skuAndText'] ) ) );
	if ( 'POST' === $request->get_method() ) {
		$data = $request->get_json_params();
		destiny_blocks_popular_record( $scope, $types, $data['q'] ?? '', $data['ids'] ?? array() );
		$result = array( 'success' => true );
	} else {
		$rows   = destiny_blocks_popular_rows( $scope, $types );
		$result = array( 'terms' => array_slice( array_column( $rows, 'term' ), 0, 5 ) );
	}
	$response = rest_ensure_response( $result );
	$response->header( 'Cache-Control', 'no-store' );
	return $response;
}

/**
 * Register the read and write endpoints for opted-in blocks.
 */
function destiny_blocks_popular_routes() {
	register_rest_route(
		'destiny-blocks/v1',
		'/popular',
		array(
			'methods'             => array( 'GET', 'POST' ),
			'permission_callback' => 'destiny_blocks_popular_permission',
			'callback'            => 'destiny_blocks_popular_request',
		)
	);
}
add_action( 'rest_api_init', 'destiny_blocks_popular_routes' );

/**
 * Read a bounded set of current titles under the same visibility rules as search.
 *
 * @param int[]    $ids   Result IDs, never trusted without rechecking.
 * @param string[] $types Public searchable types.
 * @return string[] Titles by post ID.
 */
function destiny_blocks_popular_titles( $ids, $types ) {
	if ( ! $ids || ! $types ) {
		return array();
	}
	$preview = array(
		'showExcerpt' => false,
		'showImage'   => false,
		'showSku'     => false,
		'showPrices'  => false,
	);
	$query   = new WP_Query(
		array(
			'post__in'            => $ids,
			'post_type'           => $types,
			'post_status'         => 'publish',
			'has_password'        => false,
			'ignore_sticky_posts' => true,
			'no_found_rows'       => true,
			'posts_per_page'      => count( $ids ),
			'orderby'             => 'none',
			'tax_query'           => destiny_blocks_search_tax_query( $types, '', 0 ), // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_tax_query -- Restrict the bounded post IDs to searchable products.
		)
	);
	$titles  = array();
	foreach ( $query->posts as $post ) {
		if ( destiny_blocks_search_item( $post, $preview, $types ) && in_array( $post->ID, $ids, true ) ) {
			$titles[ $post->ID ] = destiny_blocks_search_plain( $post->post_title );
		}
	}
	return $titles;
}

/**
 * Return only complete leading words copied from a title, never user input.
 *
 * @param string $term  Proposed search term.
 * @param string $title Public post title.
 * @return string
 */
function destiny_blocks_popular_prefix( $term, $title ) {
	if ( ! preg_match( "/\\A[\\p{L}][\\p{L}\\p{M}\\p{N} &’'-]{1,78}[\\p{L}\\p{M}\\p{N}]\\z/u", $term )
		|| preg_match( '/(?:\p{N}\D*){5}|\b(?:password|passwd|passcode|secret|token|api[ -]?key|iban|ssn|cvv|login|https?|www|email|phone)\b|\b[a-z0-9]{24,}\b/iu', $term )
		|| ! preg_match( '~\A' . preg_quote( $term, '~' ) . '(?=\z|\s|[,.:!?;](?:\s|\z)|[–—])~iu', $title, $match ) ) {
		return '';
	}
	return $match[0];
}

/**
 * Read recent aggregates, even when scheduled cleanup is delayed.
 *
 * @return array
 */
function destiny_blocks_popular_entries() {
	$cutoff = time() - 90 * DAY_IN_SECONDS;
	return array_filter(
		get_option( 'destiny_blocks_search_log', array() ),
		static function ( $row ) use ( $cutoff ) {
			return $row['last'] > $cutoff;
		}
	);
}

/**
 * Store at most 100 recent aggregates per site, outside the autoloaded options.
 *
 * @param array $entries Newest entries first.
 */
function destiny_blocks_popular_save( $entries ) {
	if ( ! $entries ) {
		delete_option( 'destiny_blocks_search_log' );
		wp_clear_scheduled_hook( 'destiny_blocks_prune_search_log' );
		return;
	}
	$entries = array_slice( $entries, 0, 100, true );
	update_option( 'destiny_blocks_search_log', $entries, false );
	if ( ! wp_next_scheduled( 'destiny_blocks_prune_search_log' ) ) {
		wp_schedule_single_event( min( array_column( $entries, 'last' ) ) + 90 * DAY_IN_SECONDS, 'destiny_blocks_prune_search_log' );
	}
}

/**
 * Drop inactive entries, scheduling another cleanup only when necessary.
 */
function destiny_blocks_popular_prune() {
	destiny_blocks_popular_save( destiny_blocks_popular_entries() );
}
add_action( 'destiny_blocks_prune_search_log', 'destiny_blocks_popular_prune' );

/**
 * Count eligible submissions only. A digest lets us reject renamed titles later.
 *
 * @param string   $scope Search configuration digest.
 * @param string[] $types Public searchable types.
 * @param string   $term  Submitted text.
 * @param int[]    $ids   IDs of displayed matches.
 */
function destiny_blocks_popular_record( $scope, $types, $term, $ids ) {
	if ( ! is_string( $term ) || strlen( $term ) > 320 || ! is_array( $ids ) || count( $ids ) > 50 ) {
		return;
	}
	$term = trim( $term );
	if ( ! destiny_blocks_popular_prefix( $term, $term ) ) {
		return;
	}
	$ids = array_values(
		array_filter(
			$ids,
			static function ( $id ) {
				return is_int( $id ) && $id > 0;
			}
		)
	);
	foreach ( destiny_blocks_popular_titles( $ids, $types ) as $id => $title ) {
		$prefix = destiny_blocks_popular_prefix( $term, $title );
		if ( '' === $prefix ) {
			continue;
		}
		$entries = destiny_blocks_popular_entries();
		$key     = wp_hash( $scope . '|' . $prefix );
		$now     = time();
		if ( ( $entries[ $key ]['last'] ?? 0 ) > $now - 3 ) {
			return;
		}
		$row = array(
			'scope' => $scope,
			'id'    => $id,
			'bytes' => strlen( $prefix ),
			'count' => ( $entries[ $key ]['count'] ?? 0 ) + 1,
			'last'  => $now,
		);
		destiny_blocks_popular_save( array( $key => $row ) + $entries );
		return;
	}
}

/**
 * Reconstruct labels from currently public content. Only admins see low counts.
 *
 * @param string   $scope Search configuration digest. Empty for the admin report.
 * @param string[] $types Allowed public types.
 * @return array
 */
function destiny_blocks_popular_rows( $scope, $types ) {
	$rows   = array_filter(
		destiny_blocks_popular_entries(),
		static function ( $row ) use ( $scope ) {
			return '' === $scope || ( $scope === $row['scope'] && $row['count'] >= 3 );
		}
	);
	$titles = destiny_blocks_popular_titles( array_unique( array_column( $rows, 'id' ) ), $types );
	foreach ( $rows as $key => $row ) {
		$title  = $titles[ $row['id'] ] ?? '';
		$prefix = destiny_blocks_popular_prefix( substr( $title, 0, $row['bytes'] ), $title );
		if ( '' === $prefix || ! hash_equals( $key, wp_hash( $row['scope'] . '|' . $prefix ) ) ) {
			unset( $rows[ $key ] );
		} else {
			$rows[ $key ]['term'] = $prefix;
		}
	}
	uasort(
		$rows,
		static function ( $left, $right ) {
			return array( $right['count'], $right['last'] ) <=> array( $left['count'], $left['last'] );
		}
	);
	return $rows;
}
