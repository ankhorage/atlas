'use client';
import type { ColorToneDefinition } from '@ankhorage/zora';
import { Button } from '@ankhorage/zora/web/button';
import { Dialog } from '@ankhorage/zora/web/dialog';
import { IconButton } from '@ankhorage/zora/web/icon-button';
import { View } from '@ankhorage/zora/web/view';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { useSettings } from '@/features/settings/adapters/inbound/react/useSettings';
import { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { ProjectSourceControls } from '@/features/workspace/adapters/inbound/react/ProjectSourceControls';
import { restoreSavedWorkspaceAsync } from '@/features/workspace/adapters/inbound/react/restoreSavedWorkspaceAsync';
import { WorkspaceSettingsRestore } from '@/features/workspace/adapters/inbound/react/WorkspaceControls';
import type { WorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import { WorkspaceDialogTitle } from '@/features/workspace/adapters/inbound/react/WorkspaceDialogTitle';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

import styles from './WorkspaceHeader.module.css';

/*** Hosts the Runtime-owned repository picker alongside the existing workspace management controls. */
export function ProjectSourceForm(props: ProjectSourceFormProps) {
  const settings = useSettings();
  const [sourceOpen, setSourceOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [sourceState, setSourceState] = useState(() => createSourceState(props));
  const sourceRuntime = useRepositorySourceRuntime(props, settings, setSourceState);
  const authControls = props.renderAuthControls?.(() => setWorkspaceOpen(true));
  const sourceForm = createSourceFormModel(
    sourceState,
    settings,
    props.repositoryColorTones ?? [],
    sourceRuntime.stateAdapter,
    setSourceState,
    sourceRuntime.activateWorkspace
  );
  const controls = {
    authControls,
    sourceForm,
    workspaceOpen,
    onWorkspaceOpenChange: setWorkspaceOpen,
  };

  return (
    <>
      <WorkspaceSettingsRestore
        activeWorkspaceId={sourceState.activeWorkspaceId}
        settings={settings}
      />
      <div className={styles.desktopSourceControls}>
        {authControls}
        <ProjectSourceControls {...controls} showSelectionNotice={false} />
      </div>
      <div className={styles.mobileSourceControls}>
        <RepositorySourceEntry onOpen={() => setSourceOpen(true)} />
        <ProjectSourceDialog
          {...controls}
          open={sourceOpen}
          onDismiss={() => setSourceOpen(false)}
        />
      </div>
    </>
  );
}

/*** Coordinates the single shared Runtime state with Atlas selection and color persistence edges. */
function useRepositorySourceRuntime(
  props: ProjectSourceFormProps,
  settings: ReturnType<typeof useSettings>,
  setSourceState: (
    value: RepositorySourceState | ((current: RepositorySourceState) => RepositorySourceState)
  ) => void
) {
  const { onSelection } = props;
  const [sourceRuntime] = useState(() =>
    createRepositorySourceRuntime({
      repositories: props.repositories ?? [],
      repositoryColorTones: props.repositoryColorTones ?? [],
      settings,
      source: readSource(props.currentSource),
    })
  );
  const { publish, publishedSelectionKey } = useSelectionPublisher(
    sourceRuntime,
    onSelection,
    setSourceState
  );
  useEffect(() => {
    const subscription = sourceRuntime.stateAdapter.subscribe('repositorySource', () =>
      publish(false)
    );
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [publish, sourceRuntime]);
  const activateWorkspace = useWorkspaceActivation(sourceRuntime, publish, publishedSelectionKey);
  useEffect(() => {
    sourceRuntime.persistColors();
    const subscription = sourceRuntime.stateAdapter.subscribe(
      'repositorySource.colors',
      sourceRuntime.persistColors
    );
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [sourceRuntime]);
  return { ...sourceRuntime, activateWorkspace };
}

/*** Publishes request-relevant Runtime selection changes, optionally superseding the running analysis. */
function useSelectionPublisher(
  sourceRuntime: ReturnType<typeof createRepositorySourceRuntime>,
  onSelection: ProjectSourceFormProps['onSelection'],
  setSourceState: (
    value: RepositorySourceState | ((current: RepositorySourceState) => RepositorySourceState)
  ) => void
) {
  const publishedSelectionKey = useRef(createSelectionKey(sourceRuntime.materializeSelection()));
  const publish = useCallback(
    (supersede: boolean) => {
      sourceRuntime.ensureRepositoryColors();
      const state = sourceRuntime.materializeSelection();
      const selectionKey = createSelectionKey(state);
      if (selectionKey === publishedSelectionKey.current && !supersede) return;
      publishedSelectionKey.current = selectionKey;
      onSelection(supersede ? { ...state, supersede } : state);
      setSourceState(current => ({
        ...current,
        branchSelections: state.branchSelections,
        repositories: state.repositories,
        selectedIds: new Set(state.selectedIds),
        source: state.source,
      }));
    },
    [onSelection, setSourceState, sourceRuntime]
  );
  return { publish, publishedSelectionKey };
}

/*** Restores a saved workspace into Runtime and supersedes the previous analysis; newer activations cancel older ones. */
function useWorkspaceActivation(
  sourceRuntime: ReturnType<typeof createRepositorySourceRuntime>,
  publish: (supersede: boolean) => void,
  publishedSelectionKey: { readonly current: string }
) {
  const activation = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => activation.current?.abort(), []);
  return useCallback(
    (detail: WorkspaceOpenDetail) => {
      activation.current?.abort();
      const controller = new AbortController();
      activation.current = controller;
      const previousKey = publishedSelectionKey.current;
      void restoreSavedWorkspaceAsync({
        detail,
        onRestored: () => {
          // A restored selection that differs from the displayed one supersedes any running analysis.
          if (createSelectionKey(sourceRuntime.materializeSelection()) !== previousKey)
            publish(true);
        },
        runtime: sourceRuntime,
        signal: controller.signal,
      });
    },
    [publish, publishedSelectionKey, sourceRuntime]
  );
}

/*** Creates the request-relevant Runtime projection used to ignore presentation-only updates. */
function createSelectionKey(detail: WorkspaceSelectionEventDetail): string {
  return JSON.stringify({
    branchSelections: detail.branchSelections,
    selectedIds: detail.selectedIds,
    source: detail.source,
  });
}

/*** Open the Runtime-owned source controls from the compact workspace header. */
function RepositorySourceEntry({ onOpen }: { readonly onOpen: () => void }) {
  return (
    <IconButton
      icon={{ name: 'settings-outline' }}
      label="Open repository source and workspace"
      size="m"
      variant="ghost"
      onPress={onOpen}
    />
  );
}

/*** Keep the same mobile source dialog while Runtime owns its repository controls. */
function ProjectSourceDialog({
  authControls,
  open,
  sourceForm,
  onDismiss,
  onWorkspaceOpenChange,
  workspaceOpen,
}: ProjectSourceDialogProps) {
  return (
    <Dialog
      closeOnBackdrop
      description="Choose repositories, manage the saved workspace, and start analysis."
      footer={<Button onPress={onDismiss}>Done</Button>}
      title={
        <WorkspaceDialogTitle
          label="Close repository source"
          title="Repository source"
          onDismiss={onDismiss}
        />
      }
      visible={open}
      width="wide"
      onDismiss={onDismiss}
    >
      <View direction="column" gap="s">
        {authControls}
        <ProjectSourceControls
          sourceForm={sourceForm}
          workspaceOpen={workspaceOpen}
          onWorkspaceOpenChange={onWorkspaceOpenChange}
        />
      </View>
    </Dialog>
  );
}

/*** Materialize the ancillary workspace-control view from the Runtime state snapshot. */
function createSourceFormModel(
  state: RepositorySourceState,
  settings: ReturnType<typeof useSettings>,
  repositoryColorTones: readonly ColorToneDefinition[],
  stateAdapter: ReturnType<typeof createRepositorySourceRuntime>['stateAdapter'],
  setState: (
    value: RepositorySourceState | ((current: RepositorySourceState) => RepositorySourceState)
  ) => void,
  activateWorkspace: (detail: WorkspaceOpenDetail) => void
) {
  const selectedRepositories = state.repositories.filter(repository =>
    state.selectedIds.has(repository.id)
  );
  return {
    activeWorkspaceId: state.activeWorkspaceId,
    branchSelections: state.branchSelections,
    copyRepositoryLinks: () =>
      void navigator.clipboard.writeText(
        selectedRepositories.map(repository => repository.url).join('\n')
      ),
    deleteWorkspace: () => setState(current => ({ ...current, activeWorkspaceId: undefined })),
    openWorkspace: (detail: WorkspaceOpenDetail) => {
      setState(current => ({ ...current, activeWorkspaceId: detail.id }));
      window.history.pushState(null, '', detail.href);
      activateWorkspace(detail);
    },
    repositories: state.repositories,
    repositoryColorTones,
    stateAdapter,
    selectedIds: state.selectedIds,
    selectedRepositories,
    selectionSupported: true,
    settings,
    source: state.source,
  };
}

/*** Initialize only the snapshot surrounding Runtime; selection behavior remains in Runtime. */
function createSourceState(props: ProjectSourceFormProps): RepositorySourceState {
  return {
    activeWorkspaceId: props.activeWorkspaceId,
    branchSelections: {},
    repositories: props.repositories ?? [],
    selectedIds: new Set(
      props.repositories?.filter(repository => repository.selected).map(repository => repository.id)
    ),
    source: readSource(props.currentSource),
  };
}

/*** Normalize the server source into the owner value shown by Runtime. */
function readSource(currentSource: string | undefined): string {
  const value = currentSource?.split('|')[0]?.trim() ?? '';
  try {
    const url = new URL(value);
    return url.hostname === 'github.com' ? (url.pathname.split('/').find(Boolean) ?? '') : value;
  } catch {
    return value.split('/').find(Boolean) ?? value;
  }
}

export interface WorkspaceSelectionEventDetail {
  readonly branchSelections?: Readonly<Record<string, string>>;
  readonly selectedIds: readonly string[];
  readonly source: string;
  /** Marks a saved-workspace activation that replaces, rather than amends, the running analysis. */
  readonly supersede?: boolean;
}

interface RepositorySourceState {
  readonly activeWorkspaceId?: string;
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly selectedIds: ReadonlySet<string>;
  readonly source: string;
}

interface ProjectSourceFormProps {
  readonly activeWorkspaceId?: string;
  readonly renderAuthControls?: (onWorkspaceOpen: () => void) => ReactNode;
  readonly currentSource?: string;
  readonly repositories?: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones?: readonly ColorToneDefinition[];
  readonly selectionRequired?: boolean;
  readonly onSelection: (detail: WorkspaceSelectionEventDetail) => void;
}

interface ProjectSourceDialogProps {
  readonly authControls?: ReactNode;
  readonly open: boolean;
  readonly sourceForm: ReturnType<typeof createSourceFormModel>;
  readonly workspaceOpen: boolean;
  readonly onDismiss: () => void;
  readonly onWorkspaceOpenChange: (open: boolean) => void;
}
