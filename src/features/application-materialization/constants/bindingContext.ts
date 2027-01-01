/** The application-owned binding context as the generated shell imports it. */
export const ATLAS_BINDING_CONTEXT = {
  exportName: 'resolveAtlasBindingContext',
  moduleSpecifier: '@/atlas/resolveAtlasBindingContext',
  statePaths: [
    'repositorySource',
    'savedWorkspaces',
    'account',
    'workspaceAnalysis',
    'workspaceNavigation',
  ],
} as const;
