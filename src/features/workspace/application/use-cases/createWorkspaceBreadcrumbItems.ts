import type { ProjectTreeNode } from '@/types/projectTree';

/*** Creates the active package breadcrumb trail without duplicating virtual repository identity. */
export function createWorkspaceBreadcrumbItems(
  currentPackage: string,
  projectName: string,
  projectTree: readonly ProjectTreeNode[]
): readonly WorkspaceBreadcrumb[] {
  const repositoryCrumbs = findRepositoryBreadcrumbs(currentPackage, projectTree);
  const projectCrumb = { id: ROOT_BREADCRUMB_ID, label: projectName };
  if (repositoryCrumbs !== null) return repositoryCrumbs;
  const packageSegments = normalizeGraphPackage(currentPackage).split('.').filter(Boolean);
  const packageItems = packageSegments.map((label, index) => ({
    id: createPackageBreadcrumbId(packageSegments.slice(0, index + 1).join('.')),
    label,
  }));

  return [projectCrumb, ...packageItems];
}

/*** Present virtual owner and repository labels without leaking technical graph identities. */
function findRepositoryBreadcrumbs(
  currentPackage: string,
  projectTree: readonly ProjectTreeNode[]
): null | readonly WorkspaceBreadcrumb[] {
  const match = projectTree
    .flatMap(owner => (owner.children ?? []).map(repository => ({ owner, repository })))
    .find(
      ({ repository }) =>
        repository.kind === 'virtual' &&
        repository.graphPackage !== '' &&
        (currentPackage === repository.graphPackage ||
          currentPackage.startsWith(`${repository.graphPackage}.`))
    );
  if (match === undefined) return null;

  const remainder = currentPackage
    .slice(match.repository.graphPackage.length)
    .replace(/^\./, '')
    .split('.')
    .filter(segment => segment && segment !== 'module' && segment !== 'package');
  return [
    {
      id: `${OWNER_BREADCRUMB_PREFIX}${match.repository.graphPackage}`,
      label: match.owner.label,
    },
    { id: createPackageBreadcrumbId(match.repository.graphPackage), label: match.repository.label },
    ...remainder.map((label, index) => ({
      id: createPackageBreadcrumbId(
        `${match.repository.graphPackage}.${remainder.slice(0, index + 1).join('.')}`
      ),
      label,
    })),
  ];
}

/*** Encodes a graph package identity so breadcrumb keys cannot collide with workspace controls. */
function createPackageBreadcrumbId(path: string): string {
  return `${PACKAGE_BREADCRUMB_PREFIX}${path}`;
}

/*** Normalizes navigation paths to the package identity representation used by the graph view. */
function normalizeGraphPackage(path: string): string {
  return path.replaceAll('/', '.').replace(/^\.+|\.+$/g, '');
}

const ROOT_BREADCRUMB_ID = 'workspace-root';
const OWNER_BREADCRUMB_PREFIX = 'workspace-owner:';
const PACKAGE_BREADCRUMB_PREFIX = 'workspace-package:';

interface WorkspaceBreadcrumb {
  readonly id: string;
  readonly label: string;
}
