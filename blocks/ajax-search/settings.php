<?php
/**
 * Public search configuration and Gutenberg style settings.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Sign only the public query settings, independent of login state and page caching.
 *
 * @param array $config Block query settings.
 * @return string
 */
function destiny_blocks_search_token( $config ) {
	$values              = destiny_blocks_search_config( $config );
	$values['popular']   = ! empty( $config['popular'] );
	$values['locale']    = get_locale();
	$values['postTypes'] = implode( ',', $values['postTypes'] );
	$payload             = implode( '~', array_map( 'strval', $values ) );
	$signature           = hash_hmac( 'sha256', 'dbs-v1|' . get_current_blog_id() . '|' . $payload, wp_salt() );
	return $payload . '.' . $signature;
}

/**
 * Verify the exact query options that were rendered for this site.
 *
 * @param mixed $token Public search token.
 * @return array|false
 */
function destiny_blocks_search_decode( $token ) {
	if ( ! is_string( $token ) || strlen( $token ) > 2048 || 1 !== substr_count( $token, '.' ) ) {
		return false;
	}
	list( $payload, $signature ) = explode( '.', $token );
	$expected                    = hash_hmac( 'sha256', 'dbs-v1|' . get_current_blog_id() . '|' . $payload, wp_salt() );
	if ( ! hash_equals( $expected, $signature ) ) {
		return false;
	}
	$fields  = array_keys( destiny_blocks_search_config( array() ) );
	$values  = explode( '~', $payload );
	$locale  = array_pop( $values );
	$popular = array_pop( $values );
	if ( count( $fields ) !== count( $values ) ) {
		return false;
	}
	$config              = array_combine( $fields, $values );
	$config['postTypes'] = explode( ',', $config['postTypes'] );
	return destiny_blocks_search_config( $config ) + array(
		'popular' => '1' === $popular,
		'locale'  => $locale,
	);
}

/**
 * Allow ordinary GET forms and full results to share the live search scope.
 *
 * @param array $vars Query variables.
 * @return array
 */
function destiny_blocks_search_vars( $vars ) {
	$vars[] = 'dbs_scope';
	$vars[] = 'dbs_term';
	return $vars;
}
add_filter( 'query_vars', 'destiny_blocks_search_vars' );

/**
 * Restrict only the main results page, leaving unrelated loops alone.
 *
 * @param WP_Query $query WordPress query.
 */
function destiny_blocks_search_page( $query ) {
	if ( is_admin() || ! $query->is_main_query() || ! $query->is_search() || ! $query->get( 'dbs_scope' ) ) {
		return;
	}
	$config = destiny_blocks_search_decode( $query->get( 'dbs_scope' ) );
	$term   = $query->get( 'dbs_term', '0' );
	if ( ! $config || ! is_scalar( $term ) || ! preg_match( '/^[0-9]{1,18}$/D', (string) $term ) ) {
		$query->set( 'post__in', array( 0 ) );
		return;
	}

	$types = destiny_blocks_search_prepare( $query, $config, wp_unslash( $query->get( 's' ) ), (int) $term );
	if ( ! $types || is_wp_error( $types ) ) {
		$query->set( 'post__in', array( 0 ) );
		return;
	}
	$query->set( 'posts_per_page', (int) get_option( 'posts_per_page', 10 ) );
	$query->set( 'no_found_rows', false );
}
add_action( 'pre_get_posts', 'destiny_blocks_search_page' );

/**
 * Convert the editor's typed controls to bounded CSS custom properties.
 *
 * @param mixed $design Design settings.
 * @return string
 */
function destiny_blocks_search_design( $design ) {
	if ( ! is_array( $design ) ) {
		return '';
	}
	$styles = '';
	foreach ( $design as $key => $value ) {
		if ( ! is_string( $key ) || ! preg_match( '/^[a-z][a-zA-Z]{0,40}$/D', $key ) || ! is_scalar( $value ) ) {
			continue;
		}
		$name = strtolower( preg_replace( '/([A-Z])/', '-$1', $key ) );
		if ( preg_match( '/-(color|background|secondary)$/', $name ) ) {
			if ( preg_match( '/^var:preset\|color\|([a-z0-9_-]+)$/Di', $value, $preset ) ) {
				$value = 'var(--wp--preset--color--' . sanitize_key( $preset[1] ) . ')';
			} else {
				$value = sanitize_hex_color( (string) $value );
			}
			if ( ! $value ) {
				continue;
			}
		} elseif ( 'item-align' === $name ) {
			if ( ! in_array( $value, array( 'flex-start', 'center', 'flex-end' ), true ) ) {
				continue;
			}
		} elseif ( ! is_numeric( $value ) ) {
			continue;
		} elseif ( in_array( $name, array( 'width', 'input-width' ), true ) ) {
			$value = min( 100, max( 1, (int) $value ) ) . '%';
		} elseif ( preg_match( '/-weight$/', $name ) ) {
			$value = min( 1000, max( 100, (int) $value ) );
		} else {
			$value = min( 3000, max( 0, (int) $value ) ) . 'px';
		}
		$styles .= '--dbs-' . $name . ':' . $value . ';';
	}
	return $styles;
}

/**
 * Allow relative paths and HTTP(S) destinations, with no executable protocols.
 *
 * @param string $url Custom results page.
 * @return string
 */
function destiny_blocks_search_action( $url ) {
	$url = trim( $url );
	if ( ! $url || ! preg_match( '~^(?:https?://|/(?!/)|[a-z0-9_-]+(?:/|$))~i', $url ) || false !== strpos( $url, '\\' ) ) {
		return home_url( '/' );
	}
	if ( ! preg_match( '~^https?://~i', $url ) ) {
		$url = home_url( '/' . ltrim( $url, '/' ) );
	}
	$url = esc_url_raw( $url, array( 'http', 'https' ) );
	return wp_parse_url( $url, PHP_URL_HOST ) ? $url : home_url( '/' );
}
