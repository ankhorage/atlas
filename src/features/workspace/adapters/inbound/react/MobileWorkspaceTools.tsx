'use client';
import { Button } from '@ankhorage/zora/web/button';
import { Modal } from '@ankhorage/zora/web/modal';
import { Pressable } from '@ankhorage/zora/web/pressable';
import { Surface } from '@ankhorage/zora/web/surface';
import { Text } from '@ankhorage/zora/web/text';
import { View } from '@ankhorage/zora/web/view';

import { SettingsContext } from '@/features/settings/adapters/inbound/react/SettingsContext';
import { useSettings } from '@/features/settings/adapters/inbound/react/useSettings';
import { WorkspaceModalTitle } from '@/features/workspace/adapters/inbound/react/WorkspaceModalTitle';
import type { WorkspacePanelsProps } from '@/features/workspace/adapters/inbound/react/WorkspacePanels';
import { WorkspaceSidebar } from '@/features/workspace/adapters/inbound/react/WorkspaceSidebar';

/*** Presents the existing workspace tools without mounting a second graph or navigation state. */
export function MobileWorkspaceTools({
  activeTool,
  open,
  workspacePanels,
  onDismiss,
  onToolChange,
}: MobileWorkspaceToolsProps) {
  const settings = useSettings();

  return (
    <Modal transparent visible={open} onRequestClose={onDismiss}>
      <View style={modalOverlayStyle}>
        <Pressable
          accessibilityLabel="Dismiss workspace tools backdrop"
          style={modalBackdropStyle}
          onPress={onDismiss}
        />
        <Surface radius="l" style={modalSurfaceStyle} variant="raised">
          <View direction="column" gap="s">
            <WorkspaceModalTitle
              label="Close workspace tools"
              title="Workspace tools"
              onDismiss={onDismiss}
            />
            <Text>
              Inspect the project tree, rules, exports, and graph settings without leaving the
              graph.
            </Text>
            <SettingsContext.Provider value={settings}>
              <WorkspaceSidebar
                {...workspacePanels}
                mobile
                activeTool={activeTool}
                inspectedCycleId={workspacePanels.cycleInspection.inspection?.id ?? null}
                projectTree={workspacePanels.navigation.projectTree}
                selectedTreeIds={workspacePanels.navigation.selectedTreeIds}
                onCycleInspectionChange={workspacePanels.cycleInspection.change}
                onProjectTreeSelect={workspacePanels.navigation.selectProjectTreeNode}
                onToolChange={onToolChange}
              />
            </SettingsContext.Provider>
            <Button onPress={onDismiss}>Close</Button>
          </View>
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
  maxWidth: 960,
  padding: 24,
  width: '100%',
} as const;

interface MobileWorkspaceToolsProps {
  readonly activeTool: string;
  readonly open: boolean;
  readonly workspacePanels: WorkspacePanelsProps;
  readonly onDismiss: () => void;
  readonly onToolChange: (value: string) => void;
}
