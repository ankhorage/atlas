'use client';
import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';

import { repositoryColor } from '@/constants/repositoryColor';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import { toRuntimeRepository } from '@/features/workspace/adapters/inbound/react/toRuntimeRepository';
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
    stateAdapter,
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
  settings: SettingsContextValue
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
    return { branchSelections: {}, repositories: [], selectedIds: [], source: '' };
  const selectedRepositories = value.repositories.filter(
    repository => value.selectionOverrides[repository.id] ?? value.selectionDefault
  );
  return {
    branchSelections: Object.fromEntries(
      selectedRepositories.flatMap(repository => {
        const branch = value.branches[repository.id]?.branch;
        return typeof branch === 'string' && branch.length > 0 ? [[repository.id, branch]] : [];
      })
    ),
    repositories: value.repositories,
    selectedIds: selectedRepositories.map(repository => repository.id).toSorted(),
    source: value.owner,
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
  readonly branches: Readonly<Partial<Record<string, { readonly branch?: string }>>>;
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
  readonly repositories: readonly WorkspaceRepositoryOption[];
}
