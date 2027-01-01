import { parseAppManifest } from '@ankhorage/contracts';
import { assert, describe, it, render } from '@artiphishle/testosterone';
import React from 'react';

import { ZoraRuntimeProvider } from '@/features/theme/adapters/inbound/react/ZoraRuntimeProvider';
import { WorkspaceView } from '@/features/workspace/adapters/inbound/react/WorkspaceView';
import appManifest from '../../../../ankh.config.json';

describe('[WorkspaceView]', () => {
  it('renders the Atlas brand without a Home action and keeps errors inside the ZORA app shell', () => {
    const parsed = parseAppManifest(appManifest);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const { container, unmount } = render(
      <ZoraRuntimeProvider
        initialMode={parsed.manifest.activeThemeMode ?? 'light'}
        themeConfig={parsed.manifest.themes[parsed.manifest.activeThemeId]}
      >
        <WorkspaceView
          projectName="Atlas"
          workspace={{ ok: false, error: 'Dependency analysis failed.' }}
        />
      </ZoraRuntimeProvider>
    );

    assert.equal(container.textContent?.includes('Atlas'), true);
    assert.equal(container.textContent?.includes('Home'), false);
    assert.equal(container.querySelector('[aria-label="Home"]') === null, true);
    assert.equal(container.textContent?.includes('Packages'), false);
    assert.equal(
      container
        .querySelector('[role="alert"]')
        ?.textContent?.includes('Dependency analysis failed.'),
      true
    );
    unmount();
  });

  it('reports selected, pending, successful, failed, and cancelled repositories without calling pending work failed', () => {
    const parsed = parseAppManifest(appManifest);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    const { container, unmount } = render(
      <ZoraRuntimeProvider
        initialMode={parsed.manifest.activeThemeMode ?? 'light'}
        themeConfig={parsed.manifest.themes[parsed.manifest.activeThemeId]}
      >
        <WorkspaceView
          projectName="GitHub workspace"
          repositoryStatuses={[
            status('loading'),
            status('successful'),
            status('failed'),
            status('cancelled'),
          ]}
          workspace={{ ok: false, error: 'Loading.' }}
        />
      </ZoraRuntimeProvider>
    );
    assert.equal(
      container.textContent?.includes(
        '3 of 4 analyzed · 1 pending · 1 successful · 1 failed · 1 cancelled'
      ),
      true
    );
    assert.equal(
      container.textContent?.includes('Sign in with GitHub to analyze many repositories'),
      true
    );
    const statusRegion = container.querySelector<HTMLElement>(
      '[aria-label="Repository loading status"]'
    );
    assert.equal(statusRegion?.style.position, 'absolute');
    assert.equal(statusRegion?.parentElement?.style.flex, '1 1 0%');
    assert.equal(container.textContent?.includes('3 of 4 repositories failed'), false);
    unmount();
  });
});

/** Build client-safe repository states covering every terminal and pending outcome. */
function status(status: 'cancelled' | 'failed' | 'loading' | 'successful') {
  return {
    repository: { id: status, name: status, owner: 'ankhorage' },
    status,
  };
}
