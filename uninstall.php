<?php
/**
 * Remove the optional popular searches report when the plugin is deleted.
 *
 * @package Destiny_Blocks
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

delete_option( 'destiny_blocks_search_log' );
wp_clear_scheduled_hook( 'destiny_blocks_prune_search_log' );
