import type { BindingValue, DataSourceDiagnostic, StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

import { toRuntimeRepository } from '@/features/workspace/adapters/inbound/react/toRuntimeRepository';
import {
  isWorkspaceSelectionSource,
  normalizeWorkspaceSelectionSource,
} from '@/features/workspace/application/use-cases/isWorkspaceSelectionSource';
import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

/*** Delegate Repository capabilities through Atlas's authenticated same-origin routes. */
export async function executeRepositorySourceCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  if (args.capability === 'repository.discover')
    return discoverRepositoriesAsync(
      readStringInput(args.input, 'source'),
      stateAdapter,
      args.signal
    );
  if (args.capability === 'repository.ownerInput') return preserveRepositoryOwnerInput(args.input);
  if (args.capability === 'repository.branches')
    return discoverRepositoryBranchesAsync(readStringInput(args.input, 'url'), stateAdapter);
  return missingRepositoryCapability(args.capability);
}

/*** Preserve the exact owner text while discovery owns owner validation. */
function preserveRepositoryOwnerInput(
  input: BindingValue | undefined
): RuntimeCapabilityExecutionResult {
  return { data: { owner: readStringInput(input, 'source') ?? '' }, ok: true };
}

/*** Use the existing credential-free inventory response as the public Repository discovery result. */
async function discoverRepositoriesAsync(
  source: string | undefined,
  stateAdapter: StateAdapter,
  signal: AbortSignal | undefined
): Promise<RuntimeCapabilityExecutionResult> {
  if (source === undefined || !isWorkspaceSelectionSource(source))
    return invalidRepositoryInput('repository.discover');
  const blockedUntil = readRateLimitUntil(stateAdapter);
  if (blockedUntil !== undefined && blockedUntil > Date.now())
    return rateLimitedRepositoryTransport('repository.discover', blockedUntil - Date.now());
  const owner = normalizeWorkspaceSelectionSource(source);
  void stateAdapter.set('repositorySource.discovery', { message: 'Loading repositories…' });
  const response = await fetch(`/api/workspace/inventory?${new URLSearchParams({ owner })}`, {
    signal,
  });
  if (!response.ok)
    return repositoryTransportFailureAsync('repository.discover', response, stateAdapter);
  const value: unknown = await response.json();
  if (!isRepositoryInventory(value)) return invalidRepositoryResponse('repository.discover');
  void stateAdapter.set('repositorySource.discovery', { message: '' });
  return {
    data: {
      owner: { login: value.owner, type: 'user', url: `https://github.com/${value.owner}` },
      repositories: value.repositories.map(toRuntimeRepository),
      repositoryOptions: value.repositories.map(repository => ({
        label: `${repository.owner}/${repository.name}`,
        value: repository.url,
      })),
      source,
    },
    ok: true,
  };
}

/*** Resolve a Runtime repository identity and share one authorized branch request per repository. */
async function discoverRepositoryBranchesAsync(
  url: string | undefined,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  if (url === undefined) return invalidRepositoryInput('repository.branches');
  const source = stateAdapter.get('repositorySource.owner');
  const repositories = stateAdapter.get('repositorySource.repositories');
  const repository = readRepositoryWithUrl(repositories, url);
  if (!source.ok || typeof source.data !== 'string' || repository === undefined)
    return invalidRepositoryInput('repository.branches');
  // The branches route authorizes one owner scope, so a multi-owner selection asks through each repository's own owner.
  const sourceValue = isWorkspaceSelectionSource(source.data) ? source.data : repository.owner;
  const requests = readBranchRequests(stateAdapter);
  const key = `${sourceValue}\n${repository.id}`;
  const shared = requests.get(key);
  if (shared !== undefined) return shared;
  const request = requestRepositoryBranchesAsync(
    new URLSearchParams({ repositoryId: repository.id, source: sourceValue })
  ).then(
    result => {
      if (!result.ok) requests.delete(key);
      return result;
    },
    (error: unknown) => {
      requests.delete(key);
      throw error;
    }
  );
  requests.set(key, request);
  return request;
}

/*** Fetch the authorized branch inventory; the request is shared, so no caller's signal may cancel it. */
async function requestRepositoryBranchesAsync(
  query: URLSearchParams
): Promise<RuntimeCapabilityExecutionResult> {
  const response = await fetch(`/api/workspace/branches?${query}`);
  if (!response.ok) return unavailableRepositoryTransport('repository.branches');
  const value: unknown = await response.json();
  if (!isBranchInventory(value)) return invalidRepositoryResponse('repository.branches');
  return {
    data: {
      branchOptions: value.branches.map(branch => ({ label: branch, value: branch })),
      branches: value.branches,
      repository: value.repository,
    },
    ok: true,
  };
}

/*** Keep branch discovery shared per Runtime state so repeated selection never repeats a completed or running request. */
function readBranchRequests(
  stateAdapter: StateAdapter
): Map<string, Promise<RuntimeCapabilityExecutionResult>> {
  const existing = branchRequests.get(stateAdapter);
  if (existing !== undefined) return existing;
  const created = new Map<string, Promise<RuntimeCapabilityExecutionResult>>();
  branchRequests.set(stateAdapter, created);
  return created;
}

const branchRequests = new WeakMap<
  StateAdapter,
  Map<string, Promise<RuntimeCapabilityExecutionResult>>
>();

