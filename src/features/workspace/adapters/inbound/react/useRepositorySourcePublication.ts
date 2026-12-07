'use client';
import { useCallback, useEffect, useRef } from 'react';

import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import type {
  RepositorySourceState,
  WorkspaceSelectionEventDetail,
} from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import { restoreSavedWorkspaceAsync } from '@/features/workspace/adapters/inbound/react/restoreSavedWorkspaceAsync';
import { useDefaultBranchInitialization } from '@/features/workspace/adapters/inbound/react/useDefaultBranchInitialization';
import type { WorkspaceRestoreDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';

/*** Connects the shared Runtime state to the Atlas selection stream and returns the saved-workspace activation. */
export function useRepositorySourcePublication(
  sourceRuntime: ReturnType<typeof createRepositorySourceRuntime>,
  onSelection: (detail: WorkspaceSelectionEventDetail) => void,
  setSourceState: (
    value: RepositorySourceState | ((current: RepositorySourceState) => RepositorySourceState)
  ) => void
) {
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
  useDefaultBranchInitialization(sourceRuntime.stateAdapter);
  return useWorkspaceActivation(sourceRuntime, publish, publishedSelectionKey);
}

/*** Publishes request-relevant Runtime selection changes, optionally superseding the running analysis. */
function useSelectionPublisher(
  sourceRuntime: ReturnType<typeof createRepositorySourceRuntime>,
  onSelection: (detail: WorkspaceSelectionEventDetail) => void,
  setSourceState: (
    value: RepositorySourceState | ((current: RepositorySourceState) => RepositorySourceState)
  ) => void
) {
  const publishedSelectionKey = useRef(createSelectionKey(sourceRuntime.materializeSelection()));
  const deferredSupersede = useRef(false);
  const publish = useCallback(
    (supersede: boolean) => {
      sourceRuntime.ensureRepositoryColors();
      const { pending, ...state } = sourceRuntime.materializeSelection();
      const selectionKey = createSelectionKey(state);
      // A chosen branch cannot be compared with the analyzed one until its default is known.
      if (pending) deferredSupersede.current ||= supersede;
      const replaces = !pending && (supersede || deferredSupersede.current);
      if (replaces) deferredSupersede.current = false;
      if (pending || (selectionKey === publishedSelectionKey.current && !replaces)) return;
      publishedSelectionKey.current = selectionKey;
      onSelection(replaces ? { ...state, supersede: true } : state);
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
    (detail: WorkspaceRestoreDetail) => {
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
