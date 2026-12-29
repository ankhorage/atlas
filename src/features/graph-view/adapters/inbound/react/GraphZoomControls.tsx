'use client';
import type { ChangeEvent } from 'react';

import type { GraphViewController } from '@ankhorage/zora/web/graph-view';
import { IconButton } from '@ankhorage/zora/web/icon-button';
import { useZoraTheme } from '@ankhorage/zora/web/runtime';
import { Text } from '@ankhorage/zora/web/text';
import { View } from '@ankhorage/zora/web/view';

import styles from './GraphZoomControls.module.css';

const responsiveControlLayout = {
  p: { base: 8, md: 'm' },
  width: { base: '100%', md: undefined },
  wrap: { base: 'nowrap', md: 'wrap' },
} as const;

interface GraphZoomControlsProps {
  readonly controller: GraphViewController | null;
  readonly maxZoom: number;
  readonly minZoom: number;
  readonly zoom: number;
  readonly onFit: () => void;
}

/***
 * Renders graph zoom controls through ZORA except for the retained range slider.
 * The slider stays disabled until the GraphView controller can apply its input.
 */
export function GraphZoomControls({
  controller,
  maxZoom,
  minZoom,
  onFit,
  zoom,
}: GraphZoomControlsProps) {
  const { theme } = useZoraTheme();

  /*** Applies one slider zoom value through the GraphView controller. */
  const handleSliderChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (controller === null) return;
    const level = Number.parseFloat(event.target.value);
    controller.setZoom(Math.min(maxZoom, Math.max(minZoom, level)));
  };

  return (
    <View align="center" direction="row" gap="s" justify="center" {...responsiveControlLayout}>
      <Text variant="bodySmall">Zoom:</Text>
      <IconButton
        color="neutral"
        icon={{ name: 'scan-outline' }}
        label="Fit graph and optimize spacing for readability"
        size="s"
        variant="ghost"
        onPress={onFit}
      />
      <input
        aria-label="Zoom"
        className={styles.slider}
        disabled={controller === null}
        id="zoom"
        max={maxZoom}
        min={minZoom}
        step="any"
        style={{
          accentColor: theme.semantics.brand.base,
          cursor: controller === null ? 'default' : 'pointer',
        }}
        type="range"
        value={zoom}
        onChange={handleSliderChange}
      />
      <Text variant="caption">{(zoom * 100).toFixed(0)}%</Text>
    </View>
  );
}
