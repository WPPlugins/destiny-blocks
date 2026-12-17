<?php
/**
 * Accessible image list. A row is either a disclosure, a link, or plain text.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

$destiny_blocks_rows = array_filter(
	$attributes['items'],
	static function ( $row ) {
		return is_array( $row ) && isset( $row['name'] ) && is_string( $row['name'] ) && '' !== trim( $row['name'] );
	}
);
if ( ! $destiny_blocks_rows ) {
	return;
}

$destiny_blocks_style = sprintf(
	'--db-size:%dpx;--db-tilt:%ddeg;--db-speed:%dms;',
	min( 340, max( 120, (int) $attributes['imageSize'] ) ),
	min( 15, max( -15, (int) $attributes['tilt'] ) ),
	min( 600, max( 0, (int) $attributes['duration'] ) )
);
$destiny_blocks_class = 'db-reveal';
if ( ! empty( $attributes['showDividers'] ) ) {
	$destiny_blocks_class .= ' db-lines';
}
if ( 'stacked' === $attributes['mobileLayout'] ) {
	$destiny_blocks_class .= ' db-stacked';
}

$destiny_blocks_wrapper = get_block_wrapper_attributes(
	array(
		'class' => $destiny_blocks_class,
		'style' => $destiny_blocks_style,
	)
);
?>
<div <?php echo $destiny_blocks_wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core escapes each attribute in get_block_wrapper_attributes(). ?>>
	<ul class="db-list" role="list">
		<?php
		foreach ( $destiny_blocks_rows as $destiny_blocks_row ) :
			$destiny_blocks_text = static function ( $key ) use ( $destiny_blocks_row ) {
				return isset( $destiny_blocks_row[ $key ] ) && is_string( $destiny_blocks_row[ $key ] ) ? trim( $destiny_blocks_row[ $key ] ) : '';
			};
			$destiny_blocks_name = $destiny_blocks_text( 'name' );
			$destiny_blocks_desc = $destiny_blocks_text( 'description' );
			$destiny_blocks_link = esc_url_raw( $destiny_blocks_text( 'url' ), array( 'http', 'https' ) );
			$destiny_blocks_cta  = $destiny_blocks_desc && $destiny_blocks_link ? $destiny_blocks_text( 'buttonLabel' ) : '';
			$destiny_blocks_id   = absint( $destiny_blocks_row['imageId'] ?? 0 );
			$destiny_blocks_src  = wp_get_attachment_image_url( $destiny_blocks_id, 'medium_large' );
			if ( ! $destiny_blocks_src ) {
				$destiny_blocks_src = esc_url_raw( $destiny_blocks_text( 'imageUrl' ), array( 'http', 'https' ) );
			}
			$destiny_blocks_interactive = $destiny_blocks_desc || $destiny_blocks_link;
			?>
			<li class="db-row<?php echo $destiny_blocks_cta ? ' db-row--action' : ''; ?>">
				<?php if ( $destiny_blocks_desc ) : ?>
					<details><summary class="db-entry">
				<?php elseif ( $destiny_blocks_link ) : ?>
					<a class="db-entry" href="<?php echo esc_url( $destiny_blocks_link ); ?>">
				<?php elseif ( $destiny_blocks_src ) : ?>
					<div class="db-entry db-entry--preview" tabindex="0">
				<?php else : ?>
					<div class="db-entry">
				<?php endif; ?>
						<span class="db-name"><?php echo esc_html( $destiny_blocks_name ); ?></span>
						<?php if ( $destiny_blocks_src ) : ?>
							<img class="db-portrait" src="<?php echo esc_url( $destiny_blocks_src ); ?>" alt="<?php echo esc_attr( $destiny_blocks_text( 'alt' ) ); ?>" width="320" height="320" loading="lazy" decoding="async">
						<?php endif; ?>
						<span class="db-meta"><?php echo esc_html( $destiny_blocks_text( 'meta' ) ); ?></span>
						<?php if ( $destiny_blocks_interactive ) : ?>
							<svg class="db-mark" aria-hidden="true" focusable="false" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.7">
								<?php if ( $destiny_blocks_desc ) : ?>
									<path d="M3 16h26M16 3v26"/>
								<?php else : ?>
									<path d="M5 27 26 6M5 6h21v21"/>
								<?php endif; ?>
							</svg>
						<?php endif; ?>
				<?php if ( $destiny_blocks_desc ) : ?>
					</summary>
					<div class="db-bio">
						<p><?php echo esc_html( $destiny_blocks_desc ); ?></p>
						<?php if ( $destiny_blocks_link && ! $destiny_blocks_cta ) : ?>
							<p><a href="<?php echo esc_url( $destiny_blocks_link ); ?>"><?php echo esc_html( $destiny_blocks_name ); ?></a></p>
						<?php endif; ?>
					</div>
					</details>
					<?php if ( $destiny_blocks_cta ) : ?>
						<div class="db-action-wrap">
							<a class="wp-element-button db-action" href="<?php echo esc_url( $destiny_blocks_link ); ?>" aria-label="<?php echo esc_attr( $destiny_blocks_cta . ' — ' . $destiny_blocks_name ); ?>"><?php echo esc_html( $destiny_blocks_cta ); ?></a>
						</div>
					<?php endif; ?>
				<?php elseif ( $destiny_blocks_link ) : ?>
					</a>
				<?php else : ?>
					</div>
				<?php endif; ?>
			</li>
		<?php endforeach; ?>
	</ul>
</div>
