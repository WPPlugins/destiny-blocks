<?php
/**
 * Render the entire list before progressive filtering.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

$destiny_blocks_groups = array();
foreach ( $attributes['entries'] as $destiny_blocks_entry ) {
	if ( ! is_array( $destiny_blocks_entry ) ) {
		continue;
	}
	$destiny_blocks_event = array();
	foreach ( array( 'group', 'time', 'name', 'place', 'url' ) as $destiny_blocks_key ) {
		$destiny_blocks_field                        = $destiny_blocks_entry[ $destiny_blocks_key ] ?? '';
		$destiny_blocks_event[ $destiny_blocks_key ] = is_string( $destiny_blocks_field ) ? trim( $destiny_blocks_field ) : '';
	}
	if ( '' === $destiny_blocks_event['name'] ) {
		continue;
	}
	$destiny_blocks_url = $destiny_blocks_event['url'];
	if ( false !== strpos( $destiny_blocks_url, '\\' ) || ! preg_match( '~^(?:https?://[^/\s]+|/(?!/)|#\S+)\S*$~i', $destiny_blocks_url ) ) {
		$destiny_blocks_event['url'] = '';
	} else {
		$destiny_blocks_event['url'] = esc_url_raw( $destiny_blocks_url, array( 'http', 'https' ) );
	}
	$destiny_blocks_group                             = '' !== $destiny_blocks_event['group'] ? $destiny_blocks_event['group'] : __( 'Items', 'destiny-blocks' );
	$destiny_blocks_groups[ $destiny_blocks_group ][] = $destiny_blocks_event;
}
if ( ! $destiny_blocks_groups ) {
	return;
}
$destiny_blocks_label = trim( $attributes['filterLabel'] ) ? $attributes['filterLabel'] : __( 'Filter list', 'destiny-blocks' );
$destiny_blocks_all   = trim( $attributes['allLabel'] ) ? $attributes['allLabel'] : __( 'All', 'destiny-blocks' );
?>
<div <?php echo get_block_wrapper_attributes( array( 'class' => 'db-schedule' ) ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Escaped by core. ?>>
	<?php if ( $attributes['showFilters'] && count( $destiny_blocks_groups ) > 1 ) : ?>
		<div class="db-filters" role="group" aria-label="<?php echo esc_attr( $destiny_blocks_label ); ?>" hidden>
			<button type="button" class="wp-element-button" aria-pressed="true"><?php echo esc_html( $destiny_blocks_all ); ?></button>
			<?php foreach ( array_keys( $destiny_blocks_groups ) as $destiny_blocks_day ) : ?>
				<button type="button" class="wp-element-button" aria-pressed="false"><?php echo esc_html( $destiny_blocks_day ); ?></button>
			<?php endforeach; ?>
		</div>
	<?php endif; ?>
	<div class="db-days">
		<?php foreach ( $destiny_blocks_groups as $destiny_blocks_day => $destiny_blocks_events ) : ?>
			<div class="db-day">
				<p class="db-day-title"><strong><?php echo esc_html( $destiny_blocks_day ); ?></strong></p>
				<ul role="list" aria-label="<?php echo esc_attr( $destiny_blocks_day ); ?>">
					<?php foreach ( $destiny_blocks_events as $destiny_blocks_item ) : ?>
						<li>
							<?php if ( '' !== $destiny_blocks_item['url'] ) : ?>
								<strong class="db-event"><a href="<?php echo esc_url( $destiny_blocks_item['url'] ); ?>"><?php echo esc_html( $destiny_blocks_item['name'] ); ?></a></strong>
							<?php else : ?>
								<strong class="db-event"><?php echo esc_html( $destiny_blocks_item['name'] ); ?></strong>
							<?php endif; ?>
							<span class="db-when"><?php echo esc_html( $destiny_blocks_item['time'] ); ?></span>
							<span><?php echo esc_html( $destiny_blocks_item['place'] ); ?></span>
						</li>
					<?php endforeach; ?>
				</ul>
			</div>
		<?php endforeach; ?>
	</div>
</div>
