import { TONE_PAIR_CATALOG } from '@ankhorage/color-theory';
import type { StateAdapter } from '@ankhorage/contracts';

import { createBrowserSettings } from '@/features/settings/adapters/outbound/browser/createBrowserSettings';
import { bindRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { createSelectionPublisher } from '@/features/workspace/adapters/inbound/react/createSelectionPublisher';
import { openSettingsStorage } from '@/features/workspace/adapters/inbound/react/openSettingsStorage';
import { readSettingsScope } from '@/features/workspace/adapters/inbound/react/readSettingsScope';
import { toRuntimeColorTone } from '@/features/workspace/adapters/inbound/react/toRuntimeColorTone';

import { isRecord } from './isRecord';

/***
 * Bind the existing repository-source operations to a materialized application's shared state, once
 * per StateAdapter, with color persistence scoped to the open workspace.
 */
export function openRepositorySourceSession(stateAdapter: StateAdapter) {
  const existing = sessions.get(stateAdapter);
  if (existing !== undefined) return existing;
  initializeRepositorySourceState(stateAdapter);
  const readSettings = () =>
    createBrowserSettings(openSettingsStorage(stateAdapter), readSettingsScope(stateAdapter));
  const sourceRuntime = bindRepositorySourceRuntime(stateAdapter, {
    get repositoryColors() {
      return readSettings().repositoryColors;
    },
    setRepositoryColor: (repositoryId, color) =>
      readSettings().setRepositoryColor(repositoryId, color),
  });
  const publisher = createSelectionPublisher(sourceRuntime);
  const publish = (supersede: boolean) => {
    const detail = publisher.takePublication(supersede);
    if (detail === undefined) return;
    void stateAdapter.set('repositorySelection', {
      branchSelections: detail.branchSelections,
      selectedIds: detail.selectedIds,
      source: detail.source,
      supersede: detail.supersede === true,
    });
  };
  const session = { publish, publisher, readSettings, sourceRuntime };
  sessions.set(stateAdapter, session);
  return session;
}

/*** Supply the picker fields that a server-rendered inventory provides to the served workspace. */
function initializeRepositorySourceState(stateAdapter: StateAdapter): void {
  const current = stateAdapter.get('repositorySource');
  void stateAdapter.set('repositorySource', {
    branches: {},
    colors: {},
    colorTones: TONE_PAIR_CATALOG.map(toRuntimeColorTone),
    owner: '',
    pickerOpen: false,
    repositories: [],
    search: '',
    selectionDefault: false,
    selectionOverrides: {},
    ...(current.ok && isRecord(current.data) ? current.data : {}),
  });
}

const sessions = new WeakMap<StateAdapter, RepositorySourceSession>();

interface RepositorySourceSession {
  readonly publisher: ReturnType<typeof createSelectionPublisher>;
  readonly sourceRuntime: ReturnType<typeof bindRepositorySourceRuntime>;
  readonly publish: (supersede: boolean) => void;
  readonly readSettings: () => ReturnType<typeof createBrowserSettings>;
}
