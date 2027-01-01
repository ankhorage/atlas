'use client';

import { AppShell } from '@ankhorage/zora/web/app-shell';

import { useWorkspaceNavigation } from '@/features/workspace/adapters/inbound/react/useWorkspaceNavigation';
import { WorkspaceHeader } from '@/features/workspace/adapters/inbound/react/WorkspaceHeader';
import { WorkspaceMain } from '@/features/workspace/adapters/inbound/react/WorkspaceMain';
import type { WorkspaceLoadResult, WorkspaceRepositoryLoadStatus } from '@/types/workspace';

import styles from './WorkspaceLayout.module.css';

/*** Compose the snapshot's persistent shell and its graph, inspection, and load-state presentation. */
export function WorkspaceLayout({
  offline,
  projectName,
  repositoryStatuses,
  selectionRequired,
  workspace,
}: WorkspaceLayoutProps) {
  const navigation = useWorkspaceNavigation(workspace);
  return (
    <div className={styles.frame}>
      <AppShell
        header={
          <div className={styles.header}>
            <WorkspaceHeader
              currentPackage={navigation.currentPackage}
              offline={offline}
              projectName={projectName}
              projectTree={navigation.projectTree}
              onNavigate={navigation.navigateToPackage}
            />
          </div>
        }
      >
        <WorkspaceMain
          githubAuth={{ status: 'anonymous' }}
          navigation={navigation}
          offline={offline}
          projectName={projectName}
          repositoryStatuses={repositoryStatuses}
          selectionRequired={selectionRequired}
          workspace={workspace}
        />
      </AppShell>
    </div>
  );
}

interface WorkspaceLayoutProps {
  readonly projectName: string;
  readonly workspace: WorkspaceLoadResult;
  readonly offline?: boolean;
  readonly repositoryStatuses?: readonly WorkspaceRepositoryLoadStatus[];
  readonly selectionRequired?: boolean;
}
