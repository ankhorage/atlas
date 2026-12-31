'use client';
import { useEffect, useRef } from 'react';

import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { saveAuthRedirectSelection } from '@/features/workspace/adapters/inbound/react/saveAuthRedirectSelection';
import type { WorkspaceRestoreDetail } from '@/features/workspace/adapters/inbound/react/workspaceControlTypes';
import { createBrowserWorkspaceSessionStore } from '@/features/workspace/adapters/outbound/browser/createBrowserWorkspaceSessionStore';

/*** Carries the current owner, exclusions, and branches across a GitHub sign-in or sign-out redirect. */
export function useAuthRedirectWorkspaceRestore(input: AuthRedirectWorkspaceRestoreInput): void {
  const { activateWorkspace, repositoryColors, sourceRuntime } = input;
  const restoreInput = useRef({ activateWorkspace, repositoryColors });
  useEffect(() => {
    restoreInput.current = { activateWorkspace, repositoryColors };
  }, [activateWorkspace, repositoryColors]);
  useEffect(() => {
    // Only a page load consumes the one-shot selection; a later render must never consume what this page just saved.
    // A frame boundary lets a development remount cancel before the selection is consumed.
    const frame = requestAnimationFrame(() => {
      const session = createBrowserWorkspaceSessionStore(window.sessionStorage).consume();
      if (session !== undefined)
        restoreInput.current.activateWorkspace({
          ...session,
          repositoryColors: restoreInput.current.repositoryColors,
        });
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const saveBeforeRedirect = (event: SubmitEvent) => {
      if (isAuthRedirectForm(event.target))
        saveAuthRedirectSelection(sourceRuntime.materializeSelection(), window.sessionStorage);
    };
    document.addEventListener('submit', saveBeforeRedirect);
    return () => document.removeEventListener('submit', saveBeforeRedirect);
  }, [sourceRuntime]);
}

/*** Recognizes only the GitHub sign-in and sign-out forms that leave and re-enter the application. */
function isAuthRedirectForm(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLFormElement)) return false;
  const { pathname } = new URL(target.action, window.location.href);
  return pathname === '/api/auth/github/login' || pathname === '/api/auth/github/logout';
}

interface AuthRedirectWorkspaceRestoreInput {
  readonly repositoryColors: Readonly<Record<string, string>>;
  readonly sourceRuntime: Pick<
    ReturnType<typeof createRepositorySourceRuntime>,
    'materializeSelection'
  >;
  readonly activateWorkspace: (detail: WorkspaceRestoreDetail) => void;
}
