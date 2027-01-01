'use client';
import type { StateAdapter } from '@ankhorage/contracts';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { createRuntimeRepositoryColor } from '@/features/workspace/adapters/inbound/react/createRuntimeRepositoryColor';
import { toRuntimeColorTone } from '@/features/workspace/adapters/inbound/react/toRuntimeColorTone';
import { toRuntimeRepository } from '@/features/workspace/adapters/inbound/react/toRuntimeRepository';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/workspaceSelectionTypes';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { SettingsContextValue } from '@/types/settings';

import { isRecord } from './isRecord';
import { isRepositoryColorState } from './isRepositoryColorState';
import { isRepositoryOption } from './isRepositoryOption';
import { isRepositorySourceState } from './isRepositorySourceState';

/*** Creates the one Runtime state authority shared by desktop and mobile repository controls. */
export function createRepositorySourceRuntime(input: RepositorySourceRuntimeInput) {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: {
      repositorySource: {
        branches: {},
        owner: input.source,
        colors: Object.fromEntries(
          input.repositories.map(toRuntimeRepositoryColor(input.settings))
        ),
        colorTones: input.repositoryColorTones.map(toRuntimeColorTone),
        pickerOpen: false,
        repositories: input.repositories.map(repository => ({
          ...toRuntimeRepository(repository),
          selected: repository.selected,
        })),
        search: '',
        selectionDefault: false,
        selectionOverrides: Object.fromEntries(
          input.repositories
            .filter(repository => repository.selected)
            .map(repository => [repository.id, true])
        ),
      },
    },
  });
  return bindRepositorySourceRuntime(stateAdapter, input.settings);
}

/*** Binds the repository-source operations to whichever Runtime state the hosting application owns. */
export function bindRepositorySourceRuntime(
  stateAdapter: StateAdapter,
  settings: RepositorySourceColorSettings
) {
  return {
    ensureRepositoryColors: () => ensureRepositoryColors(stateAdapter, settings),
    materializeSelection: () => materializeRepositorySelection(stateAdapter),
    persistColors: () => persistRepositoryColors(stateAdapter, settings),
    restoreWorkspace: (restore: RepositorySourceWorkspaceRestore) =>
      restoreRepositorySourceWorkspace(stateAdapter, restore),
    stateAdapter,
  };
}

/*** Replaces the Runtime picker state with one saved workspace in a single write so observers never see a partial source. */
function restoreRepositorySourceWorkspace(
  stateAdapter: StateAdapter,
  restore: RepositorySourceWorkspaceRestore
): readonly WorkspaceRepositoryOption[] | undefined {
  const current = stateAdapter.get('repositorySource');
  if (
    !current.ok ||
    !isRecord(current.data) ||
    !Array.isArray(restore.repositories) ||
    !restore.repositories.every(isRepositoryOption)
  )
    return undefined;
  const repositories: readonly WorkspaceRepositoryOption[] = restore.repositories;
  void stateAdapter.set(
    'repositorySource',
    createRestoredRepositorySourceState(current.data, { ...restore, repositories })
  );
  return repositories;
}

/*** Derives the picker snapshot for a saved workspace: owner-wide inclusion minus its exclusions, with its saved branches and colors. */
function createRestoredRepositorySourceState(
  current: Readonly<Record<string, unknown>>,
  restore: RestoredRepositorySourceInput
) {
  const known = new Set(restore.repositories.map(repository => repository.id));
  const excluded = new Set(restore.excludedRepositoryIds.filter(id => known.has(id)));
  return {
    ...current,
    branches: Object.fromEntries(
      Object.entries(restore.branchSelections)
        .filter(([id]) => known.has(id) && !excluded.has(id))
        .map(([id, branch]) => [id, { branch }])
    ),
    colors: Object.fromEntries(
      restore.repositories.map(repository => [
        repository.id,
        createRuntimeRepositoryColor(repository, { repositoryColors: restore.repositoryColors }),
      ])
    ),
    owner: restore.owner,
    repositories: restore.repositories.map(repository => ({
      ...toRuntimeRepository(repository),
      selected: !excluded.has(repository.id),
    })),
    search: '',
    selectionDefault: true,
    selectionOverrides: Object.fromEntries([...excluded].map(id => [id, false])),
  };
}

/*** Create one serializable Runtime picker value from the persisted repository override. */
function toRuntimeRepositoryColor(settings: RepositorySourceColorSettings) {
  return (repository: WorkspaceRepositoryOption) =>
    [repository.id, createRuntimeRepositoryColor(repository, settings)] as const;
}

