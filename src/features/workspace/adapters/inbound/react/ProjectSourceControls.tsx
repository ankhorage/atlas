'use client';
import type { StateAdapter } from '@ankhorage/contracts';
import type { ColorToneDefinition } from '@ankhorage/zora';
import { IconButton } from '@ankhorage/zora/web/icon-button';

import { RepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/RepositorySourceRuntime';
import { WorkspaceControls } from '@/features/workspace/adapters/inbound/react/WorkspaceControls';
import type { WorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { SettingsContextValue } from '@/types/settings';

/*** Compose the existing repository workflow so desktop and mobile share one staged selection. */
export function ProjectSourceControls({
  showSelectionNotice = true,
  sourceForm,
  onWorkspaceOpenChange,
  workspaceOpen,
}: ProjectSourceControlsProps) {
  return (
    <>
      <RepositorySourceRuntime stateAdapter={sourceForm.stateAdapter} />
      {showSelectionNotice ? <SelectionSourceNotice sourceForm={sourceForm} /> : null}
      {sourceForm.inventoryError ? <span role="status">{sourceForm.inventoryError}</span> : null}
      <RepositoryCopyButton sourceForm={sourceForm} />
      <WorkspaceControl
        open={workspaceOpen}
        sourceForm={sourceForm}
        onOpenChange={onWorkspaceOpenChange}
      />
    </>
  );
}

/*** Keeps saved-workspace actions in the persistent header settings context. */
function WorkspaceControl({
  sourceForm,
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly sourceForm: ProjectSourceFormModel;
  readonly onOpenChange: (open: boolean) => void;
}) {
  return (
    <WorkspaceControls
      activeWorkspaceId={sourceForm.activeWorkspaceId}
      branchSelections={sourceForm.branchSelections}
      open={open}
      repositories={sourceForm.repositories}
      selectedIds={sourceForm.selectedIds}
      settings={sourceForm.settings}
      source={sourceForm.source}
      onDeleteWorkspace={sourceForm.deleteWorkspace}
      onOpenChange={onOpenChange}
      onOpenWorkspace={sourceForm.openWorkspace}
    />
  );
}

/*** Explains why a preserved legacy workspace cannot use the single-owner incremental transport. */
function SelectionSourceNotice({ sourceForm }: { readonly sourceForm: ProjectSourceFormModel }) {
  if (sourceForm.selectionSupported || !sourceForm.source.includes(',')) return null;
  return (
    <span role="status">
      Repository selection is available for one GitHub owner or @me. This workspace remains
      unchanged.
    </span>
  );
}

/*** Copies the canonical URLs of the staged repository selection. */
function RepositoryCopyButton({ sourceForm }: { readonly sourceForm: ProjectSourceFormModel }) {
  return (
    <IconButton
      disabled={sourceForm.selectedRepositories.length === 0}
      icon={{ name: 'copy-outline' }}
      label="Copy selected repository links"
      size="s"
      variant="ghost"
      onPress={sourceForm.copyRepositoryLinks}
    />
  );
}

interface ProjectSourceControlsProps {
  readonly sourceForm: ProjectSourceFormModel;
  readonly workspaceOpen: boolean;
  readonly showSelectionNotice?: boolean;
  readonly onWorkspaceOpenChange: (open: boolean) => void;
}

interface ProjectSourceFormModel {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones: readonly ColorToneDefinition[];
  readonly selectedIds: ReadonlySet<string>;
  readonly selectedRepositories: readonly WorkspaceRepositoryOption[];
  readonly selectionSupported: boolean;
  readonly settings: SettingsContextValue;
  readonly source: string;
  readonly stateAdapter: StateAdapter;
  readonly activeWorkspaceId?: string;
  readonly inventoryError?: string;
  readonly copyRepositoryLinks: () => void;
  readonly deleteWorkspace: () => void;
  readonly openWorkspace: (detail: WorkspaceOpenDetail) => void;
}
