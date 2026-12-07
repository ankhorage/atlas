'use client';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { repositoryColor } from '@/constants/repositoryColor';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import { toRuntimeRepository } from '@/features/workspace/adapters/inbound/react/toRuntimeRepository';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { SettingsContextValue } from '@/types/settings';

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
  return {
    ensureRepositoryColors: () => ensureRepositoryColors(stateAdapter, input.settings),
    materializeSelection: () => materializeRepositorySelection(stateAdapter),
    persistColors: () => persistRepositoryColors(stateAdapter, input.settings),
    restoreWorkspace: (restore: RepositorySourceWorkspaceRestore) =>
      restoreRepositorySourceWorkspace(stateAdapter, restore),
    stateAdapter,
  };
}

/*** Replaces the Runtime picker state with one saved workspace in a single write so observers never see a partial source. */
function restoreRepositorySourceWorkspace(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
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

/*** Projects the Runtime-owned picker snapshot for declarative manifest reads. */
export function createRepositorySourceBindingContext(value: unknown): Record<string, unknown> {
  if (!isRepositorySourceState(value))
    return {
      selectedCount: 0,
      totalCount: 0,
      triggerLabel: 'Repositories (0/0)',
      visibleRepositories: [],
    };
  const search = typeof value.search === 'string' ? value.search.toLocaleLowerCase() : '';
  const visibleRepositories = value.repositories
    .filter(repository =>
      `${repository.owner}/${repository.name}`.toLocaleLowerCase().includes(search)
    )
    .map(repository => ({ ...repository, label: `${repository.owner}/${repository.name}` }));
  const selectedCount = value.repositories.filter(
    repository => value.selectionOverrides[repository.id] ?? value.selectionDefault
  ).length;
  const totalCount = value.repositories.length;
  return {
    selectedCount,
    pickerDisabled: value.owner.includes(','),
    totalCount,
    triggerLabel: `Repositories (${selectedCount}/${totalCount})`,
    visibleRepositories,
  };
}

/*** Create one serializable Runtime picker value from the persisted repository override. */
function toRuntimeRepositoryColor(settings: SettingsContextValue) {
  return (repository: WorkspaceRepositoryOption) =>
    [repository.id, createRuntimeRepositoryColor(repository, settings)] as const;
}

/*** Supply default picker state for repositories discovered after the initial server inventory. */
function ensureRepositoryColors(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  settings: SettingsContextValue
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

/*** Create one serializable Runtime picker value from the persisted repository override. */
function createRuntimeRepositoryColor(
  repository: WorkspaceRepositoryOption,
  settings: Pick<SettingsContextValue, 'repositoryColors'>
) {
  const defaultColor = repositoryColor.default;
  return {
    defaultColor,
    dialogOpen: false,
    popoverOpen: false,
    primaryColor: settings.repositoryColors[repository.id] ?? defaultColor,
    tone: 'jewel-on-neutral-light',
  };
}

/*** Copy the consumer-owned tone catalogue into Runtime's serializable state. */
function toRuntimeColorTone(tone: RepositorySourceRuntimeInput['repositoryColorTones'][number]) {
  return {
    accent: tone.accent,
    accentTarget: { chroma: tone.accentTarget.chroma, lightness: tone.accentTarget.lightness },
    id: tone.id,
  };
}

/*** Materialize effective selection from the default plus only its exceptional repository values. */
function materializeRepositorySelection(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>
): RepositorySourceRuntimeState {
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
  readonly branch?: string;
  readonly defaultBranch?: string;
  readonly discoveryFailed: boolean;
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
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  settings: SettingsContextValue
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

/*** Confirm an inventory row before it becomes a workspace selection snapshot. */
function isRepositoryOption(value: unknown): value is WorkspaceRepositoryOption {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.owner === 'string' &&
    typeof value.url === 'string' &&
    typeof value.visibility === 'string'
  );
}

/*** Confirm one serialized picker value before it reaches repository color persistence. */
function isRepositoryColorState(value: unknown): value is {
  readonly defaultColor: string;
  readonly primaryColor: string;
} {
  return (
    isRecord(value) &&
    typeof value.defaultColor === 'string' &&
    typeof value.primaryColor === 'string'
  );
}

/*** Narrow serializable values to records before field reads. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Keep state that Runtime owns serializable and shaped for dynamic manifest paths. */
function isRepositorySourceState(value: unknown): value is {
  readonly branches: Readonly<Record<string, unknown>>;
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly search?: string;
  readonly selectionDefault: boolean;
  readonly selectionOverrides: Readonly<Record<string, boolean>>;
} {
  return (
    isRecord(value) &&
    typeof value.owner === 'string' &&
    Array.isArray(value.repositories) &&
    value.repositories.every(isRepositoryOption) &&
    typeof value.selectionDefault === 'boolean' &&
    isRecord(value.selectionOverrides) &&
    Object.values(value.selectionOverrides).every(selected => typeof selected === 'boolean') &&
    isRecord(value.branches)
  );
}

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
