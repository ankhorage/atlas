import type { StateAdapter } from '@ankhorage/contracts';

import { readActiveWorkspaceId } from './readActiveWorkspaceId';
import { readRuntimeValue } from './readRuntimeValue';

/***
 * Resolve the settings scope exactly as the served workspace does: the open saved workspace, otherwise
 * the analyzed project.
 */
export function readSettingsScope(stateAdapter: StateAdapter): string {
  const identity = readRuntimeValue(
    stateAdapter,
    'workspaceAnalysis.live.workspace.value.projectIdentity'
  );
  return (
    readActiveWorkspaceId(stateAdapter) ??
    (typeof identity === 'string' && identity !== '' ? identity : 'default')
  );
}
