'use client';

import { useZoraTheme, type ZoraRuntimeTheme } from '@ankhorage/zora/web/runtime';
import { Select } from '@ankhorage/zora/web/select';
import { Text } from '@ankhorage/zora/web/text';
import { View } from '@ankhorage/zora/web/view';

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
  onSelectExample,
}: WorkspaceMainProps) {
  const { mode, theme } = useZoraTheme();
  const auditEvaluation = workspace.ok ? workspace.value.evaluation : null;
  const cycleSelection = useWorkspaceCycleSelection(auditEvaluation, workspace, projectName);
  const cycleInspection = useWorkspaceCycleInspection();
  return (
    <main data-testid="main" style={createWorkspaceMainStyle(theme, mode)}>
      {selectionRequired ? (
        <RepositorySelectionNotice onSelectExample={onSelectExample} />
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
function createWorkspaceMainStyle(theme: ZoraRuntimeTheme, mode: 'dark' | 'light') {
  return {
    backgroundColor: theme.semantics.surface.default,
    // Bare DOM content, including ZORA's web TreeView labels, inherits this foreground.
    color: theme.semantics.content.default,
    colorScheme: mode,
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
function RepositorySelectionNotice({
  onSelectExample,
}: {
  readonly onSelectExample?: (example: 'java' | 'typescript') => void;
}) {
  return (
    <View align="center" flex={1} gap="s" justify="center" p="l">
      <Text>
        Select one or more repositories to inspect. No repository has been materialized yet.
      </Text>
      {onSelectExample === undefined ? null : (
        <Select
          options={EXAMPLE_OPTIONS}
          placeholder="Or explore an example…"
          testID="load-example"
          onValueChange={value => {
            if (value === 'java' || value === 'typescript') onSelectExample(value);
          }}
        />
      )}
    </View>
  );
}

const EXAMPLE_OPTIONS = [
  { label: 'Java example', value: 'java' },
  { label: 'TypeScript example', value: 'typescript' },
];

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
  readonly onSelectExample?: (example: 'java' | 'typescript') => void;
}
