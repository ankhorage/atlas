import type { StateAdapter } from '@ankhorage/contracts';

/*** Read the saved workspace that is currently open in the shared Runtime state. */
export function readActiveWorkspaceId(stateAdapter: StateAdapter): string | undefined {
  const result = stateAdapter.get('savedWorkspaces.activeId');
  return result.ok && typeof result.data === 'string' && result.data !== ''
    ? result.data
    : undefined;
}
