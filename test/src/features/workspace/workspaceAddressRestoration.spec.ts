import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { after, assert, before, describe, it } from '@artiphishle/testosterone';

import { createWorkspaceLoadRoute } from '@/features/workspace/adapters/inbound/next/createWorkspaceLoadRoute';
import { openWorkspaceAnalysisSession } from '@/features/workspace/adapters/inbound/react/openWorkspaceAnalysisSession';
import { createWorkspaceBreadcrumbItems } from '@/features/workspace/application/use-cases/createWorkspaceBreadcrumbItems';
import { readWorkspaceRequest } from '@/features/workspace/application/use-cases/readWorkspaceRequest';
import { resolveBreadcrumbNavigationPath } from '@/features/workspace/application/use-cases/resolveBreadcrumbNavigationPath';

describe('[workspace address restoration]', () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const originalFetch = globalThis.fetch;

  before(() => {
    const values = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        clearTimeout,
        localStorage: {
          getItem: (key: string) => values.get(key) ?? null,
          setItem: (key: string, value: string) => values.set(key, value),
        },
        setTimeout,
      },
    });
  });

  after(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) Reflect.deleteProperty(globalThis, 'window');
    else Object.defineProperty(globalThis, 'window', originalWindow);
  });

  it('narrows a source to the requested repositories unless it already selects', () => {
    assert.deepEqual(readWorkspaceRequest({ repositories: 'b,a', source: 'ankhorage' }), {
      loadSource: 'ankhorage|include=b,a',
      repositoryIds: ['a', 'b'],
      source: 'ankhorage',
    });
    assert.equal(
      readWorkspaceRequest({ repositories: 'a', source: 'ankhorage|exclude=b' }).loadSource,
      'ankhorage|exclude=b'
    );
    assert.equal(readWorkspaceRequest({ example: 'java' }).loadSource, 'example:java');
  });

  it('serves the workspace of the requested address without caching it', async () => {
    const requested: (string | undefined)[] = [];
    const GET = createWorkspaceLoadRoute(source => {
      requested.push(source);
      return Promise.resolve({ projectName: 'atlas', workspace: { error: 'none', ok: false } });
    });
    const response = await GET(
      new Request('http://atlas.local/api/workspace/load?source=one%2Ctwo')
    );

    assert.deepEqual(requested, ['one,two']);
    assert.equal(response.headers.get('cache-control'), 'private, no-store');
  });

  it('restores several sources into the shared analysis and picker state', async () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();
    const source = 'https://github.com/ankhorage/atlas,ankhorage';
    globalThis.fetch = (() =>
      Promise.resolve(
        Response.json({
          currentSource: source,
          projectName: 'Workspace',
          repositories: [
            {
              id: 'atlas',
              name: 'atlas',
              owner: 'ankhorage',
              selected: true,
              url: 'https://github.com/ankhorage/atlas',
              visibility: 'public',
            },
          ],
          workspace: { error: 'No graph.', ok: false },
        })
      )) as unknown as typeof fetch;

    const loaded = await openWorkspaceAnalysisSession(stateAdapter).loadAsync({
      repositoryIds: [],
      source,
    });

    assert.equal(loaded, true);
    assert.deepEqual(stateAdapter.get('workspaceAnalysis.currentSource'), {
      data: source,
      ok: true,
    });
    assert.deepEqual(stateAdapter.get('repositorySource.owner'), { data: source, ok: true });
  });

  it('round-trips a package breadcrumb to the scope it opens', () => {
    const items = createWorkspaceBreadcrumbItems('src.features', 'atlas', []);

    assert.deepEqual(
      items.map(item => item.label),
      ['atlas', 'src', 'features']
    );
    assert.equal(resolveBreadcrumbNavigationPath(items[2].id), 'src.features');
    assert.equal(resolveBreadcrumbNavigationPath(items[0].id), '');
  });
});
