'use client';
import { useSyncExternalStore } from 'react';

/*** Reports whether the graph-first mobile layout applies so only one layout's controls are mounted. */
export function useMobileWorkspace(): boolean {
  return useSyncExternalStore(
    subscribeToWorkspaceViewport,
    readMobileWorkspaceViewport,
    readDesktopWorkspaceViewport
  );
}

/*** Reports mobile viewport changes without sharing browser state outside the workspace boundary. */
function subscribeToWorkspaceViewport(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => undefined;
  const media = window.matchMedia(MOBILE_WORKSPACE_MEDIA_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/*** Reads whether the current browser viewport uses the graph-first workspace layout. */
function readMobileWorkspaceViewport(): boolean {
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(MOBILE_WORKSPACE_MEDIA_QUERY).matches;
}

/*** Keeps the server render deterministic until the browser applies its measured viewport. */
function readDesktopWorkspaceViewport(): boolean {
  return false;
}

const MOBILE_WORKSPACE_MEDIA_QUERY = '(max-width: 768px)';
