'use client';

import type { ThemeConfig } from '@ankhorage/contracts';
import { GradientRendererProvider } from '@ankhorage/zora/web/gradient-renderer-provider';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';

import { ZoraGradientRenderer } from './ZoraGradientRenderer';

/*** Installs the single ZORA theme runtime and its host gradient renderer for the Atlas application. */
export function ZoraRuntimeProvider({ children, initialMode, themeConfig }: ZoraRuntimeProps) {
  return (
    // Surface renders overlay content (popovers, dialogs) beneath its theme provider, so the gradient
    // renderer must wrap ZoraProvider for overlay content such as the color picker to resolve it.
    <GradientRendererProvider renderer={ZoraGradientRenderer}>
      <ZoraProvider bottomSheet initialMode={initialMode} themeConfig={{ ...themeConfig }}>
        {children}
      </ZoraProvider>
    </GradientRendererProvider>
  );
}

interface ZoraRuntimeProps {
  readonly children: React.ReactNode;
  readonly initialMode: 'dark' | 'light';
  readonly themeConfig: ThemeConfig;
}
