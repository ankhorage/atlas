import { parseAppManifest } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { assert, describe, it, render } from '@artiphishle/testosterone';
import React from 'react';

import { ZoraRuntimeProvider } from '@/features/theme/adapters/inbound/react/ZoraRuntimeProvider';
import { RepositorySourceColorPicker } from '@/features/workspace/adapters/inbound/react/RepositorySourceColorPickers';
import appManifest from '../../../../ankh.config.json';

describe('[RepositorySourceColorPicker]', () => {
  it('opens the wheel without looping Runtime updates', async () => {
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
      <ZoraRuntimeProvider
        initialMode={parsed.manifest.activeThemeMode ?? 'light'}
        themeConfig={parsed.manifest.themes[parsed.manifest.activeThemeId]}
      >
        <RepositorySourceColorPicker
          repositoryId="atlas"
          repositoryLabel="ankhorage/atlas"
          stateAdapter={stateAdapter}
        />
      </ZoraRuntimeProvider>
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
