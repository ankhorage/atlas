import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { openWorkspaceAnalysisSession } from '@/features/workspace/adapters/inbound/react/openWorkspaceAnalysisSession';
import { readWorkspaceRequest } from '@/features/workspace/application/use-cases/readWorkspaceRequest';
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
  const session = openWorkspaceAnalysisSession(stateAdapter);
  if (session.isClaimed()) return;
  const params = new URLSearchParams(window.location.search);
  const { repositoryIds, source } = readWorkspaceRequest({
    example: params.get('example') ?? undefined,
    repositories: params.get('repositories') ?? undefined,
    source: params.get('source') ?? undefined,
  });
  void session.loadAsync({ repositoryIds, source });
}
