import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { SettingsContextValue } from '@/types/settings';
import type { WorkspaceDefinition } from '@/types/workspace';

export interface WorkspaceControlsProps {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly selectedIds: ReadonlySet<string>;
  readonly settings: SettingsContextValue;
  readonly source: string;
  readonly activeWorkspaceId?: string;
  readonly open?: boolean;
  readonly repositories?: readonly WorkspaceRepositoryOption[];
  readonly onDeleteWorkspace: () => void;
  readonly onOpenWorkspace: (detail: WorkspaceOpenDetail) => void;
  readonly onOpenChange?: (open: boolean) => void;
}

export interface WorkspaceMenuProps {
  readonly definitions: readonly WorkspaceDefinition[];
  readonly isDirty: boolean;
  readonly activeWorkspaceId?: string;
  readonly open?: boolean;
  readonly onDelete: () => void;
  readonly onOpen: (workspace: WorkspaceDefinition) => void;
  readonly onRename: () => void;
  readonly onSave: (saveAs: boolean) => void;
  readonly onOpenChange?: (open: boolean) => void;
}

/** The owner-wide source policy that can be restored into the shared Runtime picker state. */
export interface WorkspaceRestoreDetail {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly excludedRepositoryIds: readonly string[];
  readonly repositoryColors: Readonly<Record<string, string>>;
  readonly source: string;
}

export interface WorkspaceOpenDetail extends WorkspaceRestoreDetail {
  readonly href: string;
  readonly id: string;
}