/*** Read one string capability input without widening the trusted server boundary. */
function readStringInput(
  value: BindingValue | undefined,
  key: 'source' | 'url'
): string | undefined {
  if (!isRecord(value)) return undefined;
  const field = key === 'source' ? value.source : value.url;
  return typeof field === 'string' ? field : undefined;
}

/*** Find the serialized repository corresponding to one declared Repository capability URL. */
function readRepositoryWithUrl(
  result: ReturnType<StateAdapter['get']>,
  url: string
): WorkspaceRepositoryOption | undefined {
  if (!result.ok || !Array.isArray(result.data)) return undefined;
  return result.data.reduce<WorkspaceRepositoryOption | undefined>(
    (found, candidate) =>
      found ?? (isRepositoryOption(candidate) && candidate.url === url ? candidate : undefined),
    undefined
  );
}

/*** Confirm an inventory row before it becomes Runtime-visible state. */
function isRepositoryOption(value: unknown): value is WorkspaceRepositoryOption {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.owner === 'string' &&
    typeof value.url === 'string' &&
    typeof value.visibility === 'string'
  );
}

/*** Confirm the existing authorized inventory response shape. */
function isRepositoryInventory(value: unknown): value is {
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
} {
  return (
    isRecord(value) &&
    typeof value.owner === 'string' &&
    Array.isArray(value.repositories) &&
    value.repositories.every(isRepositoryOption)
  );
}

/*** Confirm the existing authorized branch response shape. */
function isBranchInventory(value: unknown): value is {
  readonly branches: readonly string[];
  readonly repository: { readonly defaultBranch: string };
} {
  return (
    isRecord(value) &&
    Array.isArray(value.branches) &&
    value.branches.every(branch => typeof branch === 'string') &&
    isRecord(value.repository) &&
    typeof value.repository.defaultBranch === 'string'
  );
}

/*** Narrow serializable values to records before field reads. */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/*** Preserve explicit Runtime diagnostics for an unsupported manifest capability. */
function missingRepositoryCapability(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'missing-operation');
}

/*** Preserve explicit Runtime diagnostics for malformed capability input. */
function invalidRepositoryInput(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'invalid-input');
}

/*** Preserve explicit Runtime diagnostics for a malformed authorized response. */
function invalidRepositoryResponse(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'invalid-response');
}

/*** Preserve the server boundary's failure without exposing authentication details. */
function unavailableRepositoryTransport(capability: string): RuntimeCapabilityExecutionResult {
  return repositoryCapabilityFailure(capability, 'transport-error');
}

/*** Retain GitHub's bounded retry window in Runtime state so repeated input cannot consume more quota. */
function readRateLimitUntil(stateAdapter: StateAdapter): number | undefined {
  const result = stateAdapter.get('repositorySource.discovery.rateLimitUntil');
  return result.ok && typeof result.data === 'number' ? result.data : undefined;
}

/*** Preserve an HTTP rate-limit response for Runtime while sharing its retry deadline with the manifest. */
async function repositoryTransportFailureAsync(
  capability: string,
  response: Response,
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  const retryAfterSeconds = readRetryAfterSeconds(response);
  const responseValue: unknown = await response.json().catch(() => undefined);
  const message = readTransportErrorMessage(responseValue);
  if (response.status === 429 && retryAfterSeconds !== undefined) {
    const delayMilliseconds = retryAfterSeconds * 1_000;
    void stateAdapter.set('repositorySource.discovery', {
      message: `${message} Try again in ${retryAfterSeconds} seconds.`,
      rateLimitUntil: Date.now() + delayMilliseconds,
    });
    return rateLimitedRepositoryTransport(capability, delayMilliseconds);
  }
  void stateAdapter.set('repositorySource.discovery', { message });
  return unavailableRepositoryTransport(capability);
}

/*** Convert HTTP Retry-After into a bounded positive delay before persisting it in Runtime state. */
function readRetryAfterSeconds(response: Response): number | undefined {
  const value = Number(response.headers.get('retry-after'));
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : undefined;
}

/*** Read the server's credential-safe diagnostic without admitting arbitrary response shapes. */
function readTransportErrorMessage(value: unknown): string {
  return isRecord(value) && typeof value.error === 'string'
    ? value.error
    : 'Repository discovery failed.';
}

/*** Represent a known GitHub retry window through Runtime's standard diagnostic contract. */
function rateLimitedRepositoryTransport(
  capability: string,
  delayMilliseconds: number
): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      {
        code: 'transport-error',
        message: `Capability '${capability}' is rate limited. Retry in ${Math.ceil(delayMilliseconds / 1_000)} seconds.`,
        severity: 'error',
      },
    ],
    ok: false,
  };
}

/*** Form one bounded diagnostic result for the Runtime capability boundary. */
function repositoryCapabilityFailure(
  capability: string,
  code: DataSourceDiagnostic['code']
): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      { code, message: repositoryCapabilityMessage(capability, code), severity: 'error' },
    ],
    ok: false,
  };
}

/*** Describe the bounded failure without exposing server or credential details. */
function repositoryCapabilityMessage(
  capability: string,
  code: DataSourceDiagnostic['code']
): string {
  if (code === 'missing-operation') return `Unsupported Repository capability '${capability}'.`;
  if (code === 'invalid-input') return `Capability '${capability}' received invalid input.`;
  if (code === 'invalid-response')
    return `Capability '${capability}' returned an invalid response.`;
  return `Capability '${capability}' is unavailable.`;
}
