'use client';

import { useZoraTheme } from '@ankhorage/zora/web/runtime';

import type { AuditExportActions } from '@/features/audit/adapters/inbound/react/AuditExportPanel';
import { useCycleSelection } from '@/features/audit/adapters/inbound/react/useCycleSelection';
import type { GitHubAuthView } from '@/features/github-auth/adapters/inbound/next/readGitHubAuthViewAsync';
import { useWorkspaceCycleInspection } from '@/features/workspace/adapters/inbound/react/useWorkspaceCycleInspection';
import type { useWorkspaceNavigation } from '@/features/workspace/adapters/inbound/react/useWorkspaceNavigation';
import { WorkspacePanels } from '@/features/workspace/adapters/inbound/react/WorkspacePanels';
import type { Audit } from '@/types/audit';
import type { WorkspaceLoadResult, WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/*** Renders workspace tools, graph content, cycle inspection, and persistent load errors. */
export function WorkspaceMain({
  auditExportActions,
  currentSource,
  githubAuth,
  navigation,
  offline,
  projectName,
  repositoryStatuses,
  selectionError,
  selectionRequired,
  workspace,
  onRetry,
}: WorkspaceMainProps) {
  const { theme } = useZoraTheme();
  const auditEvaluation = workspace.ok ? workspace.value.evaluation : null;
  const cycleSelection = useWorkspaceCycleSelection(auditEvaluation, workspace, projectName);
  const cycleInspection = useWorkspaceCycleInspection();
  return (
    <main data-testid="main" style={createWorkspaceMainStyle(theme.semantics.surface.default)}>
      {selectionRequired ? (
        <RepositorySelectionNotice />
      ) : (
        <>
          <WorkspacePanels
            auditExportActions={auditExportActions}
            currentSource={currentSource}
            cycleInspection={cycleInspection}
            cycleSelection={cycleSelection}
            evaluation={auditEvaluation}
            navigation={navigation}
            offline={offline}
            projectError={workspace.ok ? null : workspace.error}
            repositoryStatuses={repositoryStatuses}
            selectionError={selectionError}
            showAnonymousBulkLoginHint={
              githubAuth.status === 'anonymous' && hasIncompleteBulkSelection(repositoryStatuses)
            }
            onRetry={onRetry}
          />
        </>
      )}
    </main>
  );
}

/*** Keep the workspace canvas layout independent from its status and graph content. */
function createWorkspaceMainStyle(backgroundColor: string) {
  return {
    backgroundColor,
    display: 'flex',
    flex: 1,
    flexDirection: 'row' as const,
    minHeight: 0,
    minWidth: 0,
    overflow: 'hidden',
    zIndex: 0,
  };
}

/*** Show the anonymous bulk-selection guidance only while a multiple-repository operation remains incomplete. */
function hasIncompleteBulkSelection(
  statuses: readonly WorkspaceRepositoryLoadStatus[] | undefined
): boolean {
  return (
    (statuses?.length ?? 0) > 1 && statuses?.some(status => status.status !== 'successful') === true
  );
}

/*** Explain the discover-before-open state without representing it as a repository failure. */
function RepositorySelectionNotice() {
  return (
    <div
      role="status"
      style={{
        alignItems: 'center',
        display: 'flex',
        flex: 1,
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <label>
        Select one or more repositories to inspect. No repository has been materialized yet.
        <select
          aria-label="Load an example"
          defaultValue=""
          onChange={event => {
            const example = exampleDestination(event.target.value);
            if (example !== undefined) window.location.assign(example);
          }}
        >
          <option value="">Or explore an example…</option>
          <option value="java">Java example</option>
          <option value="typescript">TypeScript example</option>
        </select>
      </label>
    </div>
  );
}

/*** Maps the finite example selector values without interpolating browser-controlled text into a URL. */
function exampleDestination(value: string): string | undefined {
  if (value === 'java') return '?example=java';
  if (value === 'typescript') return '?example=typescript';
  return undefined;
}

/*** Connects visible cycle evidence to the portable project scope that owns its preferences. */
function useWorkspaceCycleSelection(
  evaluation: Audit['evaluation'] | null,
  workspace: WorkspaceLoadResult,
  projectName: string
) {
  return useCycleSelection(
    evaluation?.cyclicPackages ?? [],
    resolveWorkspaceProjectIdentity(workspace, projectName)
  );
}

/*** Chooses a portable workspace scope even while a failed load renders its persistent error state. */
function resolveWorkspaceProjectIdentity(
  workspace: WorkspaceLoadResult,
  projectName: string
): string {
  return workspace.ok ? workspace.value.projectIdentity : projectName;
}

interface WorkspaceMainProps {
  readonly githubAuth: GitHubAuthView;
  readonly navigation: ReturnType<typeof useWorkspaceNavigation>;
  readonly projectName: string;
  readonly workspace: WorkspaceLoadResult;
  readonly auditExportActions?: AuditExportActions;
  readonly currentSource?: string;
  readonly offline?: boolean;
  readonly repositoryStatuses?: readonly WorkspaceRepositoryLoadStatus[];
  readonly selectionError?: string;
  readonly selectionRequired?: boolean;
  readonly onRetry?: (repositoryId: string) => Promise<void>;
}
