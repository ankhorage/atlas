'use client';
import {
  type BindingValue,
  type DataSourceDiagnostic,
  parseAppManifest,
} from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createComponentRegistry,
  createRuntimeMemoryStateAdapter,
  type RuntimeCapabilityExecutionArgs,
  type RuntimeCapabilityExecutionResult,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
} from '@ankhorage/runtime';
import { Button } from '@ankhorage/zora/web/button';
import { Checkbox } from '@ankhorage/zora/web/checkbox';
import { Select } from '@ankhorage/zora/web/select';
import { TextInput } from '@ankhorage/zora/web/text-input';
import { View } from '@ankhorage/zora/web/view';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

import appManifest from '../../../../../../ankh.config.json';

const manifest = readManifest();
const screen = manifest.screens['repository-source'];
const registry = createComponentRegistry({ Button, Checkbox, Select, TextInput, View });

/*** Renders the manifest-owned repository controls through Runtime and its authorized host transport. */
export function RepositorySourceRuntime(props: RepositorySourceRuntimeProps) {
  const [stateAdapter] = useState(() => createRepositorySourceStateAdapter(props));
  const onSelection = useLatestValue(props.onSelection);
  const onStateChange = useLatestValue(props.onStateChange);
  const executeCapability = useCallback(
    (args: RuntimeCapabilityExecutionArgs) =>
      executeRepositorySourceCapabilityAsync(args, stateAdapter),
    [stateAdapter]
  );
  const [runtimeExecutor] = useState(() =>
    composeRuntimeCapabilityExecutor({ capabilityExecutor: executeCapability, stateAdapter })
  );

  useEffect(() => {
    const publish = () => {
      const state = materializeRepositorySelection(stateAdapter);
      onSelection.current(state);
      onStateChange.current(state);
    };
    const subscription = stateAdapter.subscribe('repositorySource', () => publish());
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [onSelection, onStateChange, stateAdapter]);

  return (
    <RuntimeRendererConfigProvider value={{ executeCapability: runtimeExecutor }}>
      <RuntimeScreen
        manifest={manifest}
        registry={registry}
        screen={screen}
        stateAdapter={stateAdapter}
      />
    </RuntimeRendererConfigProvider>
  );
}

/*** Create the released Legend-compatible state shape without a local selection engine. */
function createRepositorySourceStateAdapter(props: RepositorySourceRuntimeProps) {
  return createRuntimeMemoryStateAdapter({
    initialState: {
      repositorySource: {
        branches: {},
        owner: props.source,
        repositories: props.repositories.map(toRuntimeRepository),
        selectionDefault: false,
        selectionOverrides: Object.fromEntries(
          props.repositories
            .filter(repository => repository.selected)
            .map(repository => [repository.id, true])
        ),
      },
    },
  });
}
/*** Delegate Repository capability requests through Atlas's authenticated same-origin routes. */
async function executeRepositorySourceCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>
): Promise<RuntimeCapabilityExecutionResult> {
  if (args.capability === 'repository.discover')
    return discoverRepositoriesAsync(readStringInput(args.input, 'source'));
  if (args.capability === 'repository.branches')
    return discoverRepositoryBranchesAsync(readStringInput(args.input, 'url'), stateAdapter);
  return missingRepositoryCapability(args.capability);
}
/*** Use the existing credential-free inventory response as the public Repository discovery result. */
async function discoverRepositoriesAsync(
  source: string | undefined
): Promise<RuntimeCapabilityExecutionResult> {
  if (source === undefined) return invalidRepositoryInput('repository.discover');
  const response = await fetch(
    `/api/workspace/inventory?${new URLSearchParams({ owner: source })}`
  );
  if (!response.ok) return unavailableRepositoryTransport('repository.discover');
  const value: unknown = await response.json();
  if (!isRepositoryInventory(value)) return invalidRepositoryResponse('repository.discover');
  return {
    data: {
      owner: { login: value.owner, type: 'user', url: `https://github.com/${value.owner}` },
      repositories: value.repositories.map(toRuntimeRepository),
      repositoryOptions: value.repositories.map(repository => ({
        label: `${repository.owner}/${repository.name}`,
        value: repository.url,
      })),
    },
    ok: true,
  };
}
/*** Resolve the repeated repository identity from Runtime state before calling the authorized branch route. */
async function discoverRepositoryBranchesAsync(
  url: string | undefined,
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>
): Promise<RuntimeCapabilityExecutionResult> {
  if (url === undefined) return invalidRepositoryInput('repository.branches');
  const source = stateAdapter.get('repositorySource.owner');
  const repositories = stateAdapter.get('repositorySource.repositories');
  const sourceValue = source.ok && typeof source.data === 'string' ? source.data : undefined;
  const repository = readRepositoryWithUrl(repositories, url);
  if (sourceValue === undefined || repository === undefined || !isRepositoryOption(repository))
    return invalidRepositoryInput('repository.branches');
  const query = new URLSearchParams({ repositoryId: repository.id, source: sourceValue });
  const response = await fetch(`/api/workspace/branches?${query}`);
  if (!response.ok) return unavailableRepositoryTransport('repository.branches');
  const value: unknown = await response.json();
  if (!isBranchInventory(value)) return invalidRepositoryResponse('repository.branches');
  return {
    data: {
      branchOptions: value.branches.map(branch => ({ label: branch, value: branch })),
      branches: value.branches,
      repository: value.repository,
    },
    ok: true,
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
/*** Retain the latest callback without recreating Runtime's state or executor. */
function useLatestValue<T>(value: T) {
  const reference = useRef(value);
  useEffect(() => {
    reference.current = value;
  }, [value]);
  return reference;
}
/*** Parse the generated manifest once before the client runtime receives it. */
function readManifest() {
  const parsed = parseAppManifest(appManifest);
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}
/*** Read one string capability input without widening the trusted server boundary. */
function readStringInput(
  value: BindingValue | undefined,
  key: 'source' | 'url'
): string | undefined {
  if (!isRecord(value)) return undefined;
  const field = key === 'source' ? value.source : value.url;
  return typeof field === 'string' ? field : undefined;
}

/*** Find the serialized repository corresponding to one declared Repository capability URL. */
function readRepositoryWithUrl(
  result: ReturnType<ReturnType<typeof createRuntimeMemoryStateAdapter>['get']>,
  url: string
): WorkspaceRepositoryOption | undefined {
  if (!result.ok || !Array.isArray(result.data)) return undefined;
  return result.data.reduce<WorkspaceRepositoryOption | undefined>(
    (found, candidate) =>
      found ?? (isRepositoryOption(candidate) && candidate.url === url ? candidate : undefined),
    undefined
  );
}

/*** Confirm an inventory row before it becomes Runtime-visible state. */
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

/*** Copy the domain inventory fields into Runtime's explicitly serializable state boundary. */
function toRuntimeRepository(repository: WorkspaceRepositoryOption) {
  return {
    id: repository.id,
    name: repository.name,
    owner: repository.owner,
    selected: repository.selected,
    url: repository.url,
    visibility: repository.visibility,
  };
}

/*** Confirm the existing authorized inventory response shape. */
function isRepositoryInventory(value: unknown): value is {
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
} {
  return (
    isRecord(value) &&
    typeof value.owner === 'string' &&
    Array.isArray(value.repositories) &&
    value.repositories.every(isRepositoryOption)
  );
}

/*** Confirm the existing authorized branch response shape. */
function isBranchInventory(value: unknown): value is {
  readonly branches: readonly string[];
  readonly repository: { readonly defaultBranch: string };
} {
  return (
    isRecord(value) &&
    Array.isArray(value.branches) &&
    value.branches.every(branch => typeof branch === 'string') &&
    isRecord(value.repository) &&
    typeof value.repository.defaultBranch === 'string'
  );
}

/*** Narrow serializable values to records before field reads. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Preserve explicit Runtime diagnostics for an unsupported manifest capability. */
function missingRepositoryCapability(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'missing-operation');
}

/*** Preserve explicit Runtime diagnostics for malformed capability input. */
function invalidRepositoryInput(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'invalid-input');
}

