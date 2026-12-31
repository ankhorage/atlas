'use client';
import type { PopoverMenuAction } from '@ankhorage/zora';
import { Avatar } from '@ankhorage/zora/web/avatar';
import { PopoverMenu } from '@ankhorage/zora/web/popover-menu';

import type { GitHubAuthView } from '@/features/github-auth/adapters/inbound/next/readGitHubAuthViewAsync';
import { GITHUB_ACCOUNT_ACTIONS } from '@/features/github-auth/constants/accountActions';

/*** Keep account access in one compact avatar menu without exposing credentials to the client. */
export function GitHubAuthControls({ auth, onWorkspaceOpen }: GitHubAuthControlsProps) {
  if (auth.status === 'unavailable') return <span role="status">{auth.message}</span>;
  const isAuthenticated = auth.status === 'authenticated';
  return (
    <>
      <form action="/api/auth/github/login" id="atlas-github-login" method="post" />
      <form action="/api/auth/github/login" id="atlas-github-private-login" method="post">
        <input name="privateRepositoryAccess" type="hidden" value="true" />
      </form>
      <form action="/api/auth/github/logout" id="atlas-github-logout" method="post" />
      <PopoverMenu
        actions={
          isAuthenticated
            ? createAuthenticatedActions(
                auth.privateRepositoryAccess,
                onWorkspaceOpen,
                () => submitAccountForm('atlas-github-private-login'),
                () => submitAccountForm('atlas-github-logout')
              )
            : createAnonymousActions(() => submitAccountForm('atlas-github-login'))
        }
        trigger={({ toggle }) => (
          <button
            aria-label={
              isAuthenticated ? `${auth.displayName} account menu` : 'GitHub account menu'
            }
            className="atlasAccountMenuTrigger"
            type="button"
            onClick={toggle}
          >
            <Avatar
              iconFallback={{ name: 'person-outline' }}
              label={isAuthenticated ? auth.displayName : 'GitHub account'}
              name={isAuthenticated ? auth.displayName : undefined}
              size="s"
              source={isAuthenticated && auth.avatarUrl ? { uri: auth.avatarUrl } : undefined}
            />
          </button>
        )}
      />
    </>
  );
}

interface GitHubAuthControlsProps {
  readonly auth: GitHubAuthView;
  readonly onWorkspaceOpen: () => void;
}

/*** Define account actions separately so the visual trigger remains compact and readable. */
function createAuthenticatedActions(
  privateRepositoryAccess: boolean,
  onWorkspaceOpen: () => void,
  requestPrivateAccess: () => void,
  signOut: () => void
): readonly PopoverMenuAction[] {
  const [workspace, privateRepositories, signOutAction] = GITHUB_ACCOUNT_ACTIONS.authenticated;
  return [
    { ...workspace, icon: { name: 'folder-outline' }, onPress: onWorkspaceOpen },
    {
      ...privateRepositories,
      icon: { name: 'lock-closed-outline' },
      selected: privateRepositoryAccess,
      onPress: requestPrivateAccess,
    },
    { ...signOutAction, icon: { name: 'log-out-outline' }, intent: 'danger', onPress: signOut },
  ];
}

/*** Limit anonymous account actions to the single possible next step. */
function createAnonymousActions(signIn: () => void): readonly PopoverMenuAction[] {
  const [signInAction] = GITHUB_ACCOUNT_ACTIONS.anonymous;
  return [{ ...signInAction, icon: { name: 'log-in-outline' }, onPress: signIn }];
}

/*** Submit a nearby form only in response to a menu action, never while rendering. */
function submitAccountForm(id: string): void {
  const form = document.getElementById(id);
  if (form instanceof HTMLFormElement) form.requestSubmit();
}
