import { parseAppManifest } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter, ManifestProvider } from '@ankhorage/runtime';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';
import { assert, describe, it, render } from '@artiphishle/testosterone';
import React from 'react';

import { RepositorySourceColorPickerEntry } from '@/features/workspace/adapters/inbound/react/RepositorySourceColorPickerEntry';
import appManifest from '../../../../ankh.config.json';

describe('[RepositorySourceColorPickerEntry]', () => {
  it('opens the wheel from the application StateAdapter without a host gradient renderer', async () => {
    const parsed = parseAppManifest(appManifest);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const stateAdapter = createRuntimeMemoryStateAdapter({
      initialState: {
        repositorySource: {
          colorTones: [],
          colors: {
            atlas: {
              defaultColor: '#336699',
              dialogOpen: false,
              popoverOpen: false,
              primaryColor: '#336699',
              tone: 'jewel-on-neutral-light',
            },
          },
        },
      },
    });
    const { container, unmount } = render(
      <ZoraProvider
        mode={parsed.manifest.activeThemeMode ?? 'light'}
        themeConfig={{ ...parsed.manifest.themes[parsed.manifest.activeThemeId] }}
      >
        <ManifestProvider manifest={parsed.manifest} stateAdapter={stateAdapter}>
          <RepositorySourceColorPickerEntry
            repositoryId="atlas"
            repositoryLabel="ankhorage/atlas"
          />
        </ManifestProvider>
      </ZoraProvider>
    );
    const trigger = container.querySelector<HTMLButtonElement>(
      '[aria-label="Change color for ankhorage/atlas"]'
    );
    assert.equal(trigger !== null, true);
    await React.act(async () => trigger?.click());
    await React.act(async () => {
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    });
    assert.equal(
      document.body.querySelector('[data-testid="repository-color-picker-atlas"]') !== null,
      true
    );
    unmount();
  });
});