/*** Preserve explicit Runtime diagnostics for a malformed authorized response. */
function invalidRepositoryResponse(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'invalid-response');
}

/*** Preserve the server boundary's failure without exposing authentication details. */
function unavailableRepositoryTransport(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'transport-error');
}

/*** Form one bounded diagnostic result for the Runtime capability boundary. */
function repositoryCapabilityFailure(
  capability: string,
  code: DataSourceDiagnostic['code']
): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      {
        code,
        message: repositoryCapabilityMessage(capability, code),
        severity: 'error',
      },
    ],
    ok: false,
  };
}

/*** Describe the bounded failure without exposing server or credential details. */
function repositoryCapabilityMessage(
  capability: string,
  code: DataSourceDiagnostic['code']
): string {
  if (code === 'missing-operation') return `Unsupported Repository capability '${capability}'.`;
  if (code === 'invalid-input') return `Capability '${capability}' received invalid input.`;
  if (code === 'invalid-response')
    return `Capability '${capability}' returned an invalid response.`;
  return `Capability '${capability}' is unavailable.`;
}

/*** Keep state that Runtime owns serializable and shaped for dynamic manifest paths. */
function isRepositorySourceState(value: unknown): value is {
  readonly branches: Readonly<Partial<Record<string, { readonly branch?: string }>>>;
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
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

interface RepositorySourceRuntimeProps {
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly source: string;
  readonly onSelection: (detail: WorkspaceSelectionEventDetail) => void;
  readonly onStateChange: (state: RepositorySourceRuntimeState) => void;
}

interface RepositorySourceRuntimeState extends WorkspaceSelectionEventDetail {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly repositories: readonly WorkspaceRepositoryOption[];
}
