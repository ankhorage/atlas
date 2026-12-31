'use client';
import { useEffect, useRef, useState } from 'react';

import type { ColorToneDefinition } from '@ankhorage/zora';

import type { AuditExportActions } from '@/features/audit/adapters/inbound/react/AuditExportPanel';
import type { GitHubAuthView } from '@/features/github-auth/adapters/inbound/next/readGitHubAuthViewAsync';
import { SettingsProvider } from '@/features/settings/adapters/inbound/react/SettingsProvider';
import { requestWorkspaceRetryAsync } from '@/features/workspace/adapters/inbound/react/requestWorkspaceRetryAsync';
import { useBrowserWorkspaceGraphCache } from '@/features/workspace/adapters/inbound/react/useBrowserWorkspaceGraphCache';
import {
  type LiveWorkspace,
  useWorkspaceRepositorySelection,
} from '@/features/workspace/adapters/inbound/react/useWorkspaceRepositorySelection';
import { WorkspaceLayout } from '@/features/workspace/adapters/inbound/react/WorkspaceLayout';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { WorkspaceLoadResult } from '@/types/workspace';
import type { WorkspaceRepositoryLoadStatus } from '@/types/workspace';

/*** Renders the active Atlas workspace through its feature-owned React adapter. */
export function WorkspaceView({
  auditExportActions,
  currentSource,
  githubAuth = { status: 'anonymous' },
  offline,
  projectName,
  repositories,
  repositoryColorTones,
  repositoryStatuses,
  runtimeId,
  selectionRequired,
  initialSelectedRepositoryIds = [],
  workspaceScope,
  workspace,
}: WorkspaceViewProps) {
  const [liveWorkspace, setLiveWorkspace] = useState<LiveWorkspace>(() =>
    createLiveWorkspace({
      projectName,
      repositoryStatuses,
      runtimeId,
      selectionRequired,
      workspace,
    })
  );
  const selection = useWorkspaceClientRuntime({
    currentSource,
    initialSelectedRepositoryIds,
    liveWorkspace,
    repositories,
    setLiveWorkspace,
  });
  const onRetry = useWorkspaceRepositoryRetry(liveWorkspace, setLiveWorkspace);
  const activeProjectName = liveWorkspace.projectName;
  const settingsScope =
    workspaceScope ?? resolveWorkspaceProjectIdentity(liveWorkspace.workspace, activeProjectName);
  return renderWorkspace({
    auditExportActions,
    currentSource,
    githubAuth,
    liveWorkspace,
    offline,
    onRetry,
    onSelection: selection,
    projectName: activeProjectName,
    repositories,
    repositoryColorTones,
    settingsScope,
    workspaceScope,
  });
}

/*** Coordinates browser cache restoration and the refresh stream for one URL selection. */
function useWorkspaceClientRuntime(input: {
  readonly currentSource: string | undefined;
  readonly initialSelectedRepositoryIds: readonly string[];
  readonly liveWorkspace: LiveWorkspace;
  readonly repositories: readonly WorkspaceRepositoryOption[] | undefined;
  readonly setLiveWorkspace: (
    value: ((current: LiveWorkspace) => LiveWorkspace) | LiveWorkspace
  ) => void;
}) {
  const selectedIds = selectedRepositoryIds(input.repositories, input.initialSelectedRepositoryIds);
  const selection = useWorkspaceRepositorySelection(
    input.currentSource,
    selectedIds,
    input.liveWorkspace,
    input.setLiveWorkspace
  );
  useBrowserWorkspaceGraphCache({
    projectName: input.liveWorkspace.projectName,
    repositoryIds: input.liveWorkspace.selection?.repositoryIds ?? selectedIds,
    setLiveWorkspace: input.setLiveWorkspace,
    source: input.liveWorkspace.selection?.source ?? input.currentSource ?? '',
    workspace: input.liveWorkspace.workspace,
  });
  useRestoreWorkspaceSelection(
    input.currentSource,
    selectedIds,
    input.liveWorkspace,
    input.repositories === undefined && input.initialSelectedRepositoryIds.length > 0,
    selection
  );
  return selection;
}

