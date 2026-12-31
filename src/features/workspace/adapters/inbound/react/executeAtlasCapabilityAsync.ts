import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { executeAccountCapabilityAsync } from '@/features/github-auth/adapters/inbound/react/executeAccountCapabilityAsync';
import { copySelectedRepositoryLinksAsync } from '@/features/workspace/adapters/inbound/react/copySelectedRepositoryLinksAsync';
import { executeRepositorySelectionCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySelectionCapabilityAsync';
import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import { executeSavedWorkspaceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeSavedWorkspaceCapabilityAsync';
import { executeWorkspaceAnalysisCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeWorkspaceAnalysisCapabilityAsync';
import { openRepositorySourceSession } from '@/features/workspace/adapters/inbound/react/openRepositorySourceSession';
import { saveAuthRedirectSelection } from '@/features/workspace/adapters/inbound/react/saveAuthRedirectSelection';

/*** Route each application-owned capability of the materialized application to its adapter. */
export function executeAtlasCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  if (args.capability.startsWith('account.'))
    return executeAccountCapabilityAsync(args, stateAdapter, () =>
      saveAuthRedirectSelection(
        openRepositorySourceSession(stateAdapter).sourceRuntime.materializeSelection(),
        window.sessionStorage
      )
    );
  if (args.capability.startsWith('workspace.'))
    return executeWorkspaceAnalysisCapabilityAsync(args, stateAdapter);
  if (args.capability.startsWith('savedWorkspaces.'))
    return executeSavedWorkspaceCapabilityAsync(args, stateAdapter);
  if (args.capability === 'repository.copyLinks')
    return copySelectedRepositoryLinksAsync(stateAdapter);
  if (SELECTION_CAPABILITIES.has(args.capability))
    return executeRepositorySelectionCapabilityAsync(args, stateAdapter);
  return executeRepositorySourceCapabilityAsync(args, stateAdapter);
}

const SELECTION_CAPABILITIES = new Set([
  'repository.initializeDefaultBranches',
  'repository.persistColors',
  'repository.publishSelection',
]);
