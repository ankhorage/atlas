'use client';
import { COLOR_HARMONIES, parseHexColor } from '@ankhorage/color-theory';
import type { StateAdapter } from '@ankhorage/contracts';
import { Button } from '@ankhorage/zora/web/button';
import { ColorPicker, type ColorToneDefinition } from '@ankhorage/zora/web/color-picker';
import { Dialog } from '@ankhorage/zora/web/dialog';
import { Popover } from '@ankhorage/zora/web/popover';
import { useSyncExternalStore } from 'react';

import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

/*** Render each preserved wheel-only ZORA picker from the Runtime state snapshot. */
export function RepositorySourceColorPickers({
  stateAdapter,
}: {
  readonly stateAdapter: StateAdapter;
}) {
  const state = useRuntimeRepositorySourceState(stateAdapter);
  return readRuntimeRepositories(state).map(repository => (
    <RepositorySourceColorPicker
      key={repository.id}
      repository={repository}
      stateAdapter={stateAdapter}
    />
  ));
}

/*** Subscribe rendering to Runtime without creating another business-state owner. */
function useRuntimeRepositorySourceState(stateAdapter: StateAdapter) {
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
function readRuntimeRepositorySourceState(stateAdapter: StateAdapter) {
  const result = stateAdapter.get('repositorySource');
  return result.ok ? result.data : undefined;
}

/*** Read only valid Runtime repository rows for the current owner inventory. */
function readRuntimeRepositories(value: unknown): readonly WorkspaceRepositoryOption[] {
  if (!isRecord(value) || !Array.isArray(value.repositories)) return [];
  return value.repositories.flatMap(repository =>
    isWorkspaceRepositoryOption(repository) ? [repository] : []
  );
}

/*** Preserve the picker hosts while Runtime owns all picker and presentation state. */
function RepositorySourceColorPicker({
  repository,
  stateAdapter,
}: {
  readonly repository: WorkspaceRepositoryOption;
  readonly stateAdapter: StateAdapter;
}) {
  const color = readRepositoryColorState(stateAdapter, repository.id);
  const tones = readRuntimeColorTones(stateAdapter);
  if (color === undefined) return null;
  return (
    <RepositoryColorPickerHosts
      color={color}
      repository={repository}
      stateAdapter={stateAdapter}
      tones={tones}
    />
  );
}

/*** Render the existing popover and dialog presentations from Runtime flags. */
function RepositoryColorPickerHosts(props: {
  readonly color: RepositoryColorPickerState;
  readonly repository: WorkspaceRepositoryOption;
  readonly stateAdapter: StateAdapter;
  readonly tones: readonly ColorToneDefinition[];
}) {
  const setPresentation = (key: 'dialogOpen' | 'popoverOpen', value: boolean) =>
    props.stateAdapter.set(['repositorySource', 'colors', props.repository.id, key], value);
  const pickerProps = { ...props, setPresentation };
  return (
    <>
      <RepositoryColorPopover {...pickerProps} />
      <RepositoryColorDialog {...pickerProps} />
    </>
  );
}

/*** Host the picker in its normal anchored presentation. */
function RepositoryColorPopover(props: RepositoryColorPickerHostProps) {
  return (
    <Popover
      placement="bottom-start"
      open={props.color.popoverOpen}
      anchor={({ toggle }) => (
        <button
          aria-label={`Change color for ${props.repository.owner}/${props.repository.name}`}
          style={{ backgroundColor: props.color.primaryColor, height: 20, width: 20 }}
          type="button"
          onClick={toggle}
        />
      )}
      onOpenChange={open => props.setPresentation('popoverOpen', open)}
    >
      <RepositoryColorPickerContent {...props} />
    </Popover>
  );
}

/*** Host the picker in its fallback dialog when the popover lacks space. */
function RepositoryColorDialog(props: RepositoryColorPickerHostProps) {
  return (
    <Dialog
      closeOnBackdrop
      visible={props.color.dialogOpen}
      width="wide"
      onDismiss={() => props.setPresentation('dialogOpen', false)}
    >
      <RepositoryColorPickerContent {...props} />
    </Dialog>
  );
}

/*** Render the shared wheel and reset control for each supported presentation. */
function RepositoryColorPickerContent(props: RepositoryColorPickerHostProps) {
  return (
    <>
      <RepositoryColorPicker {...props} />
      <RepositoryColorReset repositoryId={props.repository.id} stateAdapter={props.stateAdapter} />
    </>
  );
}

/*** Render the wheel-only ZORA control using only Runtime-backed values. */
function RepositoryColorPicker(props: RepositoryColorPickerHostProps) {
  return (
    <ColorPicker
      harmony={props.color.harmony}
      height={620}
      primaryColor={props.color.primaryColor}
      tabs={['wheel']}
      testID={`repository-color-picker-${props.repository.id}`}
      tone={props.color.tone}
      tones={props.tones}
      width={560}
      onInsufficientSpaceChange={insufficient => {
        if (insufficient) props.setPresentation('popoverOpen', false);
        props.setPresentation('dialogOpen', insufficient);
      }}
      onValueChange={value => setPickerValue(props.stateAdapter, props.repository.id, value)}
    />
  );
}

/*** Restore the default color through Runtime rather than a component-local update. */
function RepositoryColorReset({
  repositoryId,
  stateAdapter,
}: {
  readonly repositoryId: string;
  readonly stateAdapter: StateAdapter;
}) {
  return (
    <Button
      size="s"
      variant="ghost"
      onPress={() => resetRepositoryColor(stateAdapter, repositoryId)}
    >
      Reset color
    </Button>
  );
}

/*** Apply picker values through the one canonical Runtime StateAdapter. */
function setPickerValue(
  stateAdapter: StateAdapter,
  repositoryId: string,
  value: { readonly harmony?: string; readonly primaryColor: string; readonly tone?: string }
) {
  void stateAdapter.set(
    ['repositorySource', 'colors', repositoryId, 'primaryColor'],
    value.primaryColor
  );
  if (value.harmony === undefined)
    void stateAdapter.delete?.(['repositorySource', 'colors', repositoryId, 'harmony']);
  else
    void stateAdapter.set(['repositorySource', 'colors', repositoryId, 'harmony'], value.harmony);
  if (value.tone === undefined)
    void stateAdapter.delete?.(['repositorySource', 'colors', repositoryId, 'tone']);
  else void stateAdapter.set(['repositorySource', 'colors', repositoryId, 'tone'], value.tone);
}

/*** Read one valid Runtime picker value before passing it to ZORA. */
function readRepositoryColorState(stateAdapter: StateAdapter, repositoryId: string) {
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
  };
}

