import type { StateAdapter } from '@ankhorage/contracts';
import type { RuntimeCapabilityExecutionResult } from '@ankhorage/runtime';

import { isRepositorySourceState } from './isRepositorySourceState';
import { readRuntimeValue } from './readRuntimeValue';

/*** Copy the canonical URLs of the staged repository selection, one per line. */
export async function copySelectedRepositoryLinksAsync(
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  const state = readRuntimeValue(stateAdapter, 'repositorySource');
  if (!isRepositorySourceState(state)) return { data: null, ok: true };
  const links = state.repositories
    .filter(repository => state.selectionOverrides[repository.id] ?? state.selectionDefault)
    .map(repository => repository.url);
  if (links.length > 0) await window.navigator.clipboard.writeText(links.join('\n'));
  return { data: null, ok: true };
}
