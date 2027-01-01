import type { StateAdapter, StateValue } from '@ankhorage/contracts';

import {
  createWorkspaceSelectionController,
  type LiveWorkspace,
} from '@/features/workspace/adapters/inbound/react/createWorkspaceSelectionController';
import { openRepositorySourceSession } from '@/features/workspace/adapters/inbound/react/openRepositorySourceSession';
import { requestWorkspaceRetryAsync } from '@/features/workspace/adapters/inbound/react/requestWorkspaceRetryAsync';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/workspaceSelectionTypes';
import {
  createBrowserWorkspaceGraphCache,
  createWorkspaceGraphCacheKey,
} from '@/features/workspace/adapters/outbound/browser/createBrowserWorkspaceGraphCache';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';

import { isRecord } from './isRecord';
import { isRepositoryOption } from './isRepositoryOption';
import { readRuntimeValue } from './readRuntimeValue';

/***
 * Hold the analyzed workspace of a materialized application in shared Runtime state, once per
 * StateAdapter: the authorized load of an address or saved source, and the streamed selection changes.
 */
export function openWorkspaceAnalysisSession(stateAdapter: StateAdapter) {
  const existing = analysisSessions.get(stateAdapter);
  if (existing !== undefined) return existing;
  const session = createWorkspaceAnalysisSession(stateAdapter);
  analysisSessions.set(stateAdapter, session);
  return session;
}

/*** Compose one session over the shared state. */
function createWorkspaceAnalysisSession(stateAdapter: StateAdapter) {
  let loading: AbortController | undefined;
  let claimed = false;
  const store = createWorkspaceStore(stateAdapter);
  let controller = store.createIdleController();
  store.publish(EMPTY_WORKSPACE, undefined, false);

  /** Replace the shown workspace with the authorized result of one source. */
  const loadAsync = async (request: WorkspaceLoadInput): Promise<boolean> => {
    claimed = true;
    loading?.abort();
    const abort = new AbortController();
    loading = abort;
    controller.dispose();
    // A selection made while this load runs has to be analyzed as a new one.
    controller = store.createIdleController();
    const cached = readCachedGraph(request);
    store.publish(cached ?? EMPTY_WORKSPACE, request.source, cached === undefined);
    const result = await requestWorkspaceAsync(request, abort.signal);
    if (abort.signal.aborted) return false;
    loading = undefined;
    const picker = readPickerSelection(request, result);
    const live = toLiveWorkspace(result, picker);
    const { selection } = live;
    controller = store.createController(
      selection?.source ?? '',
      selection?.repositoryIds ?? [],
      live
    );
    store.publish(live, result.currentSource ?? request.source, false);
    // Filling the picker publishes a selection, so its controller has to be in place first.
    if (picker !== undefined) populatePicker(stateAdapter, request, picker);
    return result.workspace.ok || result.repositories !== undefined;
  };

  stateAdapter.subscribe('repositorySelection', () => {
    const detail = readSelection(stateAdapter);
    if (detail === undefined) return;
    loading?.abort();
    loading = undefined;
    controller.setWorkspace(readLiveWorkspace(stateAdapter));
    controller.select(detail);
  });

  return {
    /** A saved workspace or redirect restore replaces the load of the page address. */
    claim: () => {
      claimed = true;
    },
    isClaimed: () => claimed,
    loadAsync,
    retryAsync: createWorkspaceRetry(stateAdapter, store.update),
  };
}

/*** Publish the analyzed workspace to shared state and create the controllers that update it. */
function createWorkspaceStore(stateAdapter: StateAdapter) {
  const publish = (live: LiveWorkspace, currentSource: string | undefined, pending: boolean) => {
    void stateAdapter.set(
      'workspaceAnalysis',
      toStateValue({ currentSource, live, loading: pending })
    );
    if (!pending) saveGraph(live);
  };
  const update: WorkspaceUpdate = value => {
    const current = readLiveWorkspace(stateAdapter);
    const next = typeof value === 'function' ? value(current) : value;
    publish(next, next.selection?.source ?? readCurrentSource(stateAdapter), false);
  };
  const createController = (source: string, selectedIds: readonly string[], live: LiveWorkspace) =>
    createWorkspaceSelectionController({
      initialSelectedIds: selectedIds,
      initialSource: source,
      liveWorkspace: live,
      setLiveWorkspace: update,
    });
  return {
    createController,
    createIdleController: () => createController('', [], EMPTY_WORKSPACE),
    publish,
    update,
  };
}

/*** Retry one failed repository of the shown workspace. */
function createWorkspaceRetry(stateAdapter: StateAdapter, update: WorkspaceUpdate) {
  const retry = { current: 0 };
  return (repositoryId: string) => {
    const live = readLiveWorkspace(stateAdapter);
    return requestWorkspaceRetryAsync(
      live.runtimeId,
      repositoryId,
      live.projectName,
      retry,
      update
    );
  };
}

/*** Combine one load result with the selection shown in the picker. */
function toLiveWorkspace(
  result: WorkspaceLoadResponse,
  picker: ReturnType<typeof readPickerSelection>
): LiveWorkspace {
  return {
    projectName: result.projectName,
    repositoryStatuses: result.repositoryStatuses,
    runtimeId: result.runtimeId,
    selection: picker && {
      repositoryIds: picker.selected.map(repository => repository.id).toSorted(),
      source: picker.owner,
    },
    selectionRequired: result.selectionRequired,
    workspace: result.workspace,
  };
}

