'use client';

import type { ColorToneDefinition } from '@ankhorage/zora';
import { AppShell } from '@ankhorage/zora/web/app-shell';

import type { AuditExportActions } from '@/features/audit/adapters/inbound/react/AuditExportPanel';
import type { GitHubAuthView } from '@/features/github-auth/adapters/inbound/next/readGitHubAuthViewAsync';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import { useWorkspaceNavigation } from '@/features/workspace/adapters/inbound/react/useWorkspaceNavigation';
import type { LiveWorkspace } from '@/features/workspace/adapters/inbound/react/useWorkspaceRepositorySelection';
import { WorkspaceHeader } from '@/features/workspace/adapters/inbound/react/WorkspaceHeader';
import { WorkspaceMain } from '@/features/workspace/adapters/inbound/react/WorkspaceMain';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

import styles from './WorkspaceLayout.module.css';

/*** Compose the workspace's persistent shell and its graph, inspection, and load-state presentation. */
export function WorkspaceLayout({
  auditExportActions,
  currentSource,
  githubAuth,
  liveWorkspace,
  offline,
  projectName,
  repositories,
  repositoryColorTones,
  selectionError,
  selectionRequired,
  workspaceScope,
  onRetry,
  onSelection,
}: WorkspaceLayoutProps) {
  const navigation = useWorkspaceNavigation(liveWorkspace.workspace);
  const headerProps = {
    currentSource,
    githubAuth,
    navigation,
    offline,
    projectName,
    repositories,
    repositoryColorTones,
    selectionRequired,
    workspaceScope,
    onSelection,
  };
  return (
    <div className={styles.frame}>
      <AppShell header={<WorkspaceHeaderSlot {...headerProps} />}>
        <WorkspaceMain
          auditExportActions={auditExportActions}
          currentSource={currentSource}
          githubAuth={githubAuth}
          navigation={navigation}
          offline={offline}
          projectName={projectName}
          repositoryStatuses={liveWorkspace.repositoryStatuses}
          selectionError={selectionError}
          selectionRequired={selectionRequired && liveWorkspace.runtimeId === undefined}
          workspace={liveWorkspace.workspace}
          onRetry={onRetry}
        />
      </AppShell>
    </div>
  );
}

/*** Place the workspace header above graph overlays without mixing header and graph responsibilities. */
function WorkspaceHeaderSlot(props: WorkspaceHeaderSlotProps) {
  return (
    <div className={styles.header}>
      <WorkspaceHeader
        currentPackage={props.navigation.currentPackage}
        currentSource={props.currentSource}
        githubAuth={props.githubAuth}
        offline={props.offline}
        projectName={props.projectName}
        projectTree={props.navigation.projectTree}
        repositories={props.repositories}
        repositoryColorTones={props.repositoryColorTones}
        selectionRequired={props.selectionRequired}
        workspaceScope={props.workspaceScope}
        onNavigate={props.navigation.navigateToPackage}
        onSelection={props.onSelection}
      />
    </div>
  );
}

interface WorkspaceLayoutProps {
  readonly githubAuth: GitHubAuthView;
  readonly liveWorkspace: LiveWorkspace;
  readonly projectName: string;
  readonly auditExportActions?: AuditExportActions;
  readonly currentSource?: string;
  readonly offline?: boolean;
  readonly repositories?: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones?: readonly ColorToneDefinition[];
  readonly selectionError?: string;
  readonly selectionRequired?: boolean;
  readonly workspaceScope?: string;
  readonly onSelection: (detail: WorkspaceSelectionEventDetail) => void;
  readonly onRetry?: (repositoryId: string) => Promise<void>;
}

interface WorkspaceHeaderSlotProps {
  readonly githubAuth: GitHubAuthView;
  readonly navigation: ReturnType<typeof useWorkspaceNavigation>;
  readonly projectName: string;
  readonly currentSource?: string;
  readonly offline?: boolean;
  readonly repositories?: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones?: readonly ColorToneDefinition[];
  readonly selectionRequired?: boolean;
  readonly workspaceScope?: string;
  readonly onSelection: (detail: WorkspaceSelectionEventDetail) => void;
}
