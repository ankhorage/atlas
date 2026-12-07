/*** Creates the tab-scoped persistence boundary for the nonsecret selection that must survive one authentication redirect. */
export function createBrowserWorkspaceSessionStore(storage: Storage): BrowserWorkspaceSessionStore {
  return {
    consume: () => {
      const session = readSession(storage);
      storage.removeItem(WORKSPACE_SESSION_STORAGE_KEY);
      return session;
    },
    save: session => {
      try {
        storage.setItem(WORKSPACE_SESSION_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Restoring after an authentication redirect is best effort; a full store must not block sign-in.
      }
    },
  };
}

/*** Reads the stored selection, treating unreadable or malformed values as absent. */
function readSession(storage: Storage): BrowserWorkspaceSession | undefined {
  try {
    const value: unknown = JSON.parse(storage.getItem(WORKSPACE_SESSION_STORAGE_KEY) ?? 'null');
    return isWorkspaceSession(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/*** Rejects malformed, oversized, or credential-shaped browser persistence before use. */
function isWorkspaceSession(value: unknown): value is BrowserWorkspaceSession {
  return (
    typeof value === 'object' &&
    value !== null &&
    'source' in value &&
    typeof value.source === 'string' &&
    value.source.length <= MAX_SOURCE_LENGTH &&
    !/^https?:\/\/[^/]*@/u.test(value.source) &&
    'excludedRepositoryIds' in value &&
    Array.isArray(value.excludedRepositoryIds) &&
    value.excludedRepositoryIds.length <= MAX_EXCLUDED_REPOSITORIES &&
    value.excludedRepositoryIds.every(isBoundedString) &&
    'branchSelections' in value &&
    isBranchSelections(value.branchSelections)
  );
}

/*** Accepts a bounded record of repository identifiers to branch names. */
function isBranchSelections(value: unknown): value is Readonly<Record<string, string>> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.keys(value).length <= MAX_BRANCH_SELECTIONS &&
    Object.entries(value).every(([id, branch]) => isBoundedString(id) && isBoundedString(branch))
  );
}

/*** Accepts non-empty identifiers short enough to be real repository or branch names. */
function isBoundedString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_IDENTIFIER_LENGTH;
}

/*** Represents browser-restorable state without credentials, repository snapshots, or provider data. */
interface BrowserWorkspaceSession {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly excludedRepositoryIds: readonly string[];
  readonly source: string;
}

export interface BrowserWorkspaceSessionStore {
  /** Returns the saved selection once and removes it so ordinary page visits never replay it. */
  readonly consume: () => BrowserWorkspaceSession | undefined;
  readonly save: (session: BrowserWorkspaceSession) => void;
}

const WORKSPACE_SESSION_STORAGE_KEY = 'atlas.workspace-auth-redirect.v1';
const MAX_SOURCE_LENGTH = 512;
const MAX_EXCLUDED_REPOSITORIES = 5000;
const MAX_BRANCH_SELECTIONS = 1000;
const MAX_IDENTIFIER_LENGTH = 256;