/*** Read the workspace the application currently shows. */
function readLiveWorkspace(stateAdapter: StateAdapter): LiveWorkspace {
  const value = readRuntimeValue(stateAdapter, 'workspaceAnalysis.live');
  return isRecord(value) && isRecord(value.workspace)
    ? (value as unknown as LiveWorkspace)
    : EMPTY_WORKSPACE;
}

/*** Read the source the shown workspace was requested for. */
function readCurrentSource(stateAdapter: StateAdapter): string | undefined {
  const value = readRuntimeValue(stateAdapter, 'workspaceAnalysis.currentSource');
  return typeof value === 'string' ? value : undefined;
}

/*** Read the selection the repository picker published. */
function readSelection(stateAdapter: StateAdapter): undefined | WorkspaceSelectionEventDetail {
  const value = readRuntimeValue(stateAdapter, 'repositorySelection');
  return isRecord(value) && Array.isArray(value.selectedIds) && typeof value.source === 'string'
    ? (value as unknown as WorkspaceSelectionEventDetail)
    : undefined;
}

/*** Request one workspace from the same-origin server boundary. */
async function requestWorkspaceAsync(
  request: WorkspaceLoadInput,
  signal: AbortSignal
): Promise<WorkspaceLoadResponse> {
  const query = new URLSearchParams();
  if (request.source !== undefined) query.set('source', request.source);
  if (request.repositoryIds.length > 0) query.set('repositories', request.repositoryIds.join(','));
  try {
    const response = await fetch(`/api/workspace/load?${query}`, { signal });
    const value: unknown = response.ok ? await response.json() : undefined;
    if (isWorkspaceLoadResponse(value)) return value;
  } catch {
    // The failure is shown as the workspace's own load error below.
  }
  return {
    projectName: '{unknown}',
    workspace: { error: 'Unable to load the workspace.', ok: false },
  };
}

/*** Confirm the load response before it replaces the shown workspace. */
function isWorkspaceLoadResponse(value: unknown): value is WorkspaceLoadResponse {
  return (
    isRecord(value) &&
    typeof value.projectName === 'string' &&
    isRecord(value.workspace) &&
    typeof value.workspace.ok === 'boolean'
  );
}

/*** Read the discovered repositories and the analyzed selection of one load result. */
function readPickerSelection(request: WorkspaceLoadInput, result: WorkspaceLoadResponse) {
  const { repositories } = result;
  if (!Array.isArray(repositories) || !repositories.every(isRepositoryOption)) return undefined;
  const [source] = (result.currentSource ?? request.source ?? '').split('|');
  return {
    owner: isWorkspaceSelectionSource(source) ? source.toLowerCase() : source,
    repositories,
    selected: repositories.filter(repository => repository.selected),
  };
}

/*** Show the discovered repositories in the picker. */
function populatePicker(
  stateAdapter: StateAdapter,
  request: WorkspaceLoadInput,
  picker: NonNullable<ReturnType<typeof readPickerSelection>>
): void {
  const session = openRepositorySourceSession(stateAdapter);
  session.sourceRuntime.restoreWorkspace({
    branchSelections: request.branchSelections ?? {},
    excludedRepositoryIds: picker.repositories
      .filter(repository => !repository.selected)
      .map(repository => repository.id),
    owner: picker.owner,
    repositories: picker.repositories,
    repositoryColors: session.readSettings().repositoryColors,
  });
}

/*** Restore the last successful graph of the same selection while it is analyzed again. */
function readCachedGraph(request: WorkspaceLoadInput): LiveWorkspace | undefined {
  if (request.source === undefined || request.repositoryIds.length === 0) return undefined;
  const cached = createBrowserWorkspaceGraphCache(window.localStorage).load(
    createWorkspaceGraphCacheKey(request.source.split('|')[0], request.repositoryIds)
  );
  return cached === undefined
    ? undefined
    : {
        projectName: cached.projectName,
        repositoryStatuses: undefined,
        runtimeId: undefined,
        workspace: cached.workspace,
      };
}

/*** Keep the successful graph of one analyzed selection for the next load. */
function saveGraph(live: LiveWorkspace): void {
  const { selection, workspace } = live;
  if (!workspace.ok || selection === undefined || selection.repositoryIds.length === 0) return;
  createBrowserWorkspaceGraphCache(window.localStorage).save({
    key: createWorkspaceGraphCacheKey(selection.source, selection.repositoryIds),
    projectName: live.projectName,
    version: 1,
    workspace,
  });
}

/*** Drop absent fields so the value satisfies the serializable state contract. */
function toStateValue(value: unknown): StateValue {
  return JSON.parse(JSON.stringify(value)) as StateValue;
}

const EMPTY_WORKSPACE: LiveWorkspace = {
  projectName: '',
  repositoryStatuses: undefined,
  runtimeId: undefined,
  selectionRequired: true,
  workspace: { error: 'Choose one or more repositories to inspect.', ok: false },
};
const analysisSessions = new WeakMap<
  StateAdapter,
  ReturnType<typeof createWorkspaceAnalysisSession>
>();

type WorkspaceUpdate = (value: ((current: LiveWorkspace) => LiveWorkspace) | LiveWorkspace) => void;

interface WorkspaceLoadInput {
  readonly repositoryIds: readonly string[];
  readonly source: string | undefined;
  readonly branchSelections?: Readonly<Record<string, string>>;
}

interface WorkspaceLoadResponse {
  readonly projectName: string;
  readonly workspace: LiveWorkspace['workspace'];
  readonly currentSource?: string;
  readonly repositories?: unknown;
  readonly repositoryStatuses?: LiveWorkspace['repositoryStatuses'];
  readonly runtimeId?: string;
  readonly selectionRequired?: boolean;
}
