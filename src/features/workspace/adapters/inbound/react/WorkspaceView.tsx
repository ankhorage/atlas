'use client';

import { SettingsProvider } from '@/features/settings/adapters/inbound/react/SettingsProvider';
import { WorkspaceLayout } from '@/features/workspace/adapters/inbound/react/WorkspaceLayout';
import type { WorkspaceLoadResult, WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/*** Renders the portable Atlas workspace snapshot through its feature-owned React adapter. */
export function WorkspaceView({
  offline,
  projectName,
  repositoryStatuses,
  selectionRequired,
  workspace,
}: WorkspaceViewProps) {
  return (
    <SettingsProvider workspaceScope={workspace.ok ? workspace.value.projectIdentity : projectName}>
      <WorkspaceLayout
        offline={offline}
        projectName={projectName}
        repositoryStatuses={repositoryStatuses}
        selectionRequired={selectionRequired}
        workspace={workspace}
      />
    </SettingsProvider>
  );
}

interface WorkspaceViewProps {
  readonly projectName: string;
  readonly workspace: WorkspaceLoadResult;
  readonly offline?: boolean;
  readonly repositoryStatuses?: readonly WorkspaceRepositoryLoadStatus[];
  readonly selectionRequired?: boolean;
}
