'use client';
import { type ReactNode, useEffect, useRef, useState } from 'react';

import type { ColorToneDefinition } from '@ankhorage/zora';
import { Button } from '@ankhorage/zora/web/button';
import { IconButton } from '@ankhorage/zora/web/icon-button';
import { Modal } from '@ankhorage/zora/web/modal';
import { Pressable } from '@ankhorage/zora/web/pressable';
import { Surface } from '@ankhorage/zora/web/surface';
import { Text } from '@ankhorage/zora/web/text';
import { View } from '@ankhorage/zora/web/view';

import { useSettings } from '@/features/settings/adapters/inbound/react/useSettings';
import { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { ProjectSourceControls } from '@/features/workspace/adapters/inbound/react/ProjectSourceControls';
import { useAuthRedirectWorkspaceRestore } from '@/features/workspace/adapters/inbound/react/useAuthRedirectWorkspaceRestore';
import { useMobileWorkspace } from '@/features/workspace/adapters/inbound/react/useMobileWorkspace';
import { useRepositorySourcePublication } from '@/features/workspace/adapters/inbound/react/useRepositorySourcePublication';
import { WorkspaceSettingsRestore } from '@/features/workspace/adapters/inbound/react/WorkspaceControls';
import type { WorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import { WorkspaceModalTitle } from '@/features/workspace/adapters/inbound/react/WorkspaceModalTitle';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

import styles from './WorkspaceHeader.module.css';

/*** Hosts the Runtime-owned repository picker alongside the existing workspace management controls. */
export function ProjectSourceForm(props: ProjectSourceFormProps) {
  const settings = useSettings();
  // Both layouts share one Runtime state, so the hidden desktop controls must not mount picker overlays on mobile.
  const mobile = useMobileWorkspace();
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
      {mobile ? null : (
        <div className={styles.desktopSourceControls}>
          {authControls}
          <ProjectSourceControls {...controls} showSelectionNotice={false} />
        </div>
      )}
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
    value: ((current: RepositorySourceState) => RepositorySourceState) | RepositorySourceState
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
  const activateWorkspace = useRepositorySourcePublication(
    sourceRuntime,
    onSelection,
    setSourceState
  );
  useAuthRedirectWorkspaceRestore({
    activateWorkspace,
    repositoryColors: settings.repositoryColors,
    sourceRuntime,
  });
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

/*** Keeps the mobile source presentation controlled while composing ZORA's native-semantic modal. */
function ProjectSourceDialog({
  authControls,
  open,
  sourceForm,
  onDismiss,
  onWorkspaceOpenChange,
  workspaceOpen,
}: ProjectSourceDialogProps) {
  const requestClose = useEscapeDismissal(sourceForm.stateAdapter, open, onDismiss);
  return (
    <Modal transparent visible={open} onRequestClose={requestClose}>
      <View style={modalOverlayStyle}>
        <Pressable
          accessibilityLabel="Dismiss repository source backdrop"
          style={modalBackdropStyle}
          onPress={onDismiss}
        />
        <Surface radius="l" style={modalSurfaceStyle} variant="raised">
          <View direction="column" gap="s">
            <WorkspaceModalTitle
              label="Close repository source"
              title="Repository source"
              onDismiss={onDismiss}
            />
            <Text>Choose repositories, manage the saved workspace, and start analysis.</Text>
            {authControls}
            <ProjectSourceControls
              sourceForm={sourceForm}
              workspaceOpen={workspaceOpen}
              onWorkspaceOpenChange={onWorkspaceOpenChange}
            />
            <Button onPress={onDismiss}>Done</Button>
          </View>
        </Surface>
      </View>
    </Modal>
  );
}

/*** Lets one Escape press close only the open repository picker, because the picker dismisses on keydown while the Modal requests close on keyup. */
function useEscapeDismissal(
  stateAdapter: ReturnType<typeof createRepositorySourceRuntime>['stateAdapter'],
  open: boolean,
  onDismiss: () => void
): () => void {
  const pickerClosedByEscape = useRef(false);
  useEffect(() => {
    if (!open) return undefined;
    const recordPickerState = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const pickerOpen = stateAdapter.get('repositorySource.pickerOpen');
      pickerClosedByEscape.current = pickerOpen.ok && pickerOpen.data === true;
    };
    document.addEventListener('keydown', recordPickerState, true);
    return () => document.removeEventListener('keydown', recordPickerState, true);
  }, [open, stateAdapter]);
  return () => {
    const keepOpen = pickerClosedByEscape.current;
    pickerClosedByEscape.current = false;
    if (!keepOpen) onDismiss();
  };
}

const modalOverlayStyle = {
  alignItems: 'center',
  flex: 1,
  justifyContent: 'center',
  padding: 16,
} as const;

const modalBackdropStyle = {
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  bottom: 0,
  left: 0,
  position: 'absolute' as const,
  right: 0,
  top: 0,
} as const;

const modalSurfaceStyle = {
  maxHeight: '100%',
  maxWidth: 960,
  padding: 24,
  width: '100%',
} as const;

/*** Materialize the ancillary workspace-control view from the Runtime state snapshot. */
function createSourceFormModel(
  state: RepositorySourceState,
  settings: ReturnType<typeof useSettings>,
  repositoryColorTones: readonly ColorToneDefinition[],
  stateAdapter: ReturnType<typeof createRepositorySourceRuntime>['stateAdapter'],
  setState: (
    value: ((current: RepositorySourceState) => RepositorySourceState) | RepositorySourceState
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
  readonly selectedIds: readonly string[];
  readonly source: string;
  readonly branchSelections?: Readonly<Record<string, string>>;
  /** The discovered default branch of each selected repository whose default is known. */
  readonly defaultBranches?: Readonly<Record<string, string>>;
  /** Marks a saved-workspace activation that replaces, rather than amends, the running analysis. */
  readonly supersede?: boolean;
}

export interface RepositorySourceState {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly selectedIds: ReadonlySet<string>;
  readonly source: string;
  readonly activeWorkspaceId?: string;
}

interface ProjectSourceFormProps {
  readonly activeWorkspaceId?: string;
  readonly currentSource?: string;
  readonly repositories?: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones?: readonly ColorToneDefinition[];
  readonly selectionRequired?: boolean;
  readonly onSelection: (detail: WorkspaceSelectionEventDetail) => void;
  readonly renderAuthControls?: (onWorkspaceOpen: () => void) => ReactNode;
}

interface ProjectSourceDialogProps {
  readonly open: boolean;
  readonly sourceForm: ReturnType<typeof createSourceFormModel>;
  readonly workspaceOpen: boolean;
  readonly authControls?: ReactNode;
  readonly onDismiss: () => void;
  readonly onWorkspaceOpenChange: (open: boolean) => void;
}
