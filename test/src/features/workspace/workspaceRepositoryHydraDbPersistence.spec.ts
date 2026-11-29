import { resolve } from 'node:path';

import { assert, describe, it } from '@artiphishle/testosterone';
import type {
  GraphPersistenceOperation,
  GraphPersistencePort,
  GraphPersistenceResult,
  StoredGraph,
} from '@ankhorage/graph/persistence';
import type { GitHubRepositoryDiscoveryRepository } from '@ankhorage/repository/github';

import { createWorkspaceRepositoryRuntime } from '@/features/workspace/composition/createWorkspaceRepositoryRuntime';

describe('[workspace repository HydraDB persistence]', () => {
  it('restores an authorized immutable revision without materializing it again', async () => {
    const repository = fixtureRepository();
    const persistence = createSnapshotPersistence();
    let materializations = 0;
    const firstRuntime = createWorkspaceRepositoryRuntime({
      materializeAsync: async source => {
        if (source.kind !== 'github') throw new Error('Fixture requires a GitHub source.');
        materializations += 1;
        return fixtureSource(repository, source);
      },
      persistence,
      resolveRevisionAsync: async () => fixtureRevision(repository),
    });

    const stored = await firstRuntime.loadAsync({ repositories: [repository], source: 'owner' });
    assert.equal(stored.workspace.ok, true);
    assert.equal(materializations, 1);

    const restoredRuntime = createWorkspaceRepositoryRuntime({
      materializeAsync: async () => {
        throw new Error('A persisted immutable revision must not be materialized again.');
      },
      persistence,
      resolveRevisionAsync: async () => fixtureRevision(repository),
    });
    const restored = await restoredRuntime.loadAsync({
      repositories: [repository],
      source: 'owner',
    });

    assert.equal(restored.workspace.ok, true);
    assert.deepEqual(restored.workspace, stored.workspace);
  });

  it('materializes a revision when its persisted analysis document is corrupt', async () => {
    const repository = fixtureRepository();
    let materializations = 0;
    const runtime = createWorkspaceRepositoryRuntime({
      materializeAsync: async source => {
        if (source.kind !== 'github') throw new Error('Fixture requires a GitHub source.');
        materializations += 1;
        return fixtureSource(repository, source);
      },
      persistence: createSnapshotPersistence(corruptSnapshotGraph()),
      resolveRevisionAsync: async () => fixtureRevision(repository),
    });

    const result = await runtime.loadAsync({ repositories: [repository], source: 'owner' });

    assert.equal(result.workspace.ok, true);
    assert.equal(materializations, 1);
  });
});

/*** Model the provider snapshot capability without coupling runtime behavior to a provider SDK. */
function createSnapshotPersistence(initialGraph?: StoredGraph): GraphPersistencePort {
  const snapshots = new Map<string, StoredGraph>();
  return {
    openAsync: async () => ({
      capabilities: ['snapshots'],
      closeAsync: async () => {},
      executeAsync: async operation =>
        executeSnapshotOperationAsync(snapshots, operation, initialGraph),
    }),
  };
}

/*** Apply the two canonical snapshot operations with the same immutable behavior as the provider port. */
function executeSnapshotOperationAsync(
  snapshots: Map<string, StoredGraph>,
  operation: GraphPersistenceOperation,
  initialGraph?: StoredGraph
): Promise<GraphPersistenceResult> {
  if (operation.kind === 'loadSnapshot')
    return Promise.resolve({
      kind: 'snapshot',
      graph: snapshots.get(operation.revision) ?? initialGraph,
    });
  if (operation.kind === 'storeSnapshot') {
    snapshots.set(operation.revision, operation.graph);
    return Promise.resolve({ kind: 'snapshot', graph: operation.graph });
  }
  throw new Error('Fixture persistence supports immutable snapshots only.');
}

/*** Provide a malformed stored analysis document to verify cache recovery at the runtime boundary. */
function corruptSnapshotGraph(): StoredGraph {
  return {
    edges: [],
    nodes: [
      {
        data: { document: { analysis: '{not valid JSON' }, properties: { schemaVersion: 1 } },
        id: 'analysis',
        labels: ['AtlasRepositoryAnalysis'],
      },
    ],
  };
}

/*** Create one stable public source identity for repository-runtime persistence coverage. */
function fixtureRepository(): GitHubRepositoryDiscoveryRepository {
  return {
    id: 'R_atlas',
    name: 'atlas',
    owner: 'ankhorage',
    url: 'https://github.com/ankhorage/atlas',
    visibility: 'public',
  };
}

/*** Preserve the resolved fixture shape while retaining no filesystem resource after analysis. */
function fixtureSource(
  repository: GitHubRepositoryDiscoveryRepository,
  source: { readonly kind: 'github'; readonly url: string; readonly revision?: string }
) {
  return {
    cleanupAsync: async () => {},
    projectName: repository.name,
    rootPath: resolve('test/fixtures/workspace-multi', 'owner-a', 'catalog'),
    source,
  };
}

/*** Resolve the same immutable commit on each process-local runtime to force a provider restore. */
function fixtureRevision(repository: GitHubRepositoryDiscoveryRepository) {
  return {
    repository: { id: repository.id },
    revision: { commitSha: '0123456789abcdef0123456789abcdef01234567' },
  };
}
