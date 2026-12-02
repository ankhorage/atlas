'use client';

import type { ThemeConfig } from '@ankhorage/contracts';
import { GradientRendererProvider } from '@ankhorage/zora/web/gradient-renderer-provider';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';
import { useLayoutEffect } from 'react';

import { ZoraGradientRenderer } from './ZoraGradientRenderer';

/*** Installs the single ZORA theme runtime for the Atlas application. */
export function ZoraRuntimeProvider({ children, initialMode, themeConfig }: ZoraRuntimeProps) {
  useLayoutEffect(removeDuplicateReactNativeWebStyleSheet, []);
  return (
    <ZoraProvider initialMode={initialMode} themeConfig={{ ...themeConfig }}>
      <GradientRendererProvider renderer={ZoraGradientRenderer}>
        {children}
      </GradientRendererProvider>
    </ZoraProvider>
  );
}

/*** Keep the SSR stylesheet while removing the duplicate React Native Web hydration insertion. */
function removeDuplicateReactNativeWebStyleSheet(): void {
  const styleSheets = document.querySelectorAll('style#react-native-stylesheet');
  for (const styleSheet of [...styleSheets].slice(0, -1)) styleSheet.remove();
}

interface ZoraRuntimeProps {
  readonly children: React.ReactNode;
  readonly initialMode: 'dark' | 'light';
  readonly themeConfig: ThemeConfig;
}
