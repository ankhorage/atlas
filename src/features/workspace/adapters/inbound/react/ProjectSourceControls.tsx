'use client';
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
  visibleRepositories,
  onSelection,
  onStateChange,
  onWorkspaceOpenChange,
  workspaceOpen,
}: ProjectSourceControlsProps) {
  return (
    <>
      <RepositorySourceRuntime
        repositories={visibleRepositories}
        repositoryColorTones={sourceForm.repositoryColorTones}
        settings={sourceForm.settings}
        source={sourceForm.source}
        onSelection={onSelection}
        onStateChange={onStateChange}
      />
      {showSelectionNotice ? <SelectionSourceNotice sourceForm={sourceForm} /> : null}
      {sourceForm.inventoryError ? <span role="status">{sourceForm.inventoryError}</span> : null}
      <RepositoryCopyButton sourceForm={sourceForm} />
      <WorkspaceControl
        sourceForm={sourceForm}
        open={workspaceOpen}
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
  readonly sourceForm: ProjectSourceFormModel;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  return (
    <WorkspaceControls
      activeWorkspaceId={sourceForm.activeWorkspaceId}
      branchSelections={sourceForm.branchSelections}
      repositories={sourceForm.repositories}
      selectedIds={sourceForm.selectedIds}
      settings={sourceForm.settings}
      source={sourceForm.source}
      open={open}
      onDeleteWorkspace={sourceForm.deleteWorkspace}
      onOpenWorkspace={sourceForm.openWorkspace}
      onOpenChange={onOpenChange}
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
  readonly showSelectionNotice?: boolean;
  readonly sourceForm: ProjectSourceFormModel;
  readonly visibleRepositories: readonly WorkspaceRepositoryOption[];
  readonly onSelection: (detail: {
    readonly branchSelections?: Readonly<Record<string, string>>;
    readonly selectedIds: readonly string[];
    readonly source: string;
  }) => void;
  readonly onStateChange: (state: {
    readonly branchSelections: Readonly<Record<string, string>>;
    readonly repositories: readonly WorkspaceRepositoryOption[];
    readonly selectedIds: readonly string[];
    readonly source: string;
  }) => void;
  readonly onWorkspaceOpenChange: (open: boolean) => void;
  readonly workspaceOpen: boolean;
}

interface ProjectSourceFormModel {
  readonly activeWorkspaceId?: string;
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly copyRepositoryLinks: () => void;
  readonly deleteWorkspace: () => void;
  readonly inventoryError?: string;
  readonly openWorkspace: (detail: WorkspaceOpenDetail) => void;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones: readonly ColorToneDefinition[];
  readonly selectedIds: ReadonlySet<string>;
  readonly selectedRepositories: readonly WorkspaceRepositoryOption[];
  readonly selectionSupported: boolean;
  readonly settings: SettingsContextValue;
  readonly source: string;
}
