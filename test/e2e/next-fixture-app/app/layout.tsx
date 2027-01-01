import '@/features/theme/adapters/inbound/react/globals.css';

import type { Metadata } from 'next';

import { parseAppManifest } from '@ankhorage/contracts';
import { ZoraWebStyleSheet } from '@ankhorage/zora/web/zora-web-style-sheet';

import appManifest from '@/../ankh.config.json';
import { ZoraRuntimeProvider } from '@/features/theme/adapters/inbound/react/ZoraRuntimeProvider';

export const metadata: Metadata = { title: 'Atlas component acceptance' };

/***
 * Renders the component acceptance pages under the application's theme runtime. The application itself
 * is served from `public`.
 */
export default function FixtureLayout({ children }: { readonly children: React.ReactNode }) {
  const parsed = parseAppManifest(appManifest);
  if (!parsed.ok) throw new Error(parsed.message);
  const { manifest } = parsed;

  return (
    <html lang="en">
      <body>
        <ZoraRuntimeProvider
          initialMode={manifest.activeThemeMode ?? 'light'}
          themeConfig={manifest.themes[manifest.activeThemeId]}
        >
          {children}
        </ZoraRuntimeProvider>
        <ZoraWebStyleSheet />
      </body>
    </html>
  );
}
