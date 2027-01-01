import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/workspaceSelectionTypes';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

/*** Publishes only request-relevant selection changes, optionally superseding the running analysis. */
export function createSelectionPublisher(sourceRuntime: SelectionSource) {
  let publishedKey = createSelectionKey(sourceRuntime.materializeSelection());
  let deferredSupersede = false;
  /** Return the selection that has to be published now, if the request changed. */
  const takePublication = (supersede: boolean): PublishedSelection | undefined => {
    sourceRuntime.ensureRepositoryColors();
    const { pending, ...state } = sourceRuntime.materializeSelection();
    const selectionKey = createSelectionKey(state);
    // A chosen branch cannot be compared with the analyzed one until its default is known.
    if (pending) deferredSupersede ||= supersede;
    const replaces = !pending && (supersede || deferredSupersede);
    if (replaces) deferredSupersede = false;
    if (pending || (selectionKey === publishedKey && !replaces)) return undefined;
    publishedKey = selectionKey;
    return replaces ? { ...state, supersede: true } : state;
  };
  return {
    /** A restored selection that differs from the published one supersedes any running analysis. */
    isRestoredSelectionNew: (previousKey: string) =>
      createSelectionKey(sourceRuntime.materializeSelection()) !== previousKey,
    publishedSelectionKey: () => publishedKey,
    takePublication,
  };
}

/*** Creates the request-relevant Runtime projection used to ignore presentation-only updates. */
function createSelectionKey(detail: WorkspaceSelectionEventDetail): string {
  return JSON.stringify({
    branchSelections: detail.branchSelections,
    selectedIds: detail.selectedIds,
    source: detail.source,
  });
}

interface PublishedSelection extends WorkspaceSelectionEventDetail {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly repositories: readonly WorkspaceRepositoryOption[];
}

interface SelectionSource {
  readonly ensureRepositoryColors: () => void;
  readonly materializeSelection: () => PublishedSelection & { readonly pending: boolean };
}
