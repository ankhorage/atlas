'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { createSelectionPublisher } from '@/features/workspace/adapters/inbound/react/createSelectionPublisher';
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
    value: ((current: RepositorySourceState) => RepositorySourceState) | RepositorySourceState
  ) => void
) {
  const { publish, publisher } = useSelectionPublisher(sourceRuntime, onSelection, setSourceState);
  useEffect(() => {
    const subscription = sourceRuntime.stateAdapter.subscribe('repositorySource', () =>
      publish(false)
    );
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [publish, sourceRuntime]);
  useDefaultBranchInitialization(sourceRuntime.stateAdapter);
  return useWorkspaceActivation(sourceRuntime, publish, publisher);
}

/*** Publishes request-relevant Runtime selection changes into the Atlas analysis stream. */
function useSelectionPublisher(
  sourceRuntime: ReturnType<typeof createRepositorySourceRuntime>,
  onSelection: (detail: WorkspaceSelectionEventDetail) => void,
  setSourceState: (
    value: ((current: RepositorySourceState) => RepositorySourceState) | RepositorySourceState
  ) => void
) {
  const [publisher] = useState(() => createSelectionPublisher(sourceRuntime));
  const publish = useCallback(
    (supersede: boolean) => {
      const detail = publisher.takePublication(supersede);
      if (detail === undefined) return;
      onSelection(detail);
      setSourceState(current => ({
        ...current,
        branchSelections: detail.branchSelections,
        repositories: detail.repositories,
        selectedIds: new Set(detail.selectedIds),
        source: detail.source,
      }));
    },
    [onSelection, publisher, setSourceState]
  );
  return { publish, publisher };
}

/*** Restores a saved workspace into Runtime and supersedes the previous analysis; newer activations cancel older ones. */
function useWorkspaceActivation(
  sourceRuntime: ReturnType<typeof createRepositorySourceRuntime>,
  publish: (supersede: boolean) => void,
  publisher: ReturnType<typeof createSelectionPublisher>
) {
  const activation = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => activation.current?.abort(), []);
  return useCallback(
    (detail: WorkspaceRestoreDetail) => {
      activation.current?.abort();
      const controller = new AbortController();
      activation.current = controller;
      const previousKey = publisher.publishedSelectionKey();
      void restoreSavedWorkspaceAsync({
        detail,
        onRestored: () => {
          if (publisher.isRestoredSelectionNew(previousKey)) publish(true);
        },
        runtime: sourceRuntime,
        signal: controller.signal,
      });
    },
    [publish, publisher, sourceRuntime]
  );
}
