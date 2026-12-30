'use client';
import { useCallback, useState, useSyncExternalStore } from 'react';

import { isCapabilityId } from '@ankhorage/capability';
import type { StateAdapter } from '@ankhorage/contracts';
import { parseAppManifest } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createComponentRegistry,
  type RuntimeCapabilityExecutionArgs,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
} from '@ankhorage/runtime';
import { CAPABILITIES } from '@ankhorage/zora/capabilities';
import { Button } from '@ankhorage/zora/web/button';
import { Card } from '@ankhorage/zora/web/card';
import { Checkbox } from '@ankhorage/zora/web/checkbox';
import { ColorPicker } from '@ankhorage/zora/web/color-picker';
import { Popover } from '@ankhorage/zora/web/popover';
import { ScrollView } from '@ankhorage/zora/web/scroll-view';
import { Select } from '@ankhorage/zora/web/select';
import { Text } from '@ankhorage/zora/web/text';
import { TextInput } from '@ankhorage/zora/web/text-input';
import { View } from '@ankhorage/zora/web/view';

import { createManifestSubtreeScreen } from '@/features/workspace/adapters/inbound/react/createManifestSubtreeScreen';
import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import { RepositorySourceColorPicker } from '@/features/workspace/adapters/inbound/react/RepositorySourceColorPickers';
import { resolveRepositorySourceBindingContext } from '@/features/workspace/adapters/inbound/react/resolveRepositorySourceBindingContext';

import appManifest from '../../../../../../ankh.config.json';

const manifest = readManifest();
const screen = createManifestSubtreeScreen(manifest, 'workspace', 'repository-source-controls');
const registry = createComponentRegistry({
  Button,
  Card,
  Checkbox,
  ColorPicker,
  Popover,
  ScrollView,
  Select,
  Text,
  TextInput,
  View,
});

/*** Renders the manifest-owned repository controls through Runtime and its authorized host transport. */
export function RepositorySourceRuntime(props: RepositorySourceRuntimeProps) {
  useRuntimeRepositorySourceState(props.stateAdapter);
  const executeCapability = useCallback(
    (args: RuntimeCapabilityExecutionArgs) =>
      executeRepositorySourceCapabilityAsync(args, props.stateAdapter),
    [props.stateAdapter]
  );
  const [runtimeExecutor] = useState(() =>
    composeRuntimeCapabilityExecutor({
      capabilityExecutor: executeCapability,
      stateAdapter: props.stateAdapter,
    })
  );

  return (
    <RuntimeRendererConfigProvider
      value={{
        bindingContext: resolveRepositorySourceBindingContext(props.stateAdapter),
        executeCapability: runtimeExecutor,
        resolveEventCapability: resolveZoraEventCapability,
      }}
    >
      <RuntimeScreen
        manifest={manifest}
        registry={createComponentRegistry(registry, {
          RepositorySourceColorPicker: pickerProps => {
            const repositoryId = readRepositoryId(pickerProps);
            const repositoryLabel = readRepositoryLabel(pickerProps);
            return (
              <RepositorySourceColorPicker
                repositoryId={repositoryId}
                repositoryLabel={repositoryLabel}
                stateAdapter={props.stateAdapter}
              />
            );
          },
        })}
        screen={screen}
        stateAdapter={props.stateAdapter}
      />
    </RuntimeRendererConfigProvider>
  );
}

/*** Re-render the manifest only when its Runtime-owned repository source snapshot changes. */
function useRuntimeRepositorySourceState(stateAdapter: StateAdapter): unknown {
  return useSyncExternalStore(
    listener => {
      const subscription = stateAdapter.subscribe('repositorySource', listener);
      return () => {
        if (subscription.ok) void subscription.data.unsubscribe();
      };
    },
    () => readRepositorySourceSnapshot(stateAdapter),
    () => readRepositorySourceSnapshot(stateAdapter)
  );
}

/*** Read the Runtime snapshot without widening StateAdapter failures into component state. */
function readRepositorySourceSnapshot(stateAdapter: StateAdapter) {
  const result = stateAdapter.get('repositorySource');
  return result.ok ? result.data : undefined;
}

/*** Resolves manifest event references through the released ZORA capability catalogue. */
function resolveZoraEventCapability({
  eventName,
  node,
}: {
  readonly eventName: string;
  readonly node: { readonly type: string };
}) {
  const capabilityId = `${node.type.charAt(0).toLocaleLowerCase()}${node.type.slice(1)}.${eventName}`;
  const capability = CAPABILITIES.find(({ id }) => id === capabilityId);
  if (capability === undefined) return undefined;
  return capability.binding.kind === 'event' && isCapabilityId(capability.id)
    ? capability.id
    : undefined;
}

/*** Parse the generated manifest once before the client runtime receives it. */
function readManifest() {
  const parsed = parseAppManifest(appManifest);
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}

/*** Read the manifest-bound repository identity before it reaches the existing color trigger. */
function readRepositoryId(value: unknown): string {
  return isRecord(value) && typeof value.repositoryId === 'string' ? value.repositoryId : '';
}

/*** Read the manifest-bound repository label before it reaches the existing color trigger. */
function readRepositoryLabel(value: unknown): string {
  return isRecord(value) && typeof value.repositoryLabel === 'string' ? value.repositoryLabel : '';
}

/*** Narrow Runtime component props without accepting arrays as manifest records. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
interface RepositorySourceRuntimeProps {
  readonly stateAdapter: StateAdapter;
}
