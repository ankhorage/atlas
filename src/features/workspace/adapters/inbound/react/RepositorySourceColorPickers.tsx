'use client';
import { useSyncExternalStore } from 'react';

import { COLOR_HARMONIES, parseHexColor } from '@ankhorage/color-theory';
import type { StateAdapter } from '@ankhorage/contracts';
import { Button } from '@ankhorage/zora/web/button';
import { ColorPicker, type ColorToneDefinition } from '@ankhorage/zora/web/color-picker';
import { Modal } from '@ankhorage/zora/web/modal';
import { Popover } from '@ankhorage/zora/web/popover';
import { Pressable } from '@ankhorage/zora/web/pressable';
import { Surface } from '@ankhorage/zora/web/surface';
import { View } from '@ankhorage/zora/web/view';

/*** Render one Runtime-backed color trigger inside its manifest-owned repository row. */
export function RepositorySourceColorPicker({
  repositoryId,
  repositoryLabel,
  stateAdapter,
}: {
  readonly repositoryId: string;
  readonly repositoryLabel: string;
  readonly stateAdapter: StateAdapter;
}) {
  useRuntimeRepositorySourceState(stateAdapter);
  const color = readRepositoryColorState(stateAdapter, repositoryId);
  const tones = readRuntimeColorTones(stateAdapter);
  if (color === undefined) return null;
  return (
    <RepositoryColorPickerHosts
      color={color}
      repositoryId={repositoryId}
      repositoryLabel={repositoryLabel}
      stateAdapter={stateAdapter}
      tones={tones}
    />
  );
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

/*** Render the existing popover and modal presentations from Runtime flags. */
function RepositoryColorPickerHosts(props: {
  readonly color: RepositoryColorPickerState;
  readonly repositoryId: string;
  readonly repositoryLabel: string;
  readonly stateAdapter: StateAdapter;
  readonly tones: readonly ColorToneDefinition[];
}) {
  const setPresentation = (key: 'dialogOpen' | 'popoverOpen', value: boolean) =>
    setPresentationFlag(props.stateAdapter, props.repositoryId, key, value);
  const pickerProps = { ...props, setPresentation };
  return (
    <>
      <RepositoryColorPopover {...pickerProps} />
      <RepositoryColorDialog {...pickerProps} />
    </>
  );
}

/*** Writes a presentation flag only when it changes, because every Runtime write notifies subscribers and the picker re-reports its space on each render. */
function setPresentationFlag(
  stateAdapter: StateAdapter,
  repositoryId: string,
  key: 'dialogOpen' | 'popoverOpen',
  value: boolean
): void {
  const path = ['repositorySource', 'colors', repositoryId, key];
  const current = stateAdapter.get(path);
  if (current.ok && current.data === value) return;
  void stateAdapter.set(path, value);
}

/*** Host the picker in its normal anchored presentation. */
function RepositoryColorPopover(props: RepositoryColorPickerHostProps) {
  return (
    <Popover
      anchor={({ toggle }) => (
        <button
          aria-label={`Change color for ${props.repositoryLabel}`}
          style={{ backgroundColor: props.color.primaryColor, height: 20, width: 20 }}
          type="button"
          onClick={toggle}
        />
      )}
      open={props.color.popoverOpen}
      placement="bottom-start"
      onOpenChange={open => props.setPresentation('popoverOpen', open)}
    >
      <RepositoryColorPickerContent
        {...props}
        onDismiss={() => props.setPresentation('popoverOpen', false)}
      />
    </Popover>
  );
}

/*** Hosts the picker in its fallback modal when the popover lacks space. */
function RepositoryColorDialog(props: RepositoryColorPickerHostProps) {
  const dismiss = () => props.setPresentation('dialogOpen', false);
  return (
    <Modal transparent visible={props.color.dialogOpen} onRequestClose={dismiss}>
      <View style={modalOverlayStyle}>
        <Pressable
          accessibilityLabel={`Close color picker for ${props.repositoryLabel}`}
          style={modalBackdropStyle}
          onPress={dismiss}
        />
        <Surface radius="l" style={modalSurfaceStyle} variant="raised">
          <RepositoryColorPickerContent {...props} onDismiss={dismiss} />
        </Surface>
      </View>
    </Modal>
  );
}

const modalOverlayStyle = {
  alignItems: 'center',
  flex: 1,
  justifyContent: 'center',
  padding: 16,
} as const;

const modalBackdropStyle = {
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  bottom: 0,
  left: 0,
  position: 'absolute' as const,
  right: 0,
  top: 0,
} as const;

const modalSurfaceStyle = {
  maxHeight: '100%',
  padding: 24,
  width: 560,
} as const;

/*** Render the shared wheel and reset control for each supported presentation. */
function RepositoryColorPickerContent(
  props: RepositoryColorPickerHostProps & { readonly onDismiss: () => void }
) {
  return (
    <>
      <RepositoryColorPicker {...props} />
      <RepositoryColorReset repositoryId={props.repositoryId} stateAdapter={props.stateAdapter} />
    </>
  );
}

/*** Render the wheel-only ZORA control using only Runtime-backed values. */
function RepositoryColorPicker(
  props: RepositoryColorPickerHostProps & { readonly onDismiss: () => void }
) {
  return (
    <ColorPicker
      harmony={props.color.harmony}
      height={620}
      primaryColor={props.color.primaryColor}
      tabs={['wheel']}
      testID={`repository-color-picker-${props.repositoryId}`}
      tone={props.color.tone}
      tones={props.tones}
      width={560}
      onDismiss={props.onDismiss}
      onInsufficientSpaceChange={insufficient => {
        if (insufficient) props.setPresentation('popoverOpen', false);
        props.setPresentation('dialogOpen', insufficient);
      }}
      onValueChange={value => setPickerValue(props.stateAdapter, props.repositoryId, value)}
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
  value: { readonly primaryColor: string; readonly harmony?: string; readonly tone?: string }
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
  readonly primaryColor: string;
  readonly dialogOpen?: boolean;
  readonly harmony?: string;
  readonly popoverOpen?: boolean;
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

interface RepositoryColorPickerState {
  readonly defaultColor: NonNullable<ReturnType<typeof parseHexColor>>;
  readonly dialogOpen: boolean;
  readonly popoverOpen: boolean;
  readonly primaryColor: NonNullable<ReturnType<typeof parseHexColor>>;
  readonly harmony?: (typeof COLOR_HARMONIES)[number];
  readonly tone?: string;
}

interface RepositoryColorPickerHostProps {
  readonly color: RepositoryColorPickerState;
  readonly repositoryId: string;
  readonly repositoryLabel: string;
  readonly stateAdapter: StateAdapter;
  readonly tones: readonly ColorToneDefinition[];
  readonly setPresentation: (key: 'dialogOpen' | 'popoverOpen', value: boolean) => unknown;
}
