/** The account actions offered in every Atlas host, by authentication state. */
export const GITHUB_ACCOUNT_ACTIONS = {
  anonymous: [{ id: 'sign-in', title: 'Sign in' }],
  authenticated: [
    { id: 'workspace', title: 'Workspace' },
    { id: 'private-repositories', title: 'Show private repositories' },
    { id: 'sign-out', title: 'Sign out' },
  ],
} as const;
