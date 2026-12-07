import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { assert, describe, it } from '@artiphishle/testosterone';

import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';

describe('[repository source capability]', () => {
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
              selected: false,
              url: 'https://github.com/owner-a/catalog',
              visibility: 'public',
            },
          ],
        }),
      originalFetch
    );
    try {
      const result = await executeRepositorySourceCapabilityAsync(
        { capability: 'repository.discover', input: { source: 'owner-a' } },
        createRuntimeMemoryStateAdapter({ initialState: { repositorySource: {} } })
      );

      assert.equal(result.ok, true);
      if (!result.ok) return;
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
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
