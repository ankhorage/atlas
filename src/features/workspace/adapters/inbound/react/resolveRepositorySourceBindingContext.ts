import type { StateAdapter } from '@ankhorage/contracts';

import { createRepositorySourceBindingContext } from '@/features/workspace/adapters/inbound/react/createRepositorySourceBindingContext';

/*** Project the shared Runtime state into the manifest's repository-source `context.*` bindings. */
export function resolveRepositorySourceBindingContext(stateAdapter: StateAdapter) {
  const result = stateAdapter.get('repositorySource');
  return createRepositorySourceBindingContext(result.ok ? result.data : undefined);
}
