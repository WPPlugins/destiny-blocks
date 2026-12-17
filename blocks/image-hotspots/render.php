<?php
/**
 * An annotated image with a numbered key that works without scripting.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

$destiny_blocks_src = '';
if ( ! empty( $attributes['imageId'] ) ) {
	$destiny_blocks_src = wp_get_attachment_image_url( absint( $attributes['imageId'] ), 'full' );
}
if ( ! $destiny_blocks_src ) {
	$destiny_blocks_src = esc_url_raw( $attributes['imageUrl'], array( 'http', 'https' ) );
}

$destiny_blocks_points = array();
foreach ( $attributes['points'] as $destiny_blocks_point ) {
	if ( ! is_array( $destiny_blocks_point ) || ! isset( $destiny_blocks_point['label'] ) || ! is_string( $destiny_blocks_point['label'] ) || '' === trim( $destiny_blocks_point['label'] ) ) {
		continue;
	}
	foreach ( array( 'x', 'y' ) as $destiny_blocks_axis ) {
		$destiny_blocks_value                         = $destiny_blocks_point[ $destiny_blocks_axis ] ?? 50;
		$destiny_blocks_point[ $destiny_blocks_axis ] = is_numeric( $destiny_blocks_value ) ? min( 100, max( 0, (float) $destiny_blocks_value ) ) : 50;
	}
	$destiny_blocks_caption              = $destiny_blocks_point['description'] ?? '';
	$destiny_blocks_point['description'] = is_string( $destiny_blocks_caption ) ? trim( $destiny_blocks_caption ) : '';
	$destiny_blocks_points[]             = $destiny_blocks_point;
}

if ( ! $destiny_blocks_src && ! $destiny_blocks_points ) {
	return;
}

// Resolve named colours against the active palette. A missing preset reverts to theme defaults.
$destiny_blocks_marker = $attributes['markerColor'];
if ( preg_match( '/^var:preset\|color\|([a-z0-9_-]+)$/i', $destiny_blocks_marker, $destiny_blocks_matches ) ) {
	$destiny_blocks_palettes = wp_get_global_settings( array( 'color', 'palette' ) );
	$destiny_blocks_marker   = '';
	foreach ( array( 'custom', 'theme', 'default' ) as $destiny_blocks_origin ) {
		foreach ( $destiny_blocks_palettes[ $destiny_blocks_origin ] ?? array() as $destiny_blocks_swatch ) {
			if ( $destiny_blocks_matches[1] === $destiny_blocks_swatch['slug'] ) {
				$destiny_blocks_marker = $destiny_blocks_swatch['color'];
				break 2;
			}
		}
	}
}

$destiny_blocks_style = sprintf( '--db-marker-size:%dpx;', max( 32, min( 64, (int) $attributes['markerSize'] ) ) );
$destiny_blocks_color = sanitize_hex_color( $destiny_blocks_marker );
if ( $destiny_blocks_color ) {
	// Choose whichever of white or black has higher contrast against the marker.
	if ( 4 === strlen( $destiny_blocks_color ) ) {
		$destiny_blocks_color = preg_replace( '/([a-f0-9])/i', '$1$1', $destiny_blocks_color );
	}
	$destiny_blocks_light = 0;
	foreach ( array(
		1 => .2126,
		3 => .7152,
		5 => .0722,
	) as $destiny_blocks_offset => $destiny_blocks_ratio ) {
		$destiny_blocks_channel = hexdec( substr( $destiny_blocks_color, $destiny_blocks_offset, 2 ) ) / 255;
		$destiny_blocks_light  += $destiny_blocks_ratio * ( $destiny_blocks_channel <= .04045 ? $destiny_blocks_channel / 12.92 : ( ( $destiny_blocks_channel + .055 ) / 1.055 ) ** 2.4 );
	}
	$destiny_blocks_style .= sprintf( '--db-marker-color:%s;--db-marker-text:%s;', $destiny_blocks_color, $destiny_blocks_light > .1791287847 ? '#000' : '#fff' );
}
$destiny_blocks_mode    = in_array( $attributes['displayMode'], array( 'tooltips', 'both' ), true ) && $destiny_blocks_src ? $attributes['displayMode'] : 'accordion';
$destiny_blocks_tips    = 'accordion' !== $destiny_blocks_mode;
$destiny_blocks_wrapper = get_block_wrapper_attributes(
	array(
		'class'        => 'db-hotspots' . ( 'below' === $attributes['placement'] ? ' db-hotspots--below' : '' ),
		'style'        => $destiny_blocks_style,
		'data-display' => $destiny_blocks_mode,
	)
);
$destiny_blocks_group   = wp_unique_id( 'db-hotspots-' );
?>
<div <?php echo $destiny_blocks_wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core escapes each attribute in get_block_wrapper_attributes(). ?>>
	<div class="db-hotspots__layout">
		<?php if ( $destiny_blocks_src ) : ?>
			<div class="db-hotspots__image">
				<img src="<?php echo esc_url( $destiny_blocks_src ); ?>" alt="<?php echo esc_attr( $attributes['alt'] ); ?>" decoding="async">
				<?php
				foreach ( $destiny_blocks_points as $destiny_blocks_i => $destiny_blocks_point ) :
					$destiny_blocks_location = sprintf( '--db-x:%.2Fcqi;--db-y:%.2F%%;', $destiny_blocks_point['x'], $destiny_blocks_point['y'] );
					$destiny_blocks_number   = $destiny_blocks_i + 1;
					$destiny_blocks_target   = $destiny_blocks_group . '-' . $destiny_blocks_number;
					$destiny_blocks_details  = '' !== $destiny_blocks_point['description'] && 'tooltips' !== $destiny_blocks_mode;
					?>
					<div class="db-hotspots__position" style="<?php echo esc_attr( $destiny_blocks_location ); ?>">
						<?php if ( $destiny_blocks_details || $destiny_blocks_tips ) : ?>
							<button type="button" class="db-hotspots__pin" hidden
								<?php if ( $destiny_blocks_details ) : ?>
									aria-expanded="false" aria-controls="<?php echo esc_attr( $destiny_blocks_target ); ?>"
								<?php endif; ?>
								<?php if ( $destiny_blocks_tips && '' !== $destiny_blocks_point['description'] ) : ?>
									aria-describedby="<?php echo esc_attr( $destiny_blocks_target . '-description' ); ?>"
								<?php endif; ?>
								aria-label="<?php echo esc_attr( $destiny_blocks_number . '. ' . $destiny_blocks_point['label'] ); ?>"><?php echo (int) $destiny_blocks_number; ?></button>
						<?php endif; ?>
						<span class="db-hotspots__pin" aria-hidden="true"><?php echo (int) $destiny_blocks_number; ?></span>
						<?php if ( $destiny_blocks_tips ) : ?>
							<div class="db-hotspots__tip" role="tooltip" id="<?php echo esc_attr( $destiny_blocks_target . '-tip' ); ?>" hidden>
								<strong><?php echo esc_html( $destiny_blocks_point['label'] ); ?></strong>
								<?php if ( '' !== $destiny_blocks_point['description'] ) : ?>
									<p id="<?php echo esc_attr( $destiny_blocks_target . '-description' ); ?>"><?php echo esc_html( $destiny_blocks_point['description'] ); ?></p>
								<?php endif; ?>
							</div>
						<?php endif; ?>
					</div>
				<?php endforeach; ?>
			</div>
		<?php endif; ?>
		<?php if ( $destiny_blocks_points ) : ?>
			<ol class="db-hotspots__key" role="list">
				<?php
				foreach ( $destiny_blocks_points as $destiny_blocks_i => $destiny_blocks_point ) :
					$destiny_blocks_number = $destiny_blocks_i + 1;
					?>
					<li>
						<?php if ( '' !== $destiny_blocks_point['description'] ) : ?>
							<details name="<?php echo esc_attr( $destiny_blocks_group ); ?>" id="<?php echo esc_attr( $destiny_blocks_group . '-' . $destiny_blocks_number ); ?>">
								<summary><span class="db-hotspots__number"><?php echo (int) $destiny_blocks_number; ?></span><strong><?php echo esc_html( $destiny_blocks_point['label'] ); ?></strong></summary>
								<p><?php echo esc_html( $destiny_blocks_point['description'] ); ?></p>
							</details>
						<?php else : ?>
							<div class="db-hotspots__label"><span class="db-hotspots__number"><?php echo (int) $destiny_blocks_number; ?></span><strong><?php echo esc_html( $destiny_blocks_point['label'] ); ?></strong></div>
						<?php endif; ?>
					</li>
				<?php endforeach; ?>
			</ol>
			<div class="db-hotspots__notice" role="status"></div>
		<?php endif; ?>
	</div>
</div>
