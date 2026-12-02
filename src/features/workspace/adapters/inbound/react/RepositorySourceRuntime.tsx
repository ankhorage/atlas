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
import { COLOR_HARMONIES, parseHexColor } from '@ankhorage/color-theory';
import { Button } from '@ankhorage/zora/web/button';
import { Checkbox } from '@ankhorage/zora/web/checkbox';
import { ColorPicker, type ColorToneDefinition } from '@ankhorage/zora/web/color-picker';
import { Dialog } from '@ankhorage/zora/web/dialog';
import { Popover } from '@ankhorage/zora/web/popover';
import { Select } from '@ankhorage/zora/web/select';
import { TextInput } from '@ankhorage/zora/web/text-input';
import { View } from '@ankhorage/zora/web/view';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import { repositoryColor } from '@/constants/repositoryColor';
import type { SettingsContextValue } from '@/types/settings';

import appManifest from '../../../../../../ankh.config.json';

const manifest = readManifest();
const screen = manifest.screens['repository-source'];
const registry = createComponentRegistry({
  Button,
  Checkbox,
  ColorPicker,
  Select,
  TextInput,
  View,
});

/*** Renders the manifest-owned repository controls through Runtime and its authorized host transport. */
export function RepositorySourceRuntime(props: RepositorySourceRuntimeProps) {
  const [stateAdapter] = useState(() => createRepositorySourceStateAdapter(props));
  const onSelection = useLatestValue(props.onSelection);
  const onStateChange = useLatestValue(props.onStateChange);
  const settings = useLatestValue(props.settings);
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

  useEffect(() => {
    const persist = () => persistRepositoryColors(stateAdapter, settings.current);
    persist();
    const subscription = stateAdapter.subscribe('repositorySource.colors', persist);
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [settings, stateAdapter]);

  return (
    <RuntimeRendererConfigProvider value={{ executeCapability: runtimeExecutor }}>
      <RuntimeScreen
        manifest={manifest}
        registry={registry}
        screen={screen}
        stateAdapter={stateAdapter}
      />
      <RepositorySourceColorPickers repositories={props.repositories} stateAdapter={stateAdapter} />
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
        colors: Object.fromEntries(
          props.repositories.map(toRuntimeRepositoryColor(props.settings))
        ),
        colorTones: props.repositoryColorTones.map(toRuntimeColorTone),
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

/*** Create one serializable Runtime picker value from the persisted repository override. */
function toRuntimeRepositoryColor(settings: SettingsContextValue) {
  return (repository: WorkspaceRepositoryOption) => {
    const defaultColor = repositoryColor.default;
    return [
      repository.id,
      {
        defaultColor,
        dialogOpen: false,
        popoverOpen: false,
        primaryColor: settings.repositoryColors[repository.id] ?? defaultColor,
        tone: 'jewel-on-neutral-light',
      },
    ] as const;
  };
}

/*** Render each preserved ZORA picker from the single Runtime-owned state snapshot. */
function RepositorySourceColorPickers({
  repositories,
  stateAdapter,
}: {
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>;
}) {
  useRuntimeRepositorySourceState(stateAdapter);
  return repositories.map(repository => (
    <RepositorySourceColorPicker
      key={repository.id}
      repository={repository}
      stateAdapter={stateAdapter}
    />
  ));
}

/*** Subscribe React rendering to the StateAdapter without creating another state owner. */
function useRuntimeRepositorySourceState(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>
) {
  return useSyncExternalStore(
    listener => {
      const subscription = stateAdapter.subscribe('repositorySource', listener);
      return () => {
        if (subscription.ok) void subscription.data.unsubscribe();
      };
    },
    () => readRuntimeRepositorySourceState(stateAdapter),
    () => readRuntimeRepositorySourceState(stateAdapter)
  );
}

/*** Read the adapter root for React's external-store snapshot contract. */
function readRuntimeRepositorySourceState(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>
) {
  const result = stateAdapter.get('repositorySource');
  return result.ok ? result.data : undefined;
}

/*** Preserve the wheel-only picker and its hosts while Runtime remains the sole state authority. */
function RepositorySourceColorPicker({
  repository,
  stateAdapter,
}: {
  readonly repository: WorkspaceRepositoryOption;
  readonly stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>;
}) {
  const color = readRepositoryColorState(stateAdapter, repository.id);
  const tones = readRuntimeColorTones(stateAdapter);
  if (color === undefined) return null;
  const setPresentation = (key: 'dialogOpen' | 'popoverOpen', value: boolean) =>
    stateAdapter.set(['repositorySource', 'colors', repository.id, key], value);
  const setPickerValue = (value: {
    readonly harmony?: string;
    readonly primaryColor: string;
    readonly tone?: string;
  }) => {
    void stateAdapter.set(
      ['repositorySource', 'colors', repository.id, 'primaryColor'],
      value.primaryColor
    );
    if (value.harmony === undefined)
      void stateAdapter.delete?.(['repositorySource', 'colors', repository.id, 'harmony']);
    else
      void stateAdapter.set(
        ['repositorySource', 'colors', repository.id, 'harmony'],
        value.harmony
      );
    if (value.tone === undefined)
      void stateAdapter.delete?.(['repositorySource', 'colors', repository.id, 'tone']);
    else void stateAdapter.set(['repositorySource', 'colors', repository.id, 'tone'], value.tone);
  };
  const picker = (
    <ColorPicker
      harmony={color.harmony}
      height={620}
      primaryColor={color.primaryColor}
      tabs={['wheel']}
      testID={`repository-color-picker-${repository.id}`}
      tone={color.tone}
      tones={tones}
      width={560}
      onInsufficientSpaceChange={insufficient => {
        if (insufficient) setPresentation('popoverOpen', false);
        setPresentation('dialogOpen', insufficient);
      }}
      onValueChange={setPickerValue}
    />
  );
  return (
    <>
      <Popover
        placement="bottom-start"
        open={color.popoverOpen}
        anchor={({ toggle }) => (
          <button
            aria-label={`Change color for ${repository.owner}/${repository.name}`}
            style={{ backgroundColor: color.primaryColor, height: 20, width: 20 }}
            type="button"
            onClick={() => toggle?.()}
          />
        )}
        onOpenChange={open => setPresentation('popoverOpen', open)}
      >
        {picker}
        <Button
          size="s"
          variant="ghost"
          onPress={() => resetRepositoryColor(stateAdapter, repository.id)}
        >
          Reset color
        </Button>
      </Popover>
      <Dialog
        closeOnBackdrop
        visible={color.dialogOpen}
        width="wide"
        onDismiss={() => setPresentation('dialogOpen', false)}
      >
        {picker}
        <Button
          size="s"
          variant="ghost"
          onPress={() => resetRepositoryColor(stateAdapter, repository.id)}
        >
          Reset color
        </Button>
      </Dialog>
    </>
  );
}

/*** Read one valid Runtime picker value before passing it to ZORA. */
function readRepositoryColorState(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  repositoryId: string
) {
  const result = stateAdapter.get(['repositorySource', 'colors', repositoryId]);
  const value = result.ok ? result.data : undefined;
  if (!isRepositoryColorState(value)) return undefined;
  const defaultColor = parseHexColor(value.defaultColor);
  const primaryColor = parseHexColor(value.primaryColor);
  if (defaultColor === null || primaryColor === null) return undefined;
  return {
    defaultColor,
    dialogOpen: value.dialogOpen === true,
    harmony: isColorHarmony(value.harmony) ? value.harmony : undefined,
    popoverOpen: value.popoverOpen === true,
    primaryColor,
    tone: typeof value.tone === 'string' ? value.tone : undefined,
  } satisfies RepositoryColorPickerState;
}

/*** Read the serializable tone catalogue owned by Runtime for the controlled ZORA picker. */
function readRuntimeColorTones(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>
): readonly ColorToneDefinition[] {
  const result = stateAdapter.get('repositorySource.colorTones');
  return result.ok && Array.isArray(result.data) ? result.data.flatMap(toColorToneDefinition) : [];
}

/*** Narrow one serializable tone entry before it becomes a ZORA input. */
function toColorToneDefinition(value: unknown): readonly ColorToneDefinition[] {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.accent !== 'string' ||
    !isRecord(value.accentTarget) ||
    typeof value.accentTarget.chroma !== 'number' ||
    typeof value.accentTarget.lightness !== 'number'
  )
    return [];
  return [
    {
      accent: value.accent,
      accentTarget: { chroma: value.accentTarget.chroma, lightness: value.accentTarget.lightness },
      id: value.id,
    },
  ];
}

/*** Narrow a stored harmony to the released color-theory vocabulary. */
function isColorHarmony(value: unknown): value is (typeof COLOR_HARMONIES)[number] {
  return typeof value === 'string' && COLOR_HARMONIES.some(harmony => harmony === value);
}

/*** Return a repository picker to its configured default without bypassing Runtime state. */
function resetRepositoryColor(
  stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>,
  repositoryId: string
): void {
  const color = readRepositoryColorState(stateAdapter, repositoryId);
  if (color === undefined) return;
  void stateAdapter.set(
    ['repositorySource', 'colors', repositoryId, 'primaryColor'],
    color.defaultColor
  );
  void stateAdapter.delete?.(['repositorySource', 'colors', repositoryId, 'harmony']);
  void stateAdapter.set(
    ['repositorySource', 'colors', repositoryId, 'tone'],
    'jewel-on-neutral-light'
  );
}

/*** Copy the consumer-owned tone catalogue into Runtime's serializable state. */
function toRuntimeColorTone(tone: ColorToneDefinition) {
  return {
    accent: tone.accent,
    accentTarget: { chroma: tone.accentTarget.chroma, lightness: tone.accentTarget.lightness },
    id: tone.id,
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

/*** Confirm one serialized picker value before it reaches repository color persistence. */
function isRepositoryColorState(value: unknown): value is {
  readonly defaultColor: string;
  readonly dialogOpen?: boolean;
  readonly harmony?: string;
  readonly popoverOpen?: boolean;
  readonly primaryColor: string;
  readonly tone?: string;
} {
  return (
    isRecord(value) &&
    typeof value.defaultColor === 'string' &&
    typeof value.primaryColor === 'string' &&
    (value.dialogOpen === undefined || typeof value.dialogOpen === 'boolean') &&
    (value.harmony === undefined || typeof value.harmony === 'string') &&
    (value.popoverOpen === undefined || typeof value.popoverOpen === 'boolean') &&
    (value.tone === undefined || typeof value.tone === 'string')
  );
}

interface RepositoryColorPickerState {
  readonly defaultColor: NonNullable<ReturnType<typeof parseHexColor>>;
  readonly dialogOpen: boolean;
  readonly harmony?: (typeof COLOR_HARMONIES)[number];
  readonly popoverOpen: boolean;
  readonly primaryColor: NonNullable<ReturnType<typeof parseHexColor>>;
  readonly tone?: string;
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
  readonly repositoryColorTones: readonly ColorToneDefinition[];
  readonly settings: SettingsContextValue;
  readonly source: string;
  readonly onSelection: (detail: WorkspaceSelectionEventDetail) => void;
  readonly onStateChange: (state: RepositorySourceRuntimeState) => void;
}

interface RepositorySourceRuntimeState extends WorkspaceSelectionEventDetail {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly repositories: readonly WorkspaceRepositoryOption[];
}
