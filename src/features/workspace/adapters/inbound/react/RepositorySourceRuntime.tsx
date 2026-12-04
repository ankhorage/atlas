'use client';
import type { StateAdapter } from '@ankhorage/contracts';
import { parseAppManifest } from '@ankhorage/contracts';
import {
  composeRuntimeCapabilityExecutor,
  createComponentRegistry,
  type RuntimeCapabilityExecutionArgs,
  RuntimeRendererConfigProvider,
  RuntimeScreen,
} from '@ankhorage/runtime';
import { Button } from '@ankhorage/zora/web/button';
import { Checkbox } from '@ankhorage/zora/web/checkbox';
import { ColorPicker } from '@ankhorage/zora/web/color-picker';
import { Select } from '@ankhorage/zora/web/select';
import { TextInput } from '@ankhorage/zora/web/text-input';
import { View } from '@ankhorage/zora/web/view';
import { useCallback, useState } from 'react';

import { executeRepositorySourceCapabilityAsync } from '@/features/workspace/adapters/inbound/react/executeRepositorySourceCapabilityAsync';
import { RepositorySourceColorPickers } from '@/features/workspace/adapters/inbound/react/RepositorySourceColorPickers';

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
    <RuntimeRendererConfigProvider value={{ executeCapability: runtimeExecutor }}>
      <RuntimeScreen
        manifest={manifest}
        registry={registry}
        screen={screen}
        stateAdapter={props.stateAdapter}
      />
      <RepositorySourceColorPickers stateAdapter={props.stateAdapter} />
    </RuntimeRendererConfigProvider>
  );
}

/*** Parse the generated manifest once before the client runtime receives it. */
function readManifest() {
  const parsed = parseAppManifest(appManifest);
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}
interface RepositorySourceRuntimeProps {
  readonly stateAdapter: StateAdapter;
}
