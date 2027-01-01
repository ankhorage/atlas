import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { afterEach, assert, beforeEach, describe, it } from '@artiphishle/testosterone';

import { executeAtlasCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeAtlasCapabilityAsync';
import { resolveAtlasBindingContext } from '@/features/workspace/adapters/inbound/react/resolveAtlasBindingContext';

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

describe('[executeAtlasCapabilityAsync]', () => {
  let prompts: string[] = [];

  beforeEach(() => {
    prompts = [];
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        clearTimeout,
        confirm: () => true,
        history: { pushState: () => undefined, replaceState: () => undefined },
        localStorage: createStorage(),
        location: { search: '' },
        prompt: () => prompts.shift() ?? null,
        sessionStorage: createStorage(),
        setTimeout,
      },
    });
    globalThis.fetch = Object.assign(
      (input: Request | string | URL) =>
        Promise.resolve(
          Response.json(
            new Request(new URL(input.toString(), 'http://atlas.local')).url.includes('branches')
              ? { branches: ['trunk'], repository: { defaultBranch: 'trunk' } }
              : { owner: 'ankhorage', repositories: [REPOSITORY] }
          )
        ),
      { preconnect: originalFetch.preconnect }
    );
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) Reflect.deleteProperty(globalThis, 'window');
    else Object.defineProperty(globalThis, 'window', originalWindow);
  });

  it('initializes default branches and publishes the selection once they are known', async () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();
    await runAsync(stateAdapter, 'repository.initializeDefaultBranches');
    await runAsync(stateAdapter, 'repository.publishSelection');

    void stateAdapter.set('repositorySource.owner', 'ankhorage');
    void stateAdapter.set('repositorySource.repositories', [REPOSITORY]);
    void stateAdapter.set('repositorySource.selectionDefault', true);
    await settleAsync();

    assert.deepEqual(read(stateAdapter, 'repositorySelection'), {
      branchSelections: { atlas: 'trunk' },
      selectedIds: ['atlas'],
      source: 'ankhorage',
      supersede: false,
    });
  });

  it('saves the current selection, restores it on open, and deletes it', async () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();
    await runAsync(stateAdapter, 'savedWorkspaces.load');
    void stateAdapter.set('repositorySource.owner', 'ankhorage');
    void stateAdapter.set('repositorySource.repositories', [REPOSITORY]);
    void stateAdapter.set('repositorySource.selectionDefault', true);
    prompts = ['Team'];

    await runAsync(stateAdapter, 'savedWorkspaces.save');
    void stateAdapter.set('repositorySource.repositories', []);
    await runAsync(stateAdapter, 'savedWorkspaces.open', { id: 'team' });
    await settleAsync();

    assert.deepEqual(read(stateAdapter, 'savedWorkspaces.options'), [
      { label: 'Unsaved workspace', value: '' },
      { label: 'Team', value: 'team' },
    ]);
    assert.equal(read(stateAdapter, 'savedWorkspaces.activeId'), 'team');
    assert.equal(resolveAtlasBindingContext(stateAdapter).triggerLabel, 'Repositories (1/1)');

    await runAsync(stateAdapter, 'savedWorkspaces.delete');
    assert.equal(resolveAtlasBindingContext(stateAdapter).noActiveWorkspace, true);
  });

  it('persists repository colors under the open workspace scope', async () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();
    await runAsync(stateAdapter, 'repository.persistColors');

    void stateAdapter.set('repositorySource.colors', {
      atlas: { defaultColor: '#000000', primaryColor: '#ff0000' },
    });
    await settleAsync();

    const stored = window.localStorage.getItem('atlas.workspace.default.repository-colors');
    assert.equal(stored, '{"atlas":"#FF0000"}');
  });

  it('offers only the account actions of the current session', () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();
    void stateAdapter.set('account.view', { status: 'anonymous' });

    assert.deepEqual(resolveAtlasBindingContext(stateAdapter).accountActions, [
      { id: 'sign-in', title: 'Sign in', variant: 'ghost' },
    ]);
  });
});

function runAsync(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  capability: `${string}.${string}`,
  input?: Record<string, string>
) {
  return executeAtlasCapabilityAsync({ capability, input }, stateAdapter);
}

function read(stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>, path: string) {
  const result = stateAdapter.get(path);
  return result.ok ? result.data : undefined;
}

function settleAsync() {
  return new Promise(resolve => setTimeout(resolve, 20));
}

function createStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    removeItem: (key: string) => values.delete(key),
    setItem: (key: string, value: string) => values.set(key, value),
  };
}

const REPOSITORY = {
  id: 'atlas',
  name: 'atlas',
  owner: 'ankhorage',
  url: 'https://github.com/ankhorage/atlas',
  visibility: 'public',
};
