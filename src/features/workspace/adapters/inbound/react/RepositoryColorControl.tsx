'use client';
import { type ColorHarmony, parseHexColorOrThrow } from '@ankhorage/color-theory';
import { Button } from '@ankhorage/zora/web/button';
import { ColorPicker, type ColorToneDefinition } from '@ankhorage/zora/web/color-picker';
import { Dialog } from '@ankhorage/zora/web/dialog';
import { Popover } from '@ankhorage/zora/web/popover';
import { useState } from 'react';

import { repositoryColor } from '@/constants/repositoryColor';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';
import type { SettingsContextValue } from '@/types/settings';

import styles from './WorkspaceHeader.module.css';

const PICKER_TONE = 'jewel-on-neutral-light';

interface RepositoryColorControlProps {
  readonly repository: WorkspaceRepositoryOption;
  readonly repositoryColorTones: readonly ColorToneDefinition[];
  readonly settings: SettingsContextValue;
}

/*** Edits one repository's persisted graph color without participating in repository selection. */
export function RepositoryColorControl({
  repository,
  repositoryColorTones,
  settings,
}: RepositoryColorControlProps) {
  const hasOverride = Object.hasOwn(settings.repositoryColors, repository.id);
  const color = parseHexColorOrThrow(
    hasOverride ? settings.repositoryColors[repository.id] : repositoryColor.default
  );
  const [picker, setPicker] = useState<RepositoryColorPickerState>(
    createRepositoryColorPickerState
  );
  const [insufficientSpace, setInsufficientSpace] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const handleInsufficientSpaceChange = (insufficient: boolean) => {
    if (insufficient) setPopoverOpen(false);
    setInsufficientSpace(insufficient);
  };

  return (
    <RepositoryColorPickerOverlay
      color={color}
      hasOverride={hasOverride}
      insufficientSpace={insufficientSpace}
      picker={picker}
      popoverOpen={popoverOpen}
      repository={repository}
      repositoryColorTones={repositoryColorTones}
      settings={settings}
      setInsufficientSpace={setInsufficientSpace}
      setPicker={setPicker}
      setPopoverOpen={setPopoverOpen}
      onInsufficientSpaceChange={handleInsufficientSpaceChange}
    />
  );
}

/*** Renders the measured popover and larger dialog hosts for one repository picker. */
function RepositoryColorPickerOverlay(props: RepositoryColorPickerOverlayProps) {
  return (
    <>
      <RepositoryColorPickerPopover {...props} />
      <RepositoryColorPickerDialog {...props} />
    </>
  );
}

/*** Opens the picker beside its repository swatch while the measured host is sufficient. */
function RepositoryColorPickerPopover(props: RepositoryColorPickerOverlayProps) {
  return (
    <Popover
      placement="bottom-start"
      open={props.popoverOpen}
      onOpenChange={props.setPopoverOpen}
      anchor={({ toggle }) => (
        <button
          aria-label={`Change color for ${props.repository.owner}/${props.repository.name}`}
          className={styles.repositoryColorSwatch}
          style={{ backgroundColor: props.color }}
          type="button"
          onClick={toggle}
        />
      )}
    >
      <div style={COLOR_PICKER_HOST_STYLE} onPointerDown={event => event.stopPropagation()}>
        <RepositoryColorPicker
          {...props}
          onDismiss={() => props.setPopoverOpen(false)}
          onInsufficientSpaceChange={props.onInsufficientSpaceChange}
        />
      </div>
    </Popover>
  );
}

/*** Presents the picker in Atlas's existing wide dialog when a popover cannot contain it. */
function RepositoryColorPickerDialog(props: RepositoryColorPickerOverlayProps) {
  return (
    <Dialog
      closeOnBackdrop
      visible={props.insufficientSpace}
      width="wide"
      onDismiss={() => props.setInsufficientSpace(false)}
    >
      <div style={COLOR_PICKER_HOST_STYLE}>
        <RepositoryColorPicker
          {...props}
          onDismiss={() => props.setInsufficientSpace(false)}
          onInsufficientSpaceChange={() => undefined}
        />
      </div>
    </Dialog>
  );
}

/*** Renders the ZORA-controlled picker while Atlas persists only its canonical primary color. */
function RepositoryColorPicker({
  color,
  hasOverride,
  picker,
  repository,
  repositoryColorTones,
  settings,
  setPicker,
  onDismiss,
  onInsufficientSpaceChange,
}: RepositoryColorPickerProps) {
  return (
    <div>
      <ColorPicker
        harmony={picker.harmony}
        height={620}
        primaryColor={color}
        tabs={['wheel']}
        testID={`repository-color-picker-${repository.id}`}
        tone={picker.tone}
        tones={repositoryColorTones}
        width={560}
        onDismiss={onDismiss}
        onInsufficientSpaceChange={onInsufficientSpaceChange}
        onValueChange={nextValue => {
          setPicker({ ...picker, harmony: nextValue.harmony, tone: nextValue.tone });
          settings.setRepositoryColor(repository.id, nextValue.primaryColor.toUpperCase());
        }}
      />
      <Button
        disabled={!hasOverride}
        size="s"
        variant="ghost"
        onPress={() => resetRepositoryColor(settings, repository.id, setPicker)}
      >
        Reset color
      </Button>
    </div>
  );
}

/*** Clear a saved repository color and return its controlled picker to the canonical default. */
function resetRepositoryColor(
  settings: SettingsContextValue,
  repositoryId: string,
  setPicker: (picker: RepositoryColorPickerState) => void
): void {
  settings.setRepositoryColor(repositoryId, undefined);
  setPicker(createRepositoryColorPickerState());
}

/*** Create the locally controlled presentation state around Atlas's persisted primary color. */
function createRepositoryColorPickerState(): RepositoryColorPickerState {
  return { tone: PICKER_TONE };
}

interface RepositoryColorPickerState {
  readonly harmony?: ColorHarmony;
  readonly tone?: string;
}

interface RepositoryColorPickerProps {
  readonly color: ReturnType<typeof parseHexColorOrThrow>;
  readonly hasOverride: boolean;
  readonly picker: RepositoryColorPickerState;
  readonly repository: WorkspaceRepositoryOption;
  readonly repositoryColorTones: readonly ColorToneDefinition[];
  readonly settings: SettingsContextValue;
  readonly setPicker: (picker: RepositoryColorPickerState) => void;
  readonly onDismiss: () => void;
  readonly onInsufficientSpaceChange: (insufficient: boolean) => void;
}

interface RepositoryColorPickerOverlayProps extends Omit<
  RepositoryColorPickerProps,
  'onDismiss' | 'onInsufficientSpaceChange'
> {
  readonly insufficientSpace: boolean;
  readonly popoverOpen: boolean;
  readonly setInsufficientSpace: (insufficient: boolean) => void;
  readonly setPopoverOpen: (open: boolean) => void;
  readonly onInsufficientSpaceChange: (insufficient: boolean) => void;
}

const COLOR_PICKER_HOST_STYLE = {
  height: 'min(620px, calc(100vh - 16px))',
  width: 'min(560px, calc(100vw - 16px))',
} as const;
