import type { StateAdapter } from '@ankhorage/contracts';

import { openWorkspaceAnalysisSession } from '@/features/workspace/adapters/inbound/react/openWorkspaceAnalysisSession';
import { readWorkspaceRequest } from '@/features/workspace/application/use-cases/readWorkspaceRequest';

/*** Load the workspace named by the current page address into the shared session. */
export function loadWorkspacePageAddress(stateAdapter: StateAdapter): void {
  const params = new URLSearchParams(window.location.search);
  const { repositoryIds, source } = readWorkspaceRequest({
    example: params.get('example') ?? undefined,
    repositories: params.get('repositories') ?? undefined,
    source: params.get('source') ?? undefined,
  });
  // The package scope belongs to the workspace that is being replaced.
  void stateAdapter.set('workspaceNavigation.currentPackage', '');
  void openWorkspaceAnalysisSession(stateAdapter).loadAsync({ repositoryIds, source });
}
