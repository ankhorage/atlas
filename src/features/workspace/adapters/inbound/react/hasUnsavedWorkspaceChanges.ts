import { createWorkspaceDefinition } from '@/features/workspace/adapters/inbound/react/createWorkspaceDefinition';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { WorkspaceDefinition, WorkspacePresentationSettings } from '@/types/workspace';

/*** Compare the staged source and presentation values with the active saved configuration only. */
export function hasUnsavedWorkspaceChanges(
  workspace: undefined | WorkspaceDefinition,
  selection: {
    readonly branchSelections: Readonly<Record<string, string>>;
    readonly selectedIds: ReadonlySet<string>;
    readonly source: string;
    readonly repositories?: readonly WorkspaceRepositoryOption[];
  },
  settings: WorkspacePresentationSettings
): boolean {
  if (workspace === undefined) return false;
  const current = createWorkspaceDefinition({
    ...workspace,
    branchSelections: selection.branchSelections,
    repositories: selection.repositories,
    selectedIds: selection.selectedIds,
    settings,
    source: selection.source,
  });
  return current === null || JSON.stringify(current) !== JSON.stringify(workspace);
}
