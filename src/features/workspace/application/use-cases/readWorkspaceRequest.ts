/***
 * Read the workspace a page address asks for. Repository ids stay an explicit query field that the
 * server validates against its own discovery.
 */
export function readWorkspaceRequest(params: WorkspaceRequestParameters): WorkspaceRequest {
  const example = readScalar(params.example);
  const source =
    example === 'java' || example === 'typescript'
      ? `example:${example}`
      : readScalar(params.source);
  const repositories = readScalar(params.repositories);
  return {
    loadSource:
      source === undefined || repositories === undefined || source.includes('|')
        ? source
        : `${source}|include=${repositories}`,
    repositoryIds: readRepositoryIds(repositories),
    source,
  };
}

/*** Read the bounded repository identities of one comma-separated query value. */
function readRepositoryIds(value: string | undefined): readonly string[] {
  if (value === undefined) return [];
  return value
    .split(',')
    .filter(id => id.length > 0 && id.length <= 256)
    .toSorted();
}

/*** Read one scalar search parameter while ignoring repeated values. */
function readScalar(value: readonly string[] | string | undefined): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

interface WorkspaceRequestParameters {
  readonly example?: readonly string[] | string;
  readonly repositories?: readonly string[] | string;
  readonly source?: readonly string[] | string;
}

interface WorkspaceRequest {
  /** The source handed to the loader, narrowed to the requested repositories. */
  readonly loadSource: string | undefined;
  readonly repositoryIds: readonly string[];
  /** The source as the address names it. */
  readonly source: string | undefined;
}