/*** Supply default picker state for repositories discovered after the initial server inventory. */
function ensureRepositoryColors(
  stateAdapter: StateAdapter,
  settings: RepositorySourceColorSettings
): void {
  const repositories = stateAdapter.get('repositorySource.repositories');
  const colors = stateAdapter.get('repositorySource.colors');
  if (!repositories.ok || !Array.isArray(repositories.data) || !colors.ok || !isRecord(colors.data))
    return;
  for (const repository of repositories.data) {
    if (!isRepositoryOption(repository) || Object.hasOwn(colors.data, repository.id)) continue;
    void stateAdapter.set(
      ['repositorySource', 'colors', repository.id],
      createRuntimeRepositoryColor(repository, settings)
    );
  }
}

/*** Materialize effective selection from the default plus only its exceptional repository values. */
function materializeRepositorySelection(stateAdapter: StateAdapter): RepositorySourceRuntimeState {
  const root = stateAdapter.get('repositorySource');
  const value = root.ok ? root.data : undefined;
  if (!isRepositorySourceState(value))
    return {
      branchSelections: {},
      defaultBranches: {},
      pending: false,
      repositories: [],
      selectedIds: [],
      source: '',
    };
  const selectedRepositories = value.repositories.filter(
    repository => value.selectionOverrides[repository.id] ?? value.selectionDefault
  );
  const branchStates = selectedRepositories.map(repository => ({
    id: repository.id,
    ...readBranchState(value.branches[repository.id]),
  }));
  return {
    branchSelections: Object.fromEntries(
      branchStates.flatMap(({ branch, id }) => (branch === undefined ? [] : [[id, branch]]))
    ),
    defaultBranches: Object.fromEntries(
      branchStates.flatMap(({ defaultBranch, id }) =>
        defaultBranch === undefined ? [] : [[id, defaultBranch]]
      )
    ),
    // A chosen branch is not comparable with the analyzed one until its repository default is known.
    pending:
      isWorkspaceSelectionSource(value.owner) &&
      branchStates.some(
        ({ branch, defaultBranch, discoveryFailed }) =>
          branch !== undefined && defaultBranch === undefined && !discoveryFailed
      ),
    repositories: value.repositories,
    selectedIds: selectedRepositories.map(repository => repository.id).toSorted(),
    source: value.owner,
  };
}

/*** Read the serializable branch facts of one selected repository without trusting their shape. */
function readBranchState(value: unknown): {
  readonly discoveryFailed: boolean;
  readonly branch?: string;
  readonly defaultBranch?: string;
} {
  const entry = isRecord(value) ? value : {};
  const { branch, defaultBranch } = entry;
  return {
    branch: typeof branch === 'string' && branch.length > 0 ? branch : undefined,
    defaultBranch:
      typeof defaultBranch === 'string' && defaultBranch.length > 0 ? defaultBranch : undefined,
    discoveryFailed: entry.discoveryFailed === true,
  };
}

/*** Mirrors Runtime's canonical picker selection into the established repository color persistence. */
function persistRepositoryColors(
  stateAdapter: StateAdapter,
  settings: RepositorySourceColorSettings
): void {
  const colors = stateAdapter.get('repositorySource.colors');
  if (!colors.ok || !isRecord(colors.data)) return;
  for (const [repositoryId, value] of Object.entries(colors.data)) {
    if (!isRepositoryColorState(value)) continue;
    settings.setRepositoryColor(
      repositoryId,
      value.primaryColor === value.defaultColor ? undefined : value.primaryColor.toUpperCase()
    );
  }
}

type RepositorySourceColorSettings = Pick<
  SettingsContextValue,
  'repositoryColors' | 'setRepositoryColor'
>;

interface RestoredRepositorySourceInput {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly excludedRepositoryIds: readonly string[];
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly repositoryColors: Readonly<Record<string, string>>;
}

interface RepositorySourceWorkspaceRestore extends Omit<
  RestoredRepositorySourceInput,
  'repositories'
> {
  /** The unvalidated discovery result; it is restored only when every row is a repository. */
  readonly repositories: unknown;
}

interface RepositorySourceRuntimeInput {
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly repositoryColorTones: readonly {
    readonly accent: string;
    readonly accentTarget: { readonly chroma: number; readonly lightness: number };
    readonly id: string;
  }[];
  readonly settings: SettingsContextValue;
  readonly source: string;
}

interface RepositorySourceRuntimeState extends WorkspaceSelectionEventDetail {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly defaultBranches: Readonly<Record<string, string>>;
  /** A chosen branch awaits its repository's default, so the selection is not yet comparable. */
  readonly pending: boolean;
  readonly repositories: readonly WorkspaceRepositoryOption[];
}
