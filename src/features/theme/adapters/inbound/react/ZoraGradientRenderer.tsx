'use client';

import type React from 'react';

import type { GradientRenderer } from '@ankhorage/zora/web/gradient-renderer-provider';

type GradientRendererProps = React.ComponentProps<GradientRenderer>;
type GradientPoint = NonNullable<GradientRendererProps['end']>;

/*** Renders ZORA gradients with the browser's native linear-gradient implementation. */
export function ZoraGradientRenderer({
  children,
  colors,
  end,
  locations,
  start,
  style,
}: GradientRendererProps) {
  const layout = resolveGradientLayout(style);
  return (
    <div
      style={{
        backgroundImage: createGradientBackground(colors, end, locations, start),
        display: 'flex',
        flex: layout.flex ?? undefined,
        height: resolveCssLength(layout.height),
        minHeight: resolveCssLength(layout.minHeight),
        minWidth: resolveCssLength(layout.minWidth),
        width: resolveCssLength(layout.width),
      }}
    >
      {children}
    </div>
  );
}

/*** Flattens the browser-relevant ZORA layout props without importing a native runtime. */
function resolveGradientLayout(style: unknown): GradientLayout {
  if (Array.isArray(style)) {
    const entries: readonly unknown[] = style;
    return entries.reduce<GradientLayout>(
      (layout, entry) => ({ ...layout, ...resolveGradientLayout(entry) }),
      EMPTY_GRADIENT_LAYOUT
    );
  }
  return isGradientLayout(style) ? style : {};
}

/*** Narrows the renderer style surface to the layout dimensions supported by browser CSS. */
function isGradientLayout(value: unknown): value is GradientLayout {
  return typeof value === 'object' && value !== null;
}

/*** Keeps only browser-compatible scalar lengths from React Native layout styles. */
function resolveCssLength(value: unknown): number | string | undefined {
  return typeof value === 'number' || typeof value === 'string' ? value : undefined;
}

interface GradientLayout {
  readonly flex?: number;
  readonly height?: unknown;
  readonly minHeight?: unknown;
  readonly minWidth?: unknown;
  readonly width?: unknown;
}

const EMPTY_GRADIENT_LAYOUT: GradientLayout = {};

/*** Resolves the CSS direction and stop sequence for ZORA's normalized gradient points. */
function createGradientBackground(
  colors: GradientRendererProps['colors'],
  end: GradientPoint | undefined,
  locations: GradientRendererProps['locations'],
  start: GradientPoint | undefined
): string {
  const direction = createGradientDirection(end, start);
  const stops = colors.map((color, index) => {
    const location = locations?.at(index) ?? index / (colors.length - 1);
    return `${color} ${location * 100}%`;
  });
  return `linear-gradient(${direction}deg, ${stops.join(', ')})`;
}

/*** Converts ZORA's normalized start and end points into the CSS linear-gradient angle. */
function createGradientDirection(
  end: GradientPoint | undefined,
  start: GradientPoint | undefined
): number {
  const resolvedEnd = end ?? { x: 0, y: 1 };
  const resolvedStart = start ?? { x: 0, y: 0 };
  return (
    (Math.atan2(resolvedEnd.x - resolvedStart.x, resolvedStart.y - resolvedEnd.y) * 180) / Math.PI
  );
}
