'use client';
import { parseAppManifest } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createComponentRegistry,
  createRuntimeMemoryStateAdapter,
  type RuntimeCapabilityExecutionArgs,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
} from '@ankhorage/runtime';
import { Button } from '@ankhorage/zora/web/button';
import { Checkbox } from '@ankhorage/zora/web/checkbox';
import { ColorPicker, type ColorToneDefinition } from '@ankhorage/zora/web/color-picker';
import { Select } from '@ankhorage/zora/web/select';
import { TextInput } from '@ankhorage/zora/web/text-input';
import { View } from '@ankhorage/zora/web/view';
import { useCallback, useEffect, useRef, useState } from 'react';

import { repositoryColor } from '@/constants/repositoryColor';
import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';
import { RepositorySourceColorPickers } from '@/features/workspace/adapters/inbound/react/RepositorySourceColorPickers';
import { toRuntimeRepository } from '@/features/workspace/adapters/inbound/react/toRuntimeRepository';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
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
