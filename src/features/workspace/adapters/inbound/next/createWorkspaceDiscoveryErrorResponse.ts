import { GitHubRepositoryDiscoveryError } from '@ankhorage/repository/github';

/*** Translate the Repository discovery contract into a credential-safe HTTP response. */
export function createWorkspaceDiscoveryErrorResponse(
  error: unknown,
  fallbackMessage: string
): Response {
  if (!(error instanceof GitHubRepositoryDiscoveryError))
    return Response.json({ error: fallbackMessage }, { status: 502 });
  const retryAfterSeconds = retryAfterSecondsFrom(error);
  return Response.json(
    {
      error: error.message,
      ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
    },
    {
      headers:
        retryAfterSeconds === undefined ? undefined : { 'retry-after': String(retryAfterSeconds) },
      status: error.code === 'rate-limited' ? 429 : 502,
    }
  );
}

/*** Convert the Repository delay to HTTP's whole-second Retry-After representation. */
function retryAfterSecondsFrom(error: GitHubRepositoryDiscoveryError): number | undefined {
  if (error.retryAfterMilliseconds === undefined) return undefined;
  return Math.max(1, Math.ceil(error.retryAfterMilliseconds / 1_000));
}
