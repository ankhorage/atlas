'use client';
import type { ColorToneDefinition } from '@ankhorage/zora';
import { Button } from '@ankhorage/zora/web/button';
import { Dialog } from '@ankhorage/zora/web/dialog';
import { IconButton } from '@ankhorage/zora/web/icon-button';
import { View } from '@ankhorage/zora/web/view';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import { useSettings } from '@/features/settings/adapters/inbound/react/useSettings';
import { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { ProjectSourceControls } from '@/features/workspace/adapters/inbound/react/ProjectSourceControls';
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
    setSourceState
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
  const publishedSelectionKey = useRef(createSelectionKey(sourceRuntime.materializeSelection()));
  useEffect(() => {
    const publish = () => {
      sourceRuntime.ensureRepositoryColors();
      const state = sourceRuntime.materializeSelection();
      const selectionKey = createSelectionKey(state);
      if (selectionKey === publishedSelectionKey.current) return;
      publishedSelectionKey.current = selectionKey;
      onSelection(state);
      setSourceState(current => ({
        ...current,
        branchSelections: state.branchSelections,
        repositories: state.repositories,
        selectedIds: new Set(state.selectedIds),
        source: state.source,
      }));
    };
    const subscription = sourceRuntime.stateAdapter.subscribe('repositorySource', publish);
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [onSelection, setSourceState, sourceRuntime]);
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
  return sourceRuntime;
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
  ) => void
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
