<?php
/**
 * A semantic comparison table with a compact, script-free disclosure view.
 *
 * @package Destiny_Blocks
 */

defined( 'ABSPATH' ) || exit;

$destiny_blocks_text = static function ( $value ) {
	return is_string( $value ) || is_numeric( $value ) ? trim( (string) $value ) : '';
};

$destiny_blocks_headers = array_map( $destiny_blocks_text, array_values( $attributes['headers'] ) );
$destiny_blocks_rows    = array_values( array_filter( $attributes['rows'], 'is_array' ) );
if ( ! $destiny_blocks_headers || ! $destiny_blocks_rows ) {
	return;
}
foreach ( $destiny_blocks_rows as $destiny_blocks_i => $destiny_blocks_row ) {
	$destiny_blocks_rows[ $destiny_blocks_i ] = array_map( $destiny_blocks_text, array_values( $destiny_blocks_row ) );
}
$destiny_blocks_row_heads = $attributes['rowHeaders'] && count( $destiny_blocks_headers ) > 1;
$destiny_blocks_columns   = 'columns' === $attributes['mobile'];
$destiny_blocks_cards     = 'scroll' !== $attributes['mobile'] && count( $destiny_blocks_headers ) > 1;
$destiny_blocks_caption   = trim( $attributes['caption'] );
$destiny_blocks_style     = '';
foreach (
	array(
		'headBackground' => 'head-background',
		'headColor'      => 'head-color',
		'rowBackground'  => 'row-background',
		'rowColor'       => 'row-color',
	) as $destiny_blocks_key => $destiny_blocks_property
) {
	// Resolve palette choices using the current theme's variable, including editor style variations.
	$destiny_blocks_value = $attributes[ $destiny_blocks_key ];
	$destiny_blocks_color = preg_match( '/^var:preset\|color\|([a-z0-9-]+)$/D', $destiny_blocks_value, $destiny_blocks_match )
		? 'var(--wp--preset--color--' . $destiny_blocks_match[1] . ')'
		: sanitize_hex_color( $destiny_blocks_value );
	if ( $destiny_blocks_color ) {
		$destiny_blocks_style .= '--db-' . $destiny_blocks_property . ':' . $destiny_blocks_color . ';';
	}
}
$destiny_blocks_wrapper = get_block_wrapper_attributes(
	array(
		'class' => 'db-table' . ( $destiny_blocks_cards ? ' db-table--' . absint( $attributes['breakpoint'] ) : '' ),
		'style' => $destiny_blocks_style,
	)
);
$destiny_blocks_cell    = static function ( $r, $c ) use ( $attributes, $destiny_blocks_rows ) {
	$value = $destiny_blocks_rows[ $r ][ $c ] ?? '';
	$link  = $attributes['links'][ "$r:$c" ] ?? array();
	$url   = is_string( $link['url'] ?? null ) ? esc_url_raw( $link['url'], array( 'https', 'http', 'mailto', 'tel' ) ) : '';
	if ( '' === $url || '' === $value ) {
		echo esc_html( $value );
		return;
	}
	?>
	<a href="<?php echo esc_url( $url ); ?>"<?php echo ! empty( $link['newTab'] ) ? ' target="_blank" rel="noopener noreferrer"' : ''; ?>><?php echo esc_html( $value ); ?></a>
	<?php
};
$destiny_blocks_row_label = static function ( $r ) use ( $destiny_blocks_rows, $destiny_blocks_row_heads ) {
	if ( $destiny_blocks_row_heads && '' !== ( $destiny_blocks_rows[ $r ][0] ?? '' ) ) {
		return $destiny_blocks_rows[ $r ][0];
	}
	/* translators: %d is the row number in a table without row headers. */
	return sprintf( __( 'Row %d', 'destiny-blocks' ), $r + 1 );
};
$destiny_blocks_col_label = static function ( $c ) use ( $destiny_blocks_headers ) {
	if ( '' !== $destiny_blocks_headers[ $c ] ) {
		return $destiny_blocks_headers[ $c ];
	}
	/* translators: %d is the column number of an untitled column. */
	return sprintf( __( 'Column %d', 'destiny-blocks' ), $c + 1 );
};
$destiny_blocks_title     = $destiny_blocks_caption ? $destiny_blocks_caption : implode( ', ', array_filter( $destiny_blocks_headers ) );
?>
<div <?php echo $destiny_blocks_wrapper; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Core escapes the attributes. ?>>
	<div class="db-table__wide" role="region" aria-label="<?php echo esc_attr( $destiny_blocks_title ? $destiny_blocks_title : __( 'Table', 'destiny-blocks' ) ); ?>" tabindex="0">
		<table>
			<?php if ( '' !== $destiny_blocks_caption ) : ?>
				<caption><?php echo esc_html( $destiny_blocks_caption ); ?></caption>
			<?php endif; ?>
			<thead>
				<tr>
					<?php foreach ( $destiny_blocks_headers as $destiny_blocks_c => $destiny_blocks_name ) : ?>
						<th scope="col"><?php echo esc_html( $destiny_blocks_col_label( $destiny_blocks_c ) ); ?></th>
					<?php endforeach; ?>
				</tr>
			</thead>
			<tbody>
				<?php foreach ( $destiny_blocks_rows as $destiny_blocks_r => $destiny_blocks_row ) : ?>
					<tr>
						<?php foreach ( $destiny_blocks_headers as $destiny_blocks_c => $destiny_blocks_name ) : ?>
							<?php if ( $destiny_blocks_row_heads && 0 === $destiny_blocks_c ) : ?>
								<th scope="row"><?php $destiny_blocks_cell( $destiny_blocks_r, $destiny_blocks_c ); ?></th>
							<?php else : ?>
								<td><?php $destiny_blocks_cell( $destiny_blocks_r, $destiny_blocks_c ); ?></td>
							<?php endif; ?>
						<?php endforeach; ?>
					</tr>
				<?php endforeach; ?>
			</tbody>
		</table>
	</div>
	<?php
	if ( $destiny_blocks_cards ) :
		$destiny_blocks_first = $destiny_blocks_row_heads ? 1 : 0;
		$destiny_blocks_start = $destiny_blocks_columns ? $destiny_blocks_first : 0;
		$destiny_blocks_count = count( $destiny_blocks_columns ? $destiny_blocks_headers : $destiny_blocks_rows );
		?>
		<div class="db-table__cards">
			<?php if ( '' !== $destiny_blocks_caption ) : ?>
				<p class="db-table__caption"><?php echo esc_html( $destiny_blocks_caption ); ?></p>
			<?php endif; ?>
			<?php for ( $destiny_blocks_i = $destiny_blocks_start; $destiny_blocks_i < $destiny_blocks_count; ++$destiny_blocks_i ) : ?>
				<details <?php echo $attributes['firstOpen'] && $destiny_blocks_i === $destiny_blocks_start ? 'open' : ''; ?>>
					<summary><?php echo esc_html( $destiny_blocks_columns ? $destiny_blocks_col_label( $destiny_blocks_i ) : $destiny_blocks_row_label( $destiny_blocks_i ) ); ?></summary>
					<dl>
						<?php if ( $destiny_blocks_columns ) : ?>
							<?php foreach ( $destiny_blocks_rows as $destiny_blocks_r => $destiny_blocks_row ) : ?>
								<dt>
									<?php
									if ( $destiny_blocks_row_heads && ! empty( $attributes['links'][ "$destiny_blocks_r:0" ] ) ) {
										$destiny_blocks_cell( $destiny_blocks_r, 0 );
									} else {
										echo esc_html( $destiny_blocks_row_label( $destiny_blocks_r ) );
									}
									?>
								</dt>
								<dd><?php $destiny_blocks_cell( $destiny_blocks_r, $destiny_blocks_i ); ?></dd>
							<?php endforeach; ?>
						<?php else : ?>
							<?php foreach ( $destiny_blocks_headers as $destiny_blocks_c => $destiny_blocks_name ) : ?>
								<?php
								if ( 0 === $destiny_blocks_c && $destiny_blocks_row_heads && empty( $attributes['links'][ "$destiny_blocks_i:0" ] ) ) {
									continue;
								}
								?>
								<dt><?php echo esc_html( $destiny_blocks_col_label( $destiny_blocks_c ) ); ?></dt>
								<dd><?php $destiny_blocks_cell( $destiny_blocks_i, $destiny_blocks_c ); ?></dd>
							<?php endforeach; ?>
						<?php endif; ?>
					</dl>
				</details>
			<?php endfor; ?>
		</div>
	<?php endif; ?>
</div>
