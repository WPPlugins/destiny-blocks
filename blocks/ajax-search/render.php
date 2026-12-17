<?php
/**
 * Ajax Search. The ordinary GET form also works without scripts.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

$destiny_blocks_labels = array(
	'label'           => __( 'Search', 'destiny-blocks' ),
	'placeholder'     => __( 'Search…', 'destiny-blocks' ),
	'buttonLabel'     => __( 'Search', 'destiny-blocks' ),
	'allLabel'        => __( 'All categories', 'destiny-blocks' ),
	'countLabel'      => __( 'Results', 'destiny-blocks' ),
	'skuPrefix'       => __( 'SKU', 'destiny-blocks' ),
	'allLabelResults' => __( 'View all results', 'destiny-blocks' ),
	'noResults'       => __( 'No results found.', 'destiny-blocks' ),
	'suggestionLabel' => __( 'Use', 'destiny-blocks' ),
	'popularHeading'  => __( 'Popular searches', 'destiny-blocks' ),
);
foreach ( $destiny_blocks_labels as $destiny_blocks_key => $destiny_blocks_default ) {
	$destiny_blocks_label = trim( $attributes[ $destiny_blocks_key ] );
	if ( '' !== $destiny_blocks_label ) {
		$destiny_blocks_labels[ $destiny_blocks_key ] = sanitize_text_field( $destiny_blocks_label );
	}
}

$destiny_blocks_terms = array();
$destiny_blocks_tax   = $attributes['includeTaxonomy'] ? get_taxonomy( sanitize_key( $attributes['taxonomy'] ) ) : false;
$destiny_blocks_types = in_array( 'any', $attributes['postTypes'], true ) ? destiny_blocks_search_types() : array_filter( $attributes['postTypes'], 'is_string' );
if ( $destiny_blocks_tax && $destiny_blocks_tax->public && is_taxonomy_viewable( $destiny_blocks_tax ) && array_intersect( $destiny_blocks_types, $destiny_blocks_tax->object_type ) ) {
	$destiny_blocks_terms = get_terms(
		array(
			'taxonomy'               => $destiny_blocks_tax->name,
			'orderby'                => $attributes['taxOrderBy'],
			'order'                  => $attributes['taxOrder'],
			'hide_empty'             => $attributes['hideEmpty'],
			'number'                 => 500,
			'update_term_meta_cache' => false,
		)
	);
	if ( is_wp_error( $destiny_blocks_terms ) ) {
		$destiny_blocks_terms = array();
	}
}
$destiny_blocks_filter   = array( 'taxonomy' => $destiny_blocks_terms ? $destiny_blocks_tax->name : '' );
$destiny_blocks_scope    = destiny_blocks_search_token( $destiny_blocks_filter + $attributes );
$destiny_blocks_id       = wp_unique_id( 'dbs-' );
$destiny_blocks_action   = destiny_blocks_search_action( $attributes['redirectUrl'] );
$destiny_blocks_settings = $destiny_blocks_labels + array(
	'endpoint'   => rest_url( 'destiny-blocks/v1/search' ),
	'popularUrl' => $attributes['popular'] ? rest_url( 'destiny-blocks/v1/popular' ) : '',
	'config'     => $destiny_blocks_scope,
	'suggest'    => $attributes['inlineSuggestions'],
	'bar'        => $attributes['showSuggestionBar'],
	'skuOnly'    => $attributes['sku'] && ! $attributes['skuAndText'],
	'count'      => $attributes['showCount'],
	'all'        => $attributes['showAll'],
	'scroll'     => $attributes['scrollToTop'],
	'empty'      => __( 'No popular searches yet.', 'destiny-blocks' ),
	'loading'    => __( 'Searching…', 'destiny-blocks' ),
	'error'      => __( 'Live search is unavailable. Press Enter to search.', 'destiny-blocks' ),
	'help'       => __( 'Type at least two characters. Use the up and down arrows to browse results, Enter to open and Escape to dismiss.', 'destiny-blocks' ),
	'right'      => __( 'Press Right Arrow to complete.', 'destiny-blocks' ),
	'left'       => __( 'Press Left Arrow to complete.', 'destiny-blocks' ),
	'category'   => __( 'Search category', 'destiny-blocks' ),
	'resultList' => __( 'Search results', 'destiny-blocks' ),
	'was'        => __( 'Original price', 'destiny-blocks' ),
	'now'        => __( 'Current price', 'destiny-blocks' ),
);
$destiny_blocks_wrapper  = get_block_wrapper_attributes(
	array(
		'class'           => 'db-search',
		'style'           => destiny_blocks_search_design( $attributes['design'] ),
		'data-dbs-config' => wp_json_encode( $destiny_blocks_settings ),
	)
);
?>
<div <?php echo $destiny_blocks_wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- WordPress escapes each wrapper attribute. ?>>
	<form class="dbs-form" action="<?php echo esc_url( $destiny_blocks_action ); ?>" method="get" role="search" aria-label="<?php echo esc_attr( $destiny_blocks_labels['label'] ); ?>">
		<?php if ( home_url( '/' ) === $destiny_blocks_action ) : ?>
			<input type="hidden" name="dbs_scope" value="<?php echo esc_attr( $destiny_blocks_scope ); ?>">
		<?php else : ?>
			<?php
			// A GET form replaces the URL query. Preserve fixed parameters on a custom action.
			$destiny_blocks_params = array();
			wp_parse_str( (string) wp_parse_url( $destiny_blocks_action, PHP_URL_QUERY ), $destiny_blocks_params );
			unset( $destiny_blocks_params['s'], $destiny_blocks_params['dbs_scope'], $destiny_blocks_params['dbs_term'] );
			foreach ( $destiny_blocks_params as $destiny_blocks_param => $destiny_blocks_value ) :
				if ( is_string( $destiny_blocks_value ) ) :
					?>
					<input type="hidden" name="<?php echo esc_attr( $destiny_blocks_param ); ?>" value="<?php echo esc_attr( $destiny_blocks_value ); ?>">
					<?php
				endif;
			endforeach;
			?>
		<?php endif; ?>
		<?php if ( $destiny_blocks_terms ) : ?>
			<div class="dbs-category">
				<select class="dbs-tax" name="dbs_term" aria-label="<?php echo esc_attr( $destiny_blocks_settings['category'] ); ?>">
					<option value="0"><?php echo esc_html( $destiny_blocks_labels['allLabel'] ); ?></option>
					<?php foreach ( $destiny_blocks_terms as $destiny_blocks_term ) : ?>
						<option value="<?php echo (int) $destiny_blocks_term->term_id; ?>" data-name="<?php echo esc_attr( $destiny_blocks_term->name ); ?>" data-count="<?php echo $attributes['showTaxCount'] ? (int) $destiny_blocks_term->count : ''; ?>"><?php echo esc_html( $destiny_blocks_term->name . ( $attributes['showTaxCount'] ? ' (' . $destiny_blocks_term->count . ')' : '' ) ); ?></option>
					<?php endforeach; ?>
				</select>
			</div>
		<?php endif; ?>
		<div class="dbs-field">
			<label class="dbs-sr" for="<?php echo esc_attr( $destiny_blocks_id ); ?>"><?php echo esc_html( $destiny_blocks_labels['label'] ); ?></label>
			<input class="dbs-input" id="<?php echo esc_attr( $destiny_blocks_id ); ?>" type="search" name="s" minlength="2" maxlength="100" required placeholder="<?php echo esc_attr( $destiny_blocks_labels['placeholder'] ); ?>">
			<button class="dbs-clear" type="button" aria-label="<?php esc_attr_e( 'Clear search', 'destiny-blocks' ); ?>" hidden>
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" aria-hidden="true"><path d="M5 5l14 14m0-14L5 19"/></svg>
			</button>
			<span class="dbs-spinner" aria-hidden="true" hidden></span>
		</div>
		<?php if ( 'none' !== $attributes['buttonType'] ) : ?>
			<button class="dbs-submit wp-element-button" type="submit">
				<?php if ( 'icon' === $attributes['buttonType'] ) : ?>
					<span class="dbs-sr"><?php echo esc_html( $destiny_blocks_labels['buttonLabel'] ); ?></span>
					<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg>
				<?php else : ?>
					<?php echo esc_html( $destiny_blocks_labels['buttonLabel'] ); ?>
				<?php endif; ?>
			</button>
		<?php endif; ?>
	</form>
	<div class="dbs-panel" hidden></div>
	<span class="dbs-sr dbs-status" role="status" aria-atomic="true"></span>
</div>
