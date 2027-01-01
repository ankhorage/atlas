import { parseAppManifest } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter, ManifestProvider } from '@ankhorage/runtime';
import { ZoraProvider } from '@ankhorage/zora/web/runtime';
import { assert, describe, it, render } from '@artiphishle/testosterone';
import React from 'react';

import { WorkspacePanelsEntry } from '@/features/workspace/adapters/inbound/react/WorkspacePanelsEntry';
import appManifest from '../../../../ankh.config.json';

describe('[WorkspacePanelsEntry]', () => {
  it('follows the shared workspace from its loading state', async () => {
    const parsed = parseAppManifest(appManifest);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const stateAdapter = createRuntimeMemoryStateAdapter({
      initialState: { workspaceAnalysis: { loading: true } },
    });
    const { container, unmount } = render(
      <ZoraProvider
        mode={parsed.manifest.activeThemeMode ?? 'light'}
        themeConfig={{ ...parsed.manifest.themes[parsed.manifest.activeThemeId] }}
      >
        <ManifestProvider manifest={parsed.manifest} stateAdapter={stateAdapter}>
          <WorkspacePanelsEntry />
        </ManifestProvider>
      </ZoraProvider>
    );
    const loader = () => container.querySelector('[data-testid="loader"]');
    assert.equal(loader() !== null, true);
    await React.act(async () => {
      await stateAdapter.set('workspaceAnalysis', {
        loading: false,
        live: {
          projectName: 'atlas',
          selectionRequired: true,
          workspace: { error: 'Choose one or more repositories to inspect.', ok: false },
        },
      });
    });
    assert.equal(loader(), null);
    unmount();
  });
});
