/*** Resolve a unique breadcrumb identity to the graph package scope it opens. */
export function resolveBreadcrumbNavigationPath(id: string): string {
  const prefix = 'workspace-package:';
  return id.startsWith(prefix) ? id.slice(prefix.length) : '';
}
