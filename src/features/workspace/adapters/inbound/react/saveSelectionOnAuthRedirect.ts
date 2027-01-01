import type { createRepositorySourceRuntime } from '@/features/workspace/adapters/inbound/react/createRepositorySourceRuntime';
import { saveAuthRedirectSelection } from '@/features/workspace/adapters/inbound/react/saveAuthRedirectSelection';

/***
 * Keep the current selection whenever a GitHub sign-in or sign-out form leaves the application, so the
 * page load that follows the redirect can restore it.
 */
export function saveSelectionOnAuthRedirect(
  sourceRuntime: Pick<ReturnType<typeof createRepositorySourceRuntime>, 'materializeSelection'>
): void {
  if (typeof document === 'undefined') return;
  document.addEventListener('submit', event => {
    if (!(event.target instanceof HTMLFormElement)) return;
    const { pathname } = new URL(event.target.action, window.location.href);
    if (pathname === '/api/auth/github/login' || pathname === '/api/auth/github/logout')
      saveAuthRedirectSelection(sourceRuntime.materializeSelection(), window.sessionStorage);
  });
}
