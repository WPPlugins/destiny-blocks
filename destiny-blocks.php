<?php
/**
 * Plugin Name: Destiny Blocks
 * Description: Add live search, image reveals, filterable lists, image hotspots and responsive tables to the block editor.
 * Version: 1.0.0
 * Requires at least: 6.6
 * Requires PHP: 7.4
 * Author: Digital Destiny
 * Author URI: https://digitaldestiny.ie/
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain: destiny-blocks
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/blocks/ajax-search/search.php';
require_once __DIR__ . '/blocks/ajax-search/settings.php';
require_once __DIR__ . '/blocks/ajax-search/popular.php';

/**
 * Offer Ajax Search in the Navigation inserter as well as in regular content.
 *
 * @param array $metadata Registered block metadata.
 * @return array
 */
function destiny_blocks_search_in_navigation( $metadata ) {
	if ( 'core/navigation' === ( $metadata['name'] ?? '' ) && isset( $metadata['allowedBlocks'] ) && ! in_array( 'destiny-blocks/ajax-search', $metadata['allowedBlocks'], true ) ) {
		$metadata['allowedBlocks'][] = 'destiny-blocks/ajax-search';
	}
	return $metadata;
}
add_filter( 'block_type_metadata', 'destiny_blocks_search_in_navigation' );

/**
 * Group the blocks together in the inserter.
 *
 * @param array $categories Registered block categories.
 * @return array
 */
function destiny_blocks_categories( $categories ) {
	$categories[] = array(
		'slug'  => 'destiny-blocks',
		'title' => __( 'Destiny Blocks', 'destiny-blocks' ),
	);
	return $categories;
}
add_filter( 'block_categories_all', 'destiny_blocks_categories' );

/**
 * Register assets and blocks from metadata.
 */
function destiny_blocks_register() {
	foreach ( array( 'image-reveal', 'programme', 'image-hotspots', 'responsive-table', 'ajax-search' ) as $destiny_blocks_name ) {
		register_block_type( __DIR__ . '/blocks/' . $destiny_blocks_name );
	}
}
add_action( 'init', 'destiny_blocks_register' );
