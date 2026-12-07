import { assert, describe, it } from '@artiphishle/testosterone';

import { createBrowserWorkspaceSessionStore } from '@/features/workspace/adapters/outbound/browser/createBrowserWorkspaceSessionStore';

const SESSION = {
  branchSelections: { 'owner-a-shared': 'release' },
  excludedRepositoryIds: ['owner-a-catalog'],
  source: 'owner-a',
};

describe('[browser workspace session store]', () => {
  it('returns a saved selection once and then removes it', () => {
    const store = createBrowserWorkspaceSessionStore(createMemoryStorage());

    store.save(SESSION);

    assert.deepEqual(store.consume(), SESSION);
    assert.equal(store.consume(), undefined);
  });

  it('ignores malformed or credential-shaped selections', () => {
    for (const value of [
      'not json',
      '{"source":"owner-a"}',
      JSON.stringify({ ...SESSION, source: 'https://token@github.com/owner-a' }),
      JSON.stringify({ ...SESSION, excludedRepositoryIds: [1] }),
      JSON.stringify({ ...SESSION, branchSelections: { 'owner-a-shared': '' } }),
    ]) {
      const storage = createMemoryStorage();
      storage.setItem(STORAGE_KEY, value);

      assert.equal(createBrowserWorkspaceSessionStore(storage).consume(), undefined);
    }
  });

  it('does not throw when the browser store rejects the selection', () => {
    const storage = createMemoryStorage();
    storage.setItem = () => {
      throw new Error('quota');
    };

    createBrowserWorkspaceSessionStore(storage).save(SESSION);

    assert.equal(createBrowserWorkspaceSessionStore(storage).consume(), undefined);
  });
});

/*** Provides the minimal Storage behavior used by the session store. */
function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    clear: () => values.clear(),
    getItem: key => values.get(key) ?? null,
    key: index => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
    removeItem: key => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
}

const STORAGE_KEY = 'atlas.workspace-auth-redirect.v1';
