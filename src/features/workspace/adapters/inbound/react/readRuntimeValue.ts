import type { StateAdapter, StatePath } from '@ankhorage/contracts';

/*** Read one shared Runtime state value, treating a failed read as absent. */
export function readRuntimeValue(stateAdapter: StateAdapter, path: StatePath): unknown {
  const result = stateAdapter.get(path);
  return result.ok ? result.data : undefined;
}
