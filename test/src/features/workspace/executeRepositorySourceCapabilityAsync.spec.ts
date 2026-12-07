import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { assert, describe, it } from '@artiphishle/testosterone';

import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';

describe('[repository source capability]', () => {
  it('preserves arbitrary owner text without validating it', async () => {
    const stateAdapter = createRuntimeMemoryStateAdapter({
      initialState: { repositorySource: { owner: 'owner-a' } },
    });

    for (const source of ['', '@', '@m', '@me']) {
      const result = await executeRepositorySourceCapabilityAsync(
        { capability: 'repository.ownerInput', input: { source } },
        stateAdapter
      );

      assert.deepEqual(result, { data: { owner: source }, ok: true });
    }
  });

  it('does not request discovery for invalid owner text', async () => {
    const originalFetch = globalThis.fetch;
    let requested = false;
    globalThis.fetch = Object.assign(async () => {
      requested = true;
      return Response.error();
    }, originalFetch);
    try {
      const result = await executeRepositorySourceCapabilityAsync(
        { capability: 'repository.discover', input: { source: '@m' } },
        createRuntimeMemoryStateAdapter({ initialState: { repositorySource: {} } })
      );

      assert.equal(result.ok, false);
      assert.equal(requested, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('retains the requested source alongside a successful discovery result', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = Object.assign(
      async () =>
        Response.json({
          owner: 'owner-a',
          repositories: [
            {
              id: 'owner-a-catalog',
              name: 'catalog',
              owner: 'owner-a',
              url: 'https://github.com/owner-a/catalog',
              visibility: 'public',
            },
          ],
        }),
      originalFetch
    );
    try {
      const stateAdapter = createRuntimeMemoryStateAdapter({
        initialState: { repositorySource: {} },
      });
      const result = await executeRepositorySourceCapabilityAsync(
        { capability: 'repository.discover', input: { source: 'owner-a' } },
        stateAdapter
      );

      assert.equal(result.ok, true);
      if (!result.ok) return;
      assert.equal(isRepositoryDiscoveryResult(result.data), true);
      if (!isRepositoryDiscoveryResult(result.data)) return;
      assert.deepEqual(result.data, {
        owner: { login: 'owner-a', type: 'user', url: 'https://github.com/owner-a' },
        repositories: [
          {
            id: 'owner-a-catalog',
            name: 'catalog',
            owner: 'owner-a',
            selected: false,
            url: 'https://github.com/owner-a/catalog',
            visibility: 'public',
          },
        ],
        repositoryOptions: [
          { label: 'owner-a/catalog', value: 'https://github.com/owner-a/catalog' },
        ],
        source: 'owner-a',
      });
      assert.equal(
        stateAdapter.set('repositorySource.repositories', result.data.repositories).ok,
        true
      );
      assert.deepEqual(stateAdapter.get('repositorySource.repositories'), {
        data: result.data.repositories,
        ok: true,
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

function isRepositoryDiscoveryResult(value: unknown): value is {
  readonly repositories: readonly {
    readonly id: string;
    readonly name: string;
    readonly owner: string;
    readonly selected: boolean;
    readonly url: string;
    readonly visibility: string;
  }[];
} {
  return (
    isRecord(value) &&
    Array.isArray(value.repositories) &&
    value.repositories.every(isRuntimeRepository)
  );
}

function isRuntimeRepository(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.owner === 'string' &&
    typeof value.selected === 'boolean' &&
    typeof value.url === 'string' &&
    typeof value.visibility === 'string'
  );
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