/*** Keep the stateful browser coordination separate from the stable rendered workspace shell. */
function renderWorkspace(input: {
  readonly auditExportActions: AuditExportActions | undefined;
  readonly currentSource: string | undefined;
  readonly githubAuth: GitHubAuthView;
  readonly liveWorkspace: LiveWorkspace;
  readonly offline: boolean | undefined;
  readonly onRetry: ((repositoryId: string) => Promise<void>) | undefined;
  readonly onSelection: ReturnType<typeof useWorkspaceRepositorySelection>;
  readonly projectName: string;
  readonly repositories: readonly WorkspaceRepositoryOption[] | undefined;
  readonly repositoryColorTones: readonly ColorToneDefinition[] | undefined;
  readonly settingsScope: string;
  readonly workspaceScope: string | undefined;
}) {
  return (
    <SettingsProvider workspaceScope={input.settingsScope}>
      <WorkspaceLayout
        auditExportActions={input.auditExportActions}
        currentSource={input.currentSource}
        githubAuth={input.githubAuth}
        liveWorkspace={input.liveWorkspace}
        offline={input.offline}
        projectName={input.projectName}
        repositories={input.repositories}
        repositoryColorTones={input.repositoryColorTones}
        selectionError={input.liveWorkspace.error}
        selectionRequired={input.liveWorkspace.selectionRequired === true}
        workspaceScope={input.workspaceScope}
        onRetry={input.onRetry}
        onSelection={input.onSelection}
      />
    </SettingsProvider>
  );
}

/*** Preserve the server's initial selection state before the browser begins incremental updates. */
function createLiveWorkspace(input: {
  readonly projectName: string;
  readonly repositoryStatuses: readonly WorkspaceRepositoryLoadStatus[] | undefined;
  readonly runtimeId: string | undefined;
  readonly selectionRequired: boolean | undefined;
  readonly workspace: WorkspaceLoadResult;
}): LiveWorkspace {
  return {
    projectName: input.projectName,
    repositoryStatuses: input.repositoryStatuses,
    runtimeId: input.runtimeId,
    selectionRequired: input.selectionRequired,
    workspace: input.workspace,
  };
}

/*** Derive the initial server-confirmed selection without persisting a graph or provider payload. */
function selectedRepositoryIds(
  repositories: readonly WorkspaceRepositoryOption[] | undefined,
  fallback: readonly string[]
): readonly string[] {
  return (
    repositories?.filter(repository => repository.selected).map(repository => repository.id) ??
    fallback
  );
}

/*** Begin the background refresh after an SSR placeholder or a restored browser graph. */
function useRestoreWorkspaceSelection(
  source: string | undefined,
  selectedIds: readonly string[],
  workspace: LiveWorkspace,
  shouldRestore: boolean,
  select: ReturnType<typeof useWorkspaceRepositorySelection>
) {
  const restored = useRef(false);
  useEffect(() => {
    if (
      restored.current ||
      source === undefined ||
      selectedIds.length === 0 ||
      !shouldRestore ||
      !workspace.selectionRequired
    )
      return;
    restored.current = true;
    select({ selectedIds, source });
  }, [select, selectedIds, shouldRestore, source, workspace.selectionRequired]);
}

/*** Keep only the most recent retry response eligible to replace the live workspace state. */
function useWorkspaceRepositoryRetry(
  liveWorkspace: LiveWorkspace,
  setLiveWorkspace: (value: ((current: LiveWorkspace) => LiveWorkspace) | LiveWorkspace) => void
): ((repositoryId: string) => Promise<void>) | undefined {
  const latestRetry = useRef(0);
  if (liveWorkspace.runtimeId === undefined) return undefined;
  return repositoryId =>
    requestWorkspaceRetryAsync(
      liveWorkspace.runtimeId,
      repositoryId,
      liveWorkspace.projectName,
      latestRetry,
      setLiveWorkspace
    );
}

/*** Chooses a portable workspace scope even while a failed load renders its persistent error state. */
function resolveWorkspaceProjectIdentity(
  workspace: WorkspaceLoadResult,
  projectName: string
): string {
  return workspace.ok ? workspace.value.projectIdentity : projectName;
}

interface WorkspaceViewProps {
  readonly projectName: string;
  readonly workspace: WorkspaceLoadResult;
  readonly auditExportActions?: AuditExportActions;
  readonly currentSource?: string;
  readonly githubAuth?: GitHubAuthView;
  readonly initialSelectedRepositoryIds?: readonly string[];
  readonly offline?: boolean;
  readonly repositories?: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones?: readonly ColorToneDefinition[];
  readonly repositoryStatuses?: readonly WorkspaceRepositoryLoadStatus[];
  readonly runtimeId?: string;
  readonly selectionRequired?: boolean;
  readonly workspaceScope?: string;
  readonly onRetry?: (repositoryId: string) => Promise<void>;
}
