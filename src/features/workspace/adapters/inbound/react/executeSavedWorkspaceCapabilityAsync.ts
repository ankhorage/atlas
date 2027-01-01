import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import {
  applyWorkspacePresentationSettings,
  readWorkspacePresentationSettings,
} from '@/features/workspace/adapters/inbound/react/applyWorkspacePresentationSettings';
import { createWorkspaceDefinition } from '@/features/workspace/adapters/inbound/react/createWorkspaceDefinition';
import { createWorkspaceId } from '@/features/workspace/adapters/inbound/react/createWorkspaceId';
import { createWorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/createWorkspaceOpenDetail';
import { hasUnsavedWorkspaceChanges } from '@/features/workspace/adapters/inbound/react/hasUnsavedWorkspaceChanges';
import { openRepositorySourceSession } from '@/features/workspace/adapters/inbound/react/openRepositorySourceSession';
import { openWorkspaceAnalysisSession } from '@/features/workspace/adapters/inbound/react/openWorkspaceAnalysisSession';
import { readActiveWorkspaceId } from '@/features/workspace/adapters/inbound/react/readActiveWorkspaceId';
import { restoreSavedWorkspaceAsync } from '@/features/workspace/adapters/inbound/react/restoreSavedWorkspaceAsync';
import { saveSelectionOnAuthRedirect } from '@/features/workspace/adapters/inbound/react/saveSelectionOnAuthRedirect';
import type { WorkspaceRestoreDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import { createBrowserWorkspaceSessionStore } from '@/features/workspace/adapters/outbound/browser/createBrowserWorkspaceSessionStore';
import { createBrowserWorkspaceStore } from '@/features/workspace/adapters/outbound/browser/createBrowserWorkspaceStore';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';
import type { WorkspaceDefinition } from '@/types/workspace';

import { isRecord } from './isRecord';

/*** Run the existing browser-local saved-workspace operations for manifest-declared controls. */
export function executeSavedWorkspaceCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  if (args.capability === 'savedWorkspaces.load') loadSavedWorkspaces(stateAdapter);
  else if (args.capability === 'savedWorkspaces.open')
    openSavedWorkspace(stateAdapter, readId(args.input));
  else if (args.capability === 'savedWorkspaces.save') saveWorkspace(stateAdapter, false);
  else if (args.capability === 'savedWorkspaces.saveAs') saveWorkspace(stateAdapter, true);
  else if (args.capability === 'savedWorkspaces.rename') renameWorkspace(stateAdapter);
  else if (args.capability === 'savedWorkspaces.delete') deleteWorkspace(stateAdapter);
  else
    return Promise.resolve({
      diagnostics: [
        {
          code: 'missing-operation',
          message: `Unsupported workspace capability '${args.capability}'.`,
          severity: 'error',
        },
      ],
      ok: false,
    });
  return Promise.resolve({ data: null, ok: true });
}

/*** Publish the definitions once and restore the selection this page load has to continue with. */
function loadSavedWorkspaces(stateAdapter: StateAdapter): void {
  if (loadedStates.has(stateAdapter)) return;
  loadedStates.add(stateAdapter);
  publishDefinitions(stateAdapter, readStore().load());
  saveSelectionOnAuthRedirect(openRepositorySourceSession(stateAdapter).sourceRuntime);
  stateAdapter.subscribe('repositorySource', () => publishUnsavedState(stateAdapter));
  stateAdapter.subscribe('workspaceSettings.revision', () => publishUnsavedState(stateAdapter));
  const redirected = createBrowserWorkspaceSessionStore(window.sessionStorage).consume();
  const requested = new URLSearchParams(window.location.search).get('workspace');
  const definition = readDefinition(requested ?? undefined);
  if (definition !== undefined) void stateAdapter.set('savedWorkspaces.activeId', definition.id);
  if (definition !== undefined) applyDefinitionSettings(stateAdapter, definition);
  const detail =
    redirected === undefined
      ? definition && createWorkspaceOpenDetail(definition)
      : {
          ...redirected,
          repositoryColors:
            openRepositorySourceSession(stateAdapter).readSettings().repositoryColors,
        };
  if (detail !== undefined) activateWorkspace(stateAdapter, detail);
}

/*** Open one saved definition and keep its identity in the page address for the next load. */
function openSavedWorkspace(stateAdapter: StateAdapter, id: string | undefined): void {
  const definition = readDefinition(id);
  if (definition === undefined) return;
  void stateAdapter.set('savedWorkspaces.activeId', definition.id);
  window.history.pushState(null, '', createWorkspaceOpenDetail(definition).href);
  applyDefinitionSettings(stateAdapter, definition);
  activateWorkspace(stateAdapter, createWorkspaceOpenDetail(definition));
}

/*** Restore a definition's saved graph presentation and repository colors. */
function applyDefinitionSettings(
  stateAdapter: StateAdapter,
  definition: WorkspaceDefinition
): void {
  applyWorkspacePresentationSettings(
    openRepositorySourceSession(stateAdapter).readSettings(),
    definition.settings
  );
}

/*** Restore one selection into the shared state; a newer activation cancels an older one. */
function activateWorkspace(stateAdapter: StateAdapter, detail: WorkspaceRestoreDetail): void {
  const { publish, publisher, sourceRuntime } = openRepositorySourceSession(stateAdapter);
  activations.get(stateAdapter)?.abort();
  const controller = new AbortController();
  activations.set(stateAdapter, controller);
  const previousKey = publisher.publishedSelectionKey();
  const analysis = openWorkspaceAnalysisSession(stateAdapter);
  analysis.claim();
  void stateAdapter.set('savedWorkspaces.message', '');
  if (!isWorkspaceSelectionSource(detail.source)) {
    // Several sources or a repository URL have no picker diff; load them as a whole.
    void analysis
      .loadAsync({
        branchSelections: detail.branchSelections,
        repositoryIds: [],
        source: withExclusions(detail),
      })
      .then(loaded => {
        if (!loaded && !controller.signal.aborted) reportRestoreFailure(stateAdapter);
      });
    return;
  }
  void restoreSavedWorkspaceAsync({
    detail,
    onRestored: () => {
      if (publisher.isRestoredSelectionNew(previousKey)) publish(true);
    },
    runtime: sourceRuntime,
    signal: controller.signal,
  }).then(restored => {
    if (!restored && !controller.signal.aborted) reportRestoreFailure(stateAdapter);
  });
}

/*** Encode saved exclusions in the source query format the server already accepts. */
function withExclusions(detail: WorkspaceRestoreDetail): string {
  return detail.excludedRepositoryIds.length === 0
    ? detail.source
    : `${detail.source}|exclude=${detail.excludedRepositoryIds.join(',')}`;
}

/*** Tell the saved-workspace controls that the selection could not be restored. */
function reportRestoreFailure(stateAdapter: StateAdapter): void {
  void stateAdapter.set(
    'savedWorkspaces.message',
    'This workspace selection could not be restored.'
  );
}

/*** Save the current selection under either the open or a newly named workspace. */
function saveWorkspace(stateAdapter: StateAdapter, saveAs: boolean): void {
  const definitions = readStore().load();
  const existing = readDefinition(readActiveWorkspaceId(stateAdapter));
  const name = window.prompt(saveAs ? 'Save workspace as' : 'Workspace name');
  if (name === null || name.trim() === '') return;
  const session = openRepositorySourceSession(stateAdapter);
  const selection = session.sourceRuntime.materializeSelection();
  const workspace = createWorkspaceDefinition({
    branchSelections: selection.branchSelections,
    id: saveAs || existing === undefined ? createWorkspaceId(name, definitions) : existing.id,
    name: name.trim(),
    repositories: selection.repositories,
    selectedIds: new Set(selection.selectedIds),
    settings: readWorkspacePresentationSettings(session.readSettings()),
    source: selection.source,
  });
  if (workspace === null) {
    window.alert('Enter a GitHub owner or repository before saving a workspace.');
    return;
  }
  publishDefinitions(stateAdapter, readStore().apply({ kind: 'save', workspace }));
  openSavedWorkspace(stateAdapter, workspace.id);
}

/*** Rename only the open persisted definition. */
function renameWorkspace(stateAdapter: StateAdapter): void {
  const current = readDefinition(readActiveWorkspaceId(stateAdapter));
  if (current === undefined) return;
  const name = window.prompt('Rename workspace', current.name);
  if (name === null || name.trim() === '') return;
  publishDefinitions(
    stateAdapter,
    readStore().apply({ kind: 'rename', id: current.id, name: name.trim() })
  );
}

/*** Require confirmation before deleting the open workspace and returning to an unsaved view. */
function deleteWorkspace(stateAdapter: StateAdapter): void {
  const current = readDefinition(readActiveWorkspaceId(stateAdapter));
  if (current === undefined || !window.confirm(`Delete workspace “${current.name}”?`)) return;
  publishDefinitions(stateAdapter, readStore().apply({ kind: 'delete', id: current.id }));
  window.history.replaceState(null, '', '/');
  void stateAdapter.set('savedWorkspaces.activeId', '');
  publishUnsavedState(stateAdapter);
}

/*** Project the persisted definitions into the choices the manifest Select renders. */
function publishDefinitions(
  stateAdapter: StateAdapter,
  definitions: readonly WorkspaceDefinition[]
): void {
  void stateAdapter.set('savedWorkspaces.options', [
    { label: 'Unsaved workspace', value: '' },
    ...definitions.map(definition => ({ label: definition.name, value: definition.id })),
  ]);
  publishUnsavedState(stateAdapter);
}

/*** Flag differences between the current selection and the open definition. */
function publishUnsavedState(stateAdapter: StateAdapter): void {
  const session = openRepositorySourceSession(stateAdapter);
  const selection = session.sourceRuntime.materializeSelection();
  const unsaved =
    !selection.pending &&
    hasUnsavedWorkspaceChanges(
      readDefinition(readActiveWorkspaceId(stateAdapter)),
      { ...selection, selectedIds: new Set(selection.selectedIds) },
      readWorkspacePresentationSettings(session.readSettings())
    );
  const current = stateAdapter.get('savedWorkspaces.unsaved');
  if (!current.ok || current.data !== unsaved)
    void stateAdapter.set('savedWorkspaces.unsaved', unsaved);
}

/*** Look one definition up in browser persistence. */
function readDefinition(id: string | undefined): undefined | WorkspaceDefinition {
  return readStore()
    .load()
    .find(definition => definition.id === id);
}

/*** Use the same browser-local definitions as the served workspace. */
function readStore() {
  return createBrowserWorkspaceStore(window.localStorage);
}

/*** Read the chosen definition identity from the manifest event input. */
function readId(input: RuntimeCapabilityExecutionArgs['input']): string | undefined {
  return isRecord(input) && typeof input.id === 'string' ? input.id : undefined;
}

const loadedStates = new WeakSet<StateAdapter>();
const activations = new WeakMap<StateAdapter, AbortController>();
