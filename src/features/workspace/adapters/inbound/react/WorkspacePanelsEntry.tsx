'use client';
import { useCallback, useMemo, useRef, useSyncExternalStore } from 'react';

import type { StateAdapter } from '@ankhorage/contracts';
import { useManifestContext } from '@ankhorage/runtime';
import { ActivityIndicator } from '@ankhorage/zora/web/activity-indicator';

import '../../../../theme/adapters/inbound/react/globals.css';

import type { AuditExportActions } from '@/features/audit/adapters/inbound/react/AuditExportPanel';
import { SettingsContext } from '@/features/settings/adapters/inbound/react/SettingsContext';
import { createBrowserSettings } from '@/features/settings/adapters/outbound/browser/createBrowserSettings';
import type { LiveWorkspace } from '@/features/workspace/adapters/inbound/react/createWorkspaceSelectionController';
import { openSettingsStorage } from '@/features/workspace/adapters/inbound/react/openSettingsStorage';
import { openWorkspaceAnalysisSession } from '@/features/workspace/adapters/inbound/react/openWorkspaceAnalysisSession';
import { selectWorkspaceExample } from '@/features/workspace/adapters/inbound/react/selectWorkspaceExample';
import { useWorkspaceNavigation } from '@/features/workspace/adapters/inbound/react/useWorkspaceNavigation';
import { WorkspaceMain } from '@/features/workspace/adapters/inbound/react/WorkspaceMain';

import { isRecord } from './isRecord';
import { readRuntimeValue } from './readRuntimeValue';
import { readSettingsScope } from './readSettingsScope';

/***
 * Register the existing graph, tree, rules, export, and settings panels with a materialized
 * application, over the workspace held in its shared StateAdapter.
 */
export function WorkspacePanelsEntry() {
  const { stateAdapter } = useManifestContext();
  return stateAdapter === undefined ? null : <WorkspacePanelsHost stateAdapter={stateAdapter} />;
}

/*** Project shared state into the props the served workspace composes from React state. */
function WorkspacePanelsHost({ stateAdapter }: { readonly stateAdapter: StateAdapter }) {
  const analysis = useRuntimeValue(stateAdapter, 'workspaceAnalysis');
  const account = useRuntimeValue(stateAdapter, 'account.view');
  const live = isRecord(analysis) && isRecord(analysis.live) ? analysis.live : undefined;
  if (live === undefined || (isRecord(analysis) && analysis.loading === true))
    return (
      <div style={LOADING_STYLE}>
        <ActivityIndicator testID="loader" />
      </div>
    );
  return (
    <RuntimeSettings stateAdapter={stateAdapter}>
      <WorkspaceAnalysis
        anonymous={isRecord(account) && account.status === 'anonymous'}
        currentSource={
          isRecord(analysis) && typeof analysis.currentSource === 'string'
            ? analysis.currentSource
            : undefined
        }
        live={live as unknown as LiveWorkspace}
        stateAdapter={stateAdapter}
      />
    </RuntimeSettings>
  );
}

/*** Provide the persisted settings, re-read whenever shared state announces a change. */
function RuntimeSettings({
  children,
  stateAdapter,
}: {
  readonly children: React.ReactNode;
  readonly stateAdapter: StateAdapter;
}) {
  const revision = useRuntimeValue(stateAdapter, 'workspaceSettings.revision');
  const scope = readSettingsScope(stateAdapter);
  const settings = useMemo(() => {
    void revision;
    // Copying reads every stored value once, so consumers see stable values until the next change.
    return { ...createBrowserSettings(openSettingsStorage(stateAdapter), scope) };
  }, [revision, scope, stateAdapter]);
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

/*** Render the served workspace body with package scope kept in shared state for breadcrumbs. */
function WorkspaceAnalysis({
  anonymous,
  currentSource,
  live,
  stateAdapter,
}: {
  readonly anonymous: boolean;
  readonly currentSource: string | undefined;
  readonly live: LiveWorkspace;
  readonly stateAdapter: StateAdapter;
}) {
  const scope = useRuntimeValue(stateAdapter, 'workspaceNavigation.currentPackage');
  const navigation = useWorkspaceNavigation(live.workspace, [
    typeof scope === 'string' ? scope : '',
    path => void stateAdapter.set('workspaceNavigation.currentPackage', path),
  ]);
  return (
    <div style={PANELS_STYLE}>
      <WorkspaceMain
        auditExportActions={AUDIT_EXPORT_ACTIONS}
        currentSource={currentSource}
        githubAuth={{ status: anonymous ? 'anonymous' : 'unavailable', message: '' }}
        navigation={navigation}
        projectName={live.projectName}
        repositoryStatuses={live.repositoryStatuses}
        selectionError={live.error}
        selectionRequired={live.selectionRequired === true && live.runtimeId === undefined}
        workspace={live.workspace}
        onRetry={
          live.runtimeId === undefined
            ? undefined
            : openWorkspaceAnalysisSession(stateAdapter).retryAsync
        }
        onSelectExample={example => selectWorkspaceExample(stateAdapter, example)}
      />
    </div>
  );
}

/*** Follow one shared state value. */
function useRuntimeValue(stateAdapter: StateAdapter, path: string): unknown {
  const changes = useRef(0);
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = stateAdapter.subscribe(path, () => {
        changes.current += 1;
        onChange();
      });
      // A write between the render and this subscription has to be read as well.
      changes.current += 1;
      return () => {
        if (subscription.ok) void subscription.data.unsubscribe();
      };
    },
    [path, stateAdapter]
  );
  useSyncExternalStore(
    subscribe,
    () => changes.current,
    () => 0
  );
  return readRuntimeValue(stateAdapter, path);
}

/*** Download one audit format through the same-origin export route. */
async function downloadAuditAsync(format: 'json' | 'xml', source?: string) {
  const query = new URLSearchParams({ format, ...(source === undefined ? {} : { source }) });
  const response = await fetch(`/api/audit?${query}`);
  if (!response.ok) throw new Error('Unable to export the audit.');
  return (await response.json()) as { readonly data: string; readonly filename: string };
}

const AUDIT_EXPORT_ACTIONS: AuditExportActions = {
  downloadJson: source => downloadAuditAsync('json', source),
  downloadXml: source => downloadAuditAsync('xml', source),
};

/** The generated shell has no page frame, so the panels claim the space below the header. */
const PANELS_STYLE = {
  display: 'flex',
  flex: '1 1 0',
  minHeight: 480,
  minWidth: 0,
  width: '100%',
} as const;

/** Keep the loading indicator compact and centered, as the served page's loading state does. */
const LOADING_STYLE = {
  ...PANELS_STYLE,
  alignItems: 'flex-start',
  justifyContent: 'center',
  padding: 24,
} as const;
