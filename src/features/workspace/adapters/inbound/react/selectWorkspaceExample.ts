import type { StateAdapter } from '@ankhorage/contracts';

import { loadWorkspacePageAddress } from '@/features/workspace/adapters/inbound/react/loadWorkspacePageAddress';

/***
 * Open one bundled example without reloading the document, so the selected theme mode, which the
 * ZORA runtime holds in memory, survives the navigation. Browser history follows the same path.
 */
export function selectWorkspaceExample(
  stateAdapter: StateAdapter,
  example: 'java' | 'typescript'
): void {
  window.history.pushState(window.history.state, '', `?example=${example}`);
  const listener =
    historyListeners.get(stateAdapter) ?? (() => loadWorkspacePageAddress(stateAdapter));
  historyListeners.set(stateAdapter, listener);
  window.addEventListener('popstate', listener);
  loadWorkspacePageAddress(stateAdapter);
}

const historyListeners = new WeakMap<StateAdapter, () => void>();
