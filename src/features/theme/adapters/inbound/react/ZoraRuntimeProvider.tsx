'use client';

import type { ThemeConfig } from '@ankhorage/contracts';
import { GradientRendererProvider } from '@ankhorage/zora/web/gradient-renderer-provider';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';
import { ZoraWebStyleSheet } from '@ankhorage/zora/web/zora-web-style-sheet';

import { ZoraGradientRenderer } from './ZoraGradientRenderer';

/*** Installs the single ZORA theme runtime for the Atlas application. */
export function ZoraRuntimeProvider({ children, initialMode, themeConfig }: ZoraRuntimeProps) {
  return (
    <ZoraProvider initialMode={initialMode} themeConfig={{ ...themeConfig }}>
      <GradientRendererProvider renderer={ZoraGradientRenderer}>
        {children}
      </GradientRendererProvider>
      <ZoraWebStyleSheet />
    </ZoraProvider>
  );
}

interface ZoraRuntimeProps {
  readonly children: React.ReactNode;
  readonly initialMode: 'dark' | 'light';
  readonly themeConfig: ThemeConfig;
}
