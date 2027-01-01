import type { StateAdapter } from '@ankhorage/contracts';

import { readRuntimeValue } from './readRuntimeValue';

/***
 * Keep browser storage the one settings authority and announce every changed value through shared
 * Runtime state, so each reader of the preferences renders them again.
 */
export function openSettingsStorage(
  stateAdapter: StateAdapter
): Pick<Storage, 'getItem' | 'setItem'> {
  return {
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => {
      if (window.localStorage.getItem(key) === value) return;
      window.localStorage.setItem(key, value);
      const revision = readRuntimeValue(stateAdapter, 'workspaceSettings.revision');
      void stateAdapter.set(
        'workspaceSettings.revision',
        typeof revision === 'number' ? revision + 1 : 1
      );
    },
  };
}
