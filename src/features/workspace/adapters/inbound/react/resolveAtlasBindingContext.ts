import type { StateAdapter } from '@ankhorage/contracts';

import { GITHUB_ACCOUNT_ACTIONS } from '@/features/github-auth/constants/accountActions';
import { resolveRepositorySourceBindingContext } from '@/features/workspace/adapters/inbound/react/resolveRepositorySourceBindingContext';
import { createWorkspaceBreadcrumbItems } from '@/features/workspace/application/use-cases/createWorkspaceBreadcrumbItems';
import type { ProjectTreeNode } from '@/types/projectTree';

import { isRecord } from './isRecord';

/*** Project the repository, saved-workspace, and account state for declarative manifest reads. */
export function resolveAtlasBindingContext(stateAdapter: StateAdapter): Record<string, unknown> {
  const read = (path: string) => {
    const result = stateAdapter.get(path);
    return result.ok ? result.data : undefined;
  };
  const view = read('account.view');
  const account = isRecord(view) ? view : {};
  const message = read('savedWorkspaces.message');
  const options = read('savedWorkspaces.options');
  const activeId = read('savedWorkspaces.activeId');
  return {
    ...resolveRepositorySourceBindingContext(stateAdapter),
    breadcrumbs: listBreadcrumbs(read),
    accountActions: listAccountActions(account),
    accountAvatarSource:
      typeof account.avatarUrl === 'string' ? { uri: account.avatarUrl } : undefined,
    accountMessage: account.status === 'unavailable' ? account.message : '',
    accountMenuLabel:
      typeof account.displayName === 'string'
        ? account.displayName
        : account.status === 'anonymous'
          ? 'GitHub sign-in'
          : 'GitHub account',
    accountName: typeof account.displayName === 'string' ? account.displayName : 'GitHub account',
    noActiveWorkspace: typeof activeId !== 'string' || activeId === '',
    savedWorkspaceOptions: Array.isArray(options) ? options : [],
    savedWorkspaceStatus:
      typeof message === 'string' && message !== ''
        ? message
        : read('savedWorkspaces.unsaved') === true
          ? 'Unsaved changes'
          : '',
  };
}

/*** Name the package scope of the analyzed workspace as the served header does. */
function listBreadcrumbs(read: (path: string) => unknown) {
  const projectName = read('workspaceAnalysis.live.projectName');
  const tree = read('workspaceAnalysis.live.workspace.value.tree');
  const currentPackage = read('workspaceNavigation.currentPackage');
  return createWorkspaceBreadcrumbItems(
    typeof currentPackage === 'string' ? currentPackage : '',
    typeof projectName === 'string' ? projectName : '',
    Array.isArray(tree) ? (tree as readonly ProjectTreeNode[]) : []
  );
}

/*** Offer exactly the actions that the served account menu offers for this session. */
function listAccountActions(account: Readonly<Record<string, unknown>>) {
  if (account.status === 'anonymous')
    return GITHUB_ACCOUNT_ACTIONS.anonymous.map(action => ({ ...action, variant: 'ghost' }));
  if (account.status !== 'authenticated') return [];
  return GITHUB_ACCOUNT_ACTIONS.authenticated.map(action => ({
    ...action,
    variant:
      action.id === 'private-repositories' && account.privateRepositoryAccess === true
        ? 'soft'
        : 'ghost',
  }));
}
