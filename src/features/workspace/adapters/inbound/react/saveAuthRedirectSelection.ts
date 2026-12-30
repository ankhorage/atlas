import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { createBrowserWorkspaceSessionStore } from '@/features/workspace/adapters/outbound/browser/createBrowserWorkspaceSessionStore';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';

/*** Keeps the current owner, exclusions, and branches for the page load that follows a redirect. */
export function saveAuthRedirectSelection(
  selection: ReturnType<ReturnType<typeof createRepositorySourceRuntime>['materializeSelection']>,
  storage: Storage
): void {
  if (!isWorkspaceSelectionSource(selection.source)) return;
  const selectedIds = new Set(selection.selectedIds);
  createBrowserWorkspaceSessionStore(storage).save({
    branchSelections: selection.branchSelections,
    excludedRepositoryIds: selection.repositories
      .filter(repository => !selectedIds.has(repository.id))
      .map(repository => repository.id),
    source: selection.source,
  });
}
