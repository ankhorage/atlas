import { assert, describe, it } from '@artiphishle/testosterone';

import { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { createWorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/createWorkspaceOpenDetail';
import { restoreSavedWorkspaceAsync } from '@/features/workspace/adapters/inbound/react/restoreSavedWorkspaceAsync';
import type { SettingsContextValue } from '@/types/settings';
import type { WorkspaceDefinition } from '@/types/workspace';

const SETTINGS: SettingsContextValue = {
  cytoscapeLayout: 'breadthfirst',
  cytoscapeLayoutSpacing: 80,
  dependencyPackagePrefix: '',
  enabledDependencyKinds: new Set(),
  maxSubPackageDepth: 3,
  repositoryColors: {},
  setCytoscapeLayout: () => undefined,
  setCytoscapeLayoutSpacing: () => undefined,
  setDependencyPackagePrefix: () => undefined,
  setMaxSubPackageDepth: () => undefined,
  setRepositoryColor: () => undefined,
  setSubPackageDepth: () => undefined,
  showCompoundNodes: true,
  showVendorPackages: false,
  subPackageDepth: 2,
  toggleDependencyKind: () => undefined,
  toggleShowCompoundNodes: () => undefined,
  toggleShowVendorPackages: () => undefined,
};

const INVENTORY = {
  owner: 'ankhorage',
  repositories: ['a', 'b', 'c'].map(name => ({
    id: `R_${name}`,
    name,
    owner: 'ankhorage',
    url: `https://github.com/ankhorage/${name}`,
    visibility: 'public',
  })),
};

const WORKSPACE: WorkspaceDefinition = {
  version: 1,
  id: 'saved',
  name: 'Saved',
  sources: [{ kind: 'github-owner', owner: 'ankhorage', excludedRepositoryIds: ['R_b'] }],
  settings: {
    dependencyKinds: ['runtime'],
    dependencyPrefix: '@ankhorage/',
    layout: 'breadthfirst',
    repositoryColors: { R_a: '#112233' },
    showCompoundNodes: true,
    showVendorPackages: false,
    spacing: 80,
    subPackageDepth: 2,
  },
  branchSelections: { R_a: 'dev', R_b: 'legacy' },
};

/*** Create the Runtime picker as it exists before another saved workspace is opened. */
function createPreviousRuntime() {
  return createRepositorySourceRuntime({
    repositories: [],
    repositoryColorTones: [],
    settings: SETTINGS,
    source: 'previous-owner',
  });
}

/*** Serve the credential-free inventory and branch routes the Runtime capabilities call. */
function installFetch(requested: string[], onInventory?: () => void): () => void {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = Object.assign(
    async (input: string | URL | Request) => {
      const url = String(input);
      requested.push(url);
      if (url.includes('/api/workspace/inventory')) {
        onInventory?.();
        return Response.json(INVENTORY);
      }
      return Response.json({
        branches: ['main', 'dev'],
        repository: { defaultBranch: 'main' },
      });
    },
    { preconnect: originalFetch.preconnect }
  );
  return () => {
    globalThis.fetch = originalFetch;
  };
}

describe('[restoreSavedWorkspaceAsync]', () => {
  it('restores owner, inventory, exclusions, branches, and colors into the shared Runtime state', async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested);
    try {
      const runtime = createPreviousRuntime();
      let restoredCount = 0;

      const restored = await restoreSavedWorkspaceAsync({
        detail: createWorkspaceOpenDetail(WORKSPACE),
        onRestored: () => {
          restoredCount += 1;
        },
        runtime,
        signal: new AbortController().signal,
      });

      assert.equal(restored, true);
      assert.equal(restoredCount, 1);
      const selection = runtime.materializeSelection();
      assert.equal(selection.source, 'ankhorage');
      assert.deepEqual(selection.selectedIds, ['R_a', 'R_c']);
      assert.deepEqual(selection.branchSelections, { R_a: 'dev' });
      assert.equal(selection.repositories.length, 3);
      const colors = runtime.stateAdapter.get('repositorySource.colors');
      assert.equal(colors.ok, true);
      if (!colors.ok || typeof colors.data !== 'object' || colors.data === null) return;
      assert.equal(JSON.stringify(colors.data).includes('#112233'), true);
      const branches = runtime.stateAdapter.get('repositorySource.branches');
      assert.deepEqual(branches, { data: { R_a: { branch: 'dev' } }, ok: true });
      // Branch choices and defaults are initialized from Runtime state, not by the restore itself.
      assert.equal(
        requested.some(url => url.includes('/api/workspace/branches')),
        false
      );
    } finally {
      restoreFetch();
    }
  });

  it('leaves the displayed workspace untouched when the activation was superseded during discovery', async () => {
    const controller = new AbortController();
    const restoreFetch = installFetch([], () => controller.abort());
    try {
      const runtime = createPreviousRuntime();
      let restoredCount = 0;

      const restored = await restoreSavedWorkspaceAsync({
        detail: createWorkspaceOpenDetail(WORKSPACE),
        onRestored: () => {
          restoredCount += 1;
        },
        runtime,
        signal: controller.signal,
      });

      assert.equal(restored, false);
      assert.equal(restoredCount, 0);
      assert.equal(runtime.materializeSelection().source, 'previous-owner');
    } finally {
      restoreFetch();
    }
  });

  it('does not discover sources the incremental analysis cannot represent', async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested);
    try {
      const runtime = createPreviousRuntime();

      const restored = await restoreSavedWorkspaceAsync({
        detail: { ...createWorkspaceOpenDetail(WORKSPACE), source: 'ankhorage,zora' },
        onRestored: () => undefined,
        runtime,
        signal: new AbortController().signal,
      });

      assert.equal(restored, false);
      assert.deepEqual(requested, []);
      assert.equal(runtime.materializeSelection().source, 'previous-owner');
    } finally {
      restoreFetch();
    }
  });
});
