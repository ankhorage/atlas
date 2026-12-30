import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { initializeRepositoryDefaultBranchesAsync } from '@/features/workspace/adapters/inbound/react/initializeRepositoryDefaultBranchesAsync';
import { openRepositorySourceSession } from '@/features/workspace/adapters/inbound/react/openRepositorySourceSession';

/***
 * Start the selection behaviors that the served workspace runs as React effects: default-branch
 * initialization, selection publication, and repository color persistence.
 */
export function executeRepositorySelectionCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  const { publish, sourceRuntime } = openRepositorySourceSession(stateAdapter);
  const started = readStarted(stateAdapter);
  if (!started.has(args.capability)) {
    started.add(args.capability);
    if (args.capability === 'repository.initializeDefaultBranches') {
      const initialize = () => void initializeRepositoryDefaultBranchesAsync(stateAdapter);
      stateAdapter.subscribe('repositorySource', initialize);
      initialize();
    }
    if (args.capability === 'repository.publishSelection')
      stateAdapter.subscribe('repositorySource', () => publish(false));
    if (args.capability === 'repository.persistColors')
      stateAdapter.subscribe('repositorySource.colors', sourceRuntime.persistColors);
  }
  return Promise.resolve({ data: null, ok: true });
}

/*** Keep each behavior subscribed once, however often the screen is loaded. */
function readStarted(stateAdapter: StateAdapter): Set<string> {
  const existing = startedCapabilities.get(stateAdapter);
  if (existing !== undefined) return existing;
  const created = new Set<string>();
  startedCapabilities.set(stateAdapter, created);
  return created;
}

const startedCapabilities = new WeakMap<StateAdapter, Set<string>>();
