<?php
/**
 * Tools screen for optional Ajax Search aggregates.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

/**
 * Limit the report to administrators.
 */
function destiny_blocks_search_log_menu() {
	$title = __( 'Ajax Search Log', 'destiny-blocks' );
	add_management_page( $title, $title, 'manage_options', 'destiny-blocks-search-log', 'destiny_blocks_search_log_page' );
}
add_action( 'admin_menu', 'destiny_blocks_search_log_menu' );

/**
 * Write the displayed aggregates, excluding post IDs, digests and scope keys.
 *
 * @param resource $stream Open output stream.
 * @param array    $rows   Reviewed rows in report order.
 */
function destiny_blocks_search_log_csv( $stream, $rows ) {
	$columns = array(
		__( 'Rank', 'destiny-blocks' ),
		__( 'Search term', 'destiny-blocks' ),
		__( 'Searches', 'destiny-blocks' ),
		__( 'Last searched (site time)', 'destiny-blocks' ),
	);
	$rank    = 0;
	// Mark the file as UTF-8 so spreadsheet apps recognise accented titles.
	fwrite( $stream, "\xEF\xBB\xBF" ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fwrite -- Writes to the HTTP response stream only.
	fputcsv( $stream, $columns, ',', '"', '' );
	foreach ( $rows as $row ) {
		$term = $row['term'];
		// Treat any potential spreadsheet formula as literal text.
		if ( preg_match( '/\A[\p{Z}\p{C}]*[=+@-]/u', $term ) ) {
			$term = "'" . $term;
		}
		$record = array( ++$rank, $term, (int) $row['count'], wp_date( 'Y-m-d H:i:s', $row['last'] ) );
		fputcsv( $stream, $record, ',', '"', '' );
	}
}

/**
 * Download the current report only in response to an administrator's form.
 */
function destiny_blocks_search_log_export() {
	$method = isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_key( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) : '';
	if ( ! current_user_can( 'manage_options' ) || 'post' !== $method ) {
		wp_die( esc_html__( 'You cannot export the search log.', 'destiny-blocks' ), '', array( 'response' => 403 ) );
	}
	check_admin_referer( 'destiny_blocks_search_log_export', '_destiny_blocks_export_nonce' );
	$rows   = destiny_blocks_popular_rows( '', destiny_blocks_search_types() );
	$stream = fopen( 'php://output', 'wb' );
	if ( ! $stream ) {
		wp_die( esc_html__( 'Could not open the CSV download.', 'destiny-blocks' ), '', array( 'response' => 500 ) );
	}
	nocache_headers();
	send_nosniff_header();
	header( 'Content-Type: text/csv; charset=UTF-8' );
	header( 'Content-Disposition: attachment; filename="ajax-search-log-' . wp_date( 'Y-m-d' ) . '.csv"' );
	destiny_blocks_search_log_csv( $stream, $rows );
	fclose( $stream ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_system_operations_fclose -- Closes the HTTP response stream only.
	exit;
}
add_action( 'admin_post_destiny_blocks_search_log_export', 'destiny_blocks_search_log_export' );

/**
 * Remove one aggregate or clear the bounded report.
 */
function destiny_blocks_search_log_remove() {
	$method = isset( $_SERVER['REQUEST_METHOD'] ) ? sanitize_key( wp_unslash( $_SERVER['REQUEST_METHOD'] ) ) : '';
	if ( ! current_user_can( 'manage_options' ) || 'post' !== $method ) {
		wp_die( esc_html__( 'You cannot change the search log.', 'destiny-blocks' ), '', array( 'response' => 403 ) );
	}
	check_admin_referer( 'destiny_blocks_search_log_remove' );
	$key     = isset( $_POST['remove'] ) && is_string( $_POST['remove'] ) ? sanitize_key( wp_unslash( $_POST['remove'] ) ) : '';
	$entries = destiny_blocks_popular_entries();
	if ( 'all' === $key ) {
		destiny_blocks_popular_save( array() );
	} elseif ( isset( $entries[ $key ] ) ) {
		unset( $entries[ $key ] );
		destiny_blocks_popular_save( $entries );
	}
	wp_safe_redirect( admin_url( 'tools.php?page=destiny-blocks-search-log' ), 303 );
	exit;
}
add_action( 'admin_post_destiny_blocks_search_log_remove', 'destiny_blocks_search_log_remove' );

/**
 * Display only phrases still available on public posts.
 */
function destiny_blocks_search_log_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		wp_die( esc_html__( 'You cannot view the search log.', 'destiny-blocks' ), '', array( 'response' => 403 ) );
	}
	$rows   = destiny_blocks_popular_rows( '', destiny_blocks_search_types() );
	$format = get_option( 'date_format' ) . ' ' . get_option( 'time_format' );
	?>
	<div class="wrap">
		<h1><?php esc_html_e( 'Ajax Search Log', 'destiny-blocks' ); ?></h1>
		<p><?php esc_html_e( 'Enable Popular Searches in an Ajax Search block to count complete words at the start of public titles. The dropdown shows up to five terms with three or more searches in the same search settings and language.', 'destiny-blocks' ); ?></p>
		<p><?php esc_html_e( 'The log keeps the 100 most recent entries. Counts expire after 90 days of inactivity. Repeats within three seconds count once. No visitor identifiers or typed queries are stored.', 'destiny-blocks' ); ?></p>
		<?php if ( ! $rows ) : ?>
			<p><?php esc_html_e( 'No eligible searches to display.', 'destiny-blocks' ); ?></p>
		<?php else : ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="destiny_blocks_search_log_export">
				<?php wp_nonce_field( 'destiny_blocks_search_log_export', '_destiny_blocks_export_nonce', false ); ?>
				<p><button class="button" type="submit"><?php esc_html_e( 'Export CSV', 'destiny-blocks' ); ?></button></p>
			</form>
		<?php endif; ?>
		<?php if ( destiny_blocks_popular_entries() ) : ?>
			<form method="post" action="<?php echo esc_url( admin_url( 'admin-post.php' ) ); ?>">
				<input type="hidden" name="action" value="destiny_blocks_search_log_remove">
				<?php wp_nonce_field( 'destiny_blocks_search_log_remove' ); ?>
				<?php if ( $rows ) : ?>
					<table class="widefat striped">
						<thead><tr>
							<th scope="col"><?php esc_html_e( 'Search term', 'destiny-blocks' ); ?></th>
							<th scope="col"><?php esc_html_e( 'Searches', 'destiny-blocks' ); ?></th>
							<th scope="col"><?php esc_html_e( 'Last searched (site time)', 'destiny-blocks' ); ?></th>
							<th scope="col"><?php esc_html_e( 'Action', 'destiny-blocks' ); ?></th>
						</tr></thead>
						<tbody>
						<?php foreach ( $rows as $key => $row ) : ?>
							<tr>
								<th scope="row"><?php echo esc_html( $row['term'] ); ?></th>
								<td><?php echo esc_html( number_format_i18n( $row['count'] ) ); ?></td>
								<td><?php echo esc_html( wp_date( $format, $row['last'] ) ); ?></td>
								<td>
									<button class="button" type="submit" name="remove" value="<?php echo esc_attr( $key ); ?>">
										<?php esc_html_e( 'Remove', 'destiny-blocks' ); ?>
										<span class="screen-reader-text"><?php echo esc_html( $row['term'] ); ?></span>
									</button>
								</td>
							</tr>
						<?php endforeach; ?>
						</tbody>
					</table>
				<?php endif; ?>
				<p><button class="button" type="submit" name="remove" value="all"><?php esc_html_e( 'Clear search log', 'destiny-blocks' ); ?></button></p>
			</form>
		<?php endif; ?>
	</div>
	<?php
}
