import { assert, describe, it } from '@artiphishle/testosterone';

import { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import { initializeRepositoryDefaultBranchesAsync } from '@/features/workspace/adapters/inbound/react/initializeRepositoryDefaultBranchesAsync';
import type { SettingsContextValue } from '@/types/settings';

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

const DEFAULTS: Readonly<Record<string, string>> = { R_a: 'trunk', R_b: 'main', R_c: 'develop' };

/*** Create the Runtime picker with the given repositories selected. */
function createRuntime(selectedIds: readonly string[]) {
  return createRepositorySourceRuntime({
    repositories: ['a', 'b', 'c'].map(name => ({
      id: `R_${name}`,
      name,
      owner: 'ankhorage',
      selected: selectedIds.includes(`R_${name}`),
      url: `https://github.com/ankhorage/${name}`,
      visibility: 'public',
    })),
    repositoryColorTones: [],
    settings: SETTINGS,
    source: 'ankhorage',
  });
}

/*** Serve each repository's own default branch and count the branch requests made. */
function installFetch(requested: string[], status = 200): () => void {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = Object.assign(
    async (input: string | URL | Request) => {
      const url = String(input);
      requested.push(url);
      if (status !== 200) return new Response(null, { status });
      const repositoryId = new URL(url, 'http://atlas.test').searchParams.get('repositoryId') ?? '';
      const defaultBranch = DEFAULTS[repositoryId];
      return Response.json({
        branches: [defaultBranch, 'dev'],
        repository: { defaultBranch },
      });
    },
    { preconnect: originalFetch.preconnect }
  );
  return () => {
    globalThis.fetch = originalFetch;
  };
}

describe('[repository default branches]', () => {
  it("initializes each selected repository's own default branch and preserves a chosen branch", async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested);
    try {
      const runtime = createRuntime(['R_a', 'R_b']);
      void runtime.stateAdapter.set(['repositorySource', 'branches', 'R_b', 'branch'], 'release');

      await initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);

      const selection = runtime.materializeSelection();
      assert.deepEqual(selection.branchSelections, { R_a: 'trunk', R_b: 'release' });
      assert.deepEqual(selection.defaultBranches, { R_a: 'trunk', R_b: 'main' });
      assert.equal(selection.pending, false);
      assert.equal(requested.length, 2);
      assert.deepEqual(runtime.stateAdapter.get('repositorySource.branches.R_a.options'), {
        data: [
          { label: 'trunk', value: 'trunk' },
          { label: 'dev', value: 'dev' },
        ],
        ok: true,
      });
    } finally {
      restoreFetch();
    }
  });

  it('discovers a repository only once however often the selection changes', async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested);
    try {
      const runtime = createRuntime(['R_a']);

      await Promise.all([
        initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter),
        initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter),
      ]);
      await initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);
      void runtime.stateAdapter.set('repositorySource.selectionDefault', true);
      await initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);

      assert.equal(requested.filter(url => url.includes('R_a')).length, 1);
      assert.equal(requested.length, 3);
      assert.deepEqual(runtime.materializeSelection().defaultBranches, {
        R_a: 'trunk',
        R_b: 'main',
        R_c: 'develop',
      });
    } finally {
      restoreFetch();
    }
  });

  it('shares one branch request between concurrent capability calls', async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested);
    try {
      const runtime = createRuntime(['R_a']);
      const input = { url: 'https://github.com/ankhorage/a' };

      const results = await Promise.all([
        executeRepositorySourceCapabilityAsync(
          { capability: 'repository.branches', input },
          runtime.stateAdapter
        ),
        executeRepositorySourceCapabilityAsync(
          { capability: 'repository.branches', input },
          runtime.stateAdapter
        ),
      ]);

      assert.equal(
        results.every(result => result.ok),
        true
      );
      assert.equal(requested.length, 1);
    } finally {
      restoreFetch();
    }
  });

  it("requests branches through each repository's own owner under a multi-owner source", async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested);
    try {
      const runtime = createRepositorySourceRuntime({
        repositories: [
          {
            id: 'R_a',
            name: 'a',
            owner: 'owner-a',
            selected: true,
            url: 'https://github.com/owner-a/a',
            visibility: 'public',
          },
          {
            id: 'R_b',
            name: 'b',
            owner: 'owner-b',
            selected: true,
            url: 'https://github.com/owner-b/b',
            visibility: 'public',
          },
        ],
        repositoryColorTones: [],
        settings: SETTINGS,
        source: 'owner-a,owner-b',
      });

      await initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);

      assert.deepEqual(
        requested.map(url => new URL(url, 'http://atlas.test').searchParams.get('source')).sort(),
        ['owner-a', 'owner-b']
      );
    } finally {
      restoreFetch();
    }
  });

  it('records a failed discovery once and lets the selection proceed on the repository default', async () => {
    const requested: string[] = [];
    const restoreFetch = installFetch(requested, 500);
    try {
      const runtime = createRuntime(['R_a']);
      void runtime.stateAdapter.set(['repositorySource', 'branches', 'R_a', 'branch'], 'dev');
      assert.equal(runtime.materializeSelection().pending, true);

      await initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);
      await initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);

      assert.equal(runtime.materializeSelection().pending, false);
      assert.deepEqual(runtime.materializeSelection().branchSelections, { R_a: 'dev' });
      assert.equal(requested.length, 1);
    } finally {
      restoreFetch();
    }
  });

  it('ignores a discovery that finishes after the repository was deselected', async () => {
    const restoreFetch = installFetch([]);
    try {
      const runtime = createRuntime(['R_a']);
      const pending = initializeRepositoryDefaultBranchesAsync(runtime.stateAdapter);
      void runtime.stateAdapter.set(['repositorySource', 'selectionOverrides', 'R_a'], false);
      await pending;

      assert.deepEqual(runtime.materializeSelection().defaultBranches, {});
      assert.deepEqual(runtime.stateAdapter.get('repositorySource.branches'), {
        data: {},
        ok: true,
      });
    } finally {
      restoreFetch();
    }
  });
});
