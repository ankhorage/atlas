import type { StateAdapter } from '@ankhorage/contracts';

import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import { isWorkspaceSelectionSource } from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import { settleBoundedAsync } from '@/features/workspace/utils/settleBoundedAsync';

/*** Resolves the actual default branch of every selected repository that has none yet, through the shared Repository branch capability. */
export async function initializeRepositoryDefaultBranchesAsync(
  stateAdapter: StateAdapter
): Promise<void> {
  const unresolved = readUnresolvedRepositories(stateAdapter);
  const active = readActiveDiscoveries(stateAdapter);
  const requested = unresolved.repositories.filter(repository => !active.has(repository.id));
  for (const repository of requested) active.add(repository.id);
  await settleBoundedAsync(requested, BRANCH_DISCOVERY_CONCURRENCY, async repository => {
    try {
      const result = await executeRepositorySourceCapabilityAsync(
        { capability: 'repository.branches', input: { url: repository.url } },
        stateAdapter
      );
      recordDefaultBranch(stateAdapter, unresolved.owner, repository, readDefaultBranch(result));
    } catch {
      recordDefaultBranch(stateAdapter, unresolved.owner, repository, undefined);
    } finally {
      active.delete(repository.id);
    }
  });
}

/*** List selected repositories whose default branch is neither known nor known to be undiscoverable. */
function readUnresolvedRepositories(stateAdapter: StateAdapter): UnresolvedRepositories {
  const root = readSource(stateAdapter);
  // Branch discovery is served for one owner only; multi-owner sources keep their requested branches.
  if (root === undefined || !isWorkspaceSelectionSource(root.owner))
    return { owner: '', repositories: [] };
  return {
    owner: root.owner,
    repositories: root.repositories.filter(repository => {
      const branch = readBranchEntry(root, repository.id);
      return (
        isSelected(root, repository.id) &&
        typeof branch.defaultBranch !== 'string' &&
        branch.discoveryFailed !== true
      );
    }),
  };
}

/*** Store the discovered default and its choices, keeping any explicit or saved branch; a failure is recorded once. */
function recordDefaultBranch(
  stateAdapter: StateAdapter,
  owner: string,
  repository: WorkspaceRepositoryOption,
  discovery: DefaultBranchDiscovery | undefined
): void {
  const root = readSource(stateAdapter);
  if (
    root?.owner !== owner ||
    !root.repositories.some(candidate => candidate.id === repository.id) ||
    !isSelected(root, repository.id)
  )
    return;
  const path = ['repositorySource', 'branches', repository.id];
  if (discovery === undefined) {
    void stateAdapter.set([...path, 'discoveryFailed'], true);
    return;
  }
  void stateAdapter.set([...path, 'options'], discovery.options);
  void stateAdapter.set([...path, 'defaultBranch'], discovery.defaultBranch);
  const { branch } = readBranchEntry(root, repository.id);
  if (typeof branch !== 'string' || branch.length === 0)
    void stateAdapter.set([...path, 'branch'], discovery.defaultBranch);
}

/*** Read the repository's actual default branch and its choices from the capability result. */
function readDefaultBranch(
  result: Awaited<ReturnType<typeof executeRepositorySourceCapabilityAsync>>
): DefaultBranchDiscovery | undefined {
  if (!result.ok || !isRecord(result.data)) return undefined;
  const { branches, repository } = result.data;
  if (!Array.isArray(branches) || !isRecord(repository)) return undefined;
  const { defaultBranch } = repository;
  if (typeof defaultBranch !== 'string' || defaultBranch.length === 0) return undefined;
  return {
    defaultBranch,
    options: branches
      .filter((branch): branch is string => typeof branch === 'string')
      .map(branch => ({ label: branch, value: branch })),
  };
}

/*** Read the Runtime picker snapshot fields this initialization depends on. */
function readSource(stateAdapter: StateAdapter): RepositorySourceSnapshot | undefined {
  const result = stateAdapter.get('repositorySource');
  const value = result.ok ? result.data : undefined;
  if (
    !isRecord(value) ||
    typeof value.owner !== 'string' ||
    !Array.isArray(value.repositories) ||
    typeof value.selectionDefault !== 'boolean' ||
    !isRecord(value.selectionOverrides) ||
    !isRecord(value.branches)
  )
    return undefined;
  return {
    branches: value.branches,
    owner: value.owner,
    repositories: value.repositories.filter(isRepositoryOption),
    selectionDefault: value.selectionDefault,
    selectionOverrides: value.selectionOverrides,
  };
}

/*** Apply the picker's default-plus-exceptions selection rule to one repository. */
function isSelected(root: RepositorySourceSnapshot, repositoryId: string): boolean {
  const override = readEntry(root.selectionOverrides, repositoryId);
  return typeof override === 'boolean' ? override : root.selectionDefault;
}

/*** Read one repository's branch state without trusting its serialized shape. */
function readBranchEntry(
  root: RepositorySourceSnapshot,
  repositoryId: string
): Readonly<Record<string, unknown>> {
  const entry = readEntry(root.branches, repositoryId);
  return isRecord(entry) ? entry : {};
}

/*** Look up one serialized record entry by its repository id. */
function readEntry(record: Readonly<Record<string, unknown>>, key: string): unknown {
  return Object.entries(record).find(([candidate]) => candidate === key)?.[1];
}

/*** Track repositories being discovered per Runtime state so every state change can be observed without repeating requests. */
function readActiveDiscoveries(stateAdapter: StateAdapter): Set<string> {
  const existing = activeDiscoveries.get(stateAdapter);
  if (existing !== undefined) return existing;
  const created = new Set<string>();
  activeDiscoveries.set(stateAdapter, created);
  return created;
}

/*** Confirm an inventory row before it is used as a branch discovery target. */
function isRepositoryOption(value: unknown): value is WorkspaceRepositoryOption {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.url === 'string' &&
    typeof value.name === 'string' &&
    typeof value.owner === 'string'
  );
}

/*** Narrow serializable values to records before field reads. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const BRANCH_DISCOVERY_CONCURRENCY = 4;
const activeDiscoveries = new WeakMap<StateAdapter, Set<string>>();

interface DefaultBranchDiscovery {
  readonly defaultBranch: string;
  readonly options: readonly { readonly label: string; readonly value: string }[];
}

interface RepositorySourceSnapshot {
  readonly branches: Readonly<Record<string, unknown>>;
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly selectionDefault: boolean;
  readonly selectionOverrides: Readonly<Record<string, unknown>>;
}

interface UnresolvedRepositories {
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
}
