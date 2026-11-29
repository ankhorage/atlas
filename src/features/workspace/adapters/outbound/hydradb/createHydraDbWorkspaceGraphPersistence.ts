import { createHydraDbGraphPersistence } from '@ankhorage/graph-hydradb';
import type { GraphPersistencePort } from '@ankhorage/graph/persistence';

/*** Compose optional server-side HydraDB persistence from secret server configuration. */
export function createHydraDbWorkspaceGraphPersistence(): GraphPersistencePort | undefined {
  const { HYDRADB_ENDPOINT: endpoint, HYDRADB_TOKEN: token } = process.env;
  if (endpoint === undefined && token === undefined) return undefined;
  if (endpoint === undefined || token === undefined)
    throw new Error('HydraDB persistence requires both HYDRADB_ENDPOINT and HYDRADB_TOKEN.');
  return createHydraDbGraphPersistence({
    cellId: process.env.HYDRADB_CELL_ID ?? 'cell-0',
    endpoint,
    graphId: process.env.HYDRADB_GRAPH_ID ?? 'default',
    namespace: process.env.HYDRADB_NAMESPACE ?? 'default',
    token,
  });
}