/*** Read Runtime's serializable consumer-owned tone catalogue. */
function readRuntimeColorTones(stateAdapter: StateAdapter): readonly ColorToneDefinition[] {
  const result = stateAdapter.get('repositorySource.colorTones');
  return result.ok && Array.isArray(result.data) ? result.data.flatMap(toColorToneDefinition) : [];
}

/*** Restore the configured default through Runtime. */
function resetRepositoryColor(stateAdapter: StateAdapter, repositoryId: string): void {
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

/*** Narrow a serializable tone entry before it becomes a ZORA input. */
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

/*** Validate one serialized picker state. */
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
    typeof value.primaryColor === 'string'
  );
}

/*** Narrow serializable values to records. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Validate a Runtime repository row before it reaches interactive ZORA controls. */
function isWorkspaceRepositoryOption(value: unknown): value is WorkspaceRepositoryOption {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.owner === 'string' &&
    typeof value.url === 'string' &&
    typeof value.visibility === 'string' &&
    typeof value.selected === 'boolean'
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

interface RepositoryColorPickerHostProps {
  readonly color: RepositoryColorPickerState;
  readonly repository: WorkspaceRepositoryOption;
  readonly setPresentation: (key: 'dialogOpen' | 'popoverOpen', value: boolean) => unknown;
  readonly stateAdapter: StateAdapter;
  readonly tones: readonly ColorToneDefinition[];
}
