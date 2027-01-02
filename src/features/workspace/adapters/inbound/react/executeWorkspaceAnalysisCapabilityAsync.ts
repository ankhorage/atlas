import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { loadWorkspacePageAddress } from '@/features/workspace/adapters/inbound/react/loadWorkspacePageAddress';
import { openWorkspaceAnalysisSession } from '@/features/workspace/adapters/inbound/react/openWorkspaceAnalysisSession';
import { resolveBreadcrumbNavigationPath } from '@/features/workspace/application/use-cases/resolveBreadcrumbNavigationPath';

import { isRecord } from './isRecord';

/*** Start the analyzed workspace of the page address and follow manifest breadcrumb navigation. */
export function executeWorkspaceAnalysisCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  if (args.capability === 'workspace.start') startWorkspace(stateAdapter);
  else if (args.capability === 'workspace.navigate') {
    const id = isRecord(args.input) ? args.input.id : undefined;
    if (typeof id === 'string')
      void stateAdapter.set(
        'workspaceNavigation.currentPackage',
        resolveBreadcrumbNavigationPath(id)
      );
  } else
    return Promise.resolve({
      diagnostics: [
        {
          code: 'missing-operation',
          message: `Unsupported workspace capability '${args.capability}'.`,
          severity: 'error',
        },
      ],
      ok: false,
    });
  return Promise.resolve({ data: null, ok: true });
}

/*** Load the address once, unless a saved workspace or redirect restore already replaced it. */
function startWorkspace(stateAdapter: StateAdapter): void {
  if (openWorkspaceAnalysisSession(stateAdapter).isClaimed()) return;
  loadWorkspacePageAddress(stateAdapter);
}
