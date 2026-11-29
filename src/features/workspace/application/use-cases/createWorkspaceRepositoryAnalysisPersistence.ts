import { createHash } from 'node:crypto';

import { isRecord } from '@ankhorage/utility/object';
import type { GraphPersistencePort, StoredGraph } from '@ankhorage/graph/persistence';

import type { RepositoryAnalysis } from '@/features/workspace/composition/composeWorkspaceRepositoryRuntimeResult';
import type { WorkspaceAnalysisCacheKey } from '@/types/workspace';

/*** Bind immutable Atlas analysis serialization to one canonical graph snapshot provider. */
export function createWorkspaceRepositoryAnalysisPersistence(
  persistence: GraphPersistencePort
): WorkspaceRepositoryAnalysisPersistence {
  return {
    loadAsync: key => loadAnalysisAsync(persistence, key),
    storeAsync: (key, analysis) => storeAnalysisAsync(persistence, key, analysis),
  };
}

/*** Load one immutable authorized repository analysis from the canonical graph snapshot port. */
async function loadAnalysisAsync(
  persistence: GraphPersistencePort,
  key: WorkspaceAnalysisCacheKey
): Promise<RepositoryAnalysis | undefined> {
  const session = await persistence.openAsync();
  try {
    if (!session.capabilities.includes('snapshots')) return undefined;
    const result = await session.executeAsync({
      kind: 'loadSnapshot',
      revision: snapshotRevision(key),
    });
    if (result.kind !== 'snapshot' || result.graph === undefined) return undefined;
    return repositoryAnalysisFromGraph(result.graph);
  } finally {
    await session.closeAsync();
  }
}

/*** Persist one immutable authorized repository analysis through the canonical graph snapshot port. */
async function storeAnalysisAsync(
  persistence: GraphPersistencePort,
  key: WorkspaceAnalysisCacheKey,
  analysis: RepositoryAnalysis
): Promise<void> {
  const session = await persistence.openAsync();
  try {
    if (!session.capabilities.includes('snapshots'))
      throw new Error('Configured graph persistence does not support immutable snapshots.');
    await session.executeAsync({
      kind: 'storeSnapshot',
      revision: snapshotRevision(key),
      graph: repositoryAnalysisGraph(analysis),
    });
  } finally {
    await session.closeAsync();
  }
}

/*** Build a portable graph envelope without leaking repository authorization into provider storage. */
function repositoryAnalysisGraph(analysis: RepositoryAnalysis): StoredGraph {
  return {
    edges: [],
    nodes: [
      {
        data: {
          document: { analysis: JSON.stringify(analysis) },
          properties: { schemaVersion: 1 },
        },
        id: 'analysis',
        labels: ['AtlasRepositoryAnalysis'],
      },
    ],
  };
}

/*** Recover the one portable Atlas analysis document from a validated graph snapshot envelope. */
function repositoryAnalysisFromGraph(graph: StoredGraph): RepositoryAnalysis | undefined {
  const [node] = graph.nodes;
  const document = node?.id === 'analysis' ? node.data.document : undefined;
  const serialized = document?.analysis;
  if (typeof serialized !== 'string') return undefined;
  try {
    const value = JSON.parse(serialized) as unknown;
    return isRepositoryAnalysis(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/*** Guard the persisted portable shape before reusing it as trusted workspace analysis data. */
function isRepositoryAnalysis(value: unknown): value is RepositoryAnalysis {
  return (
    isRecord(value) &&
    isRecord(value.analysis) &&
    isRecord(value.files) &&
    isRecord(value.language) &&
    typeof value.language.language === 'string' &&
    typeof value.language.score === 'number' &&
    Array.isArray(value.language.indicators) &&
    Array.isArray(value.language.candidates)
  );
}

/*** Derive an opaque, authorization-scoped immutable provider identity from the canonical cache key. */
function snapshotRevision(key: WorkspaceAnalysisCacheKey): string {
  return createHash('sha256')
    .update(
      [key.authorization, key.provider, key.repositoryId, key.revision, key.schemaVersion].join('|')
    )
    .digest('hex');
}

interface WorkspaceRepositoryAnalysisPersistence {
  readonly loadAsync: (key: WorkspaceAnalysisCacheKey) => Promise<RepositoryAnalysis | undefined>;
  readonly storeAsync: (
    key: WorkspaceAnalysisCacheKey,
    analysis: RepositoryAnalysis
  ) => Promise<void>;
}
