import type { StateAdapter } from '@ankhorage/contracts';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
} from '@ankhorage/runtime';

/***
 * Load the client-safe account view and run account actions through the existing same-origin GitHub
 * routes. Credentials stay in the server session.
 */
export async function executeAccountCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  stateAdapter: StateAdapter,
  beforeRedirect: () => void
): Promise<RuntimeCapabilityExecutionResult> {
  if (args.capability === 'account.load') return loadAccountAsync(stateAdapter);
  const action = readAction(args.input);
  if (args.capability !== 'account.perform' || action === undefined)
    return accountFailure('missing-operation', args.capability);
  void stateAdapter.set('account.open', false);
  if (action === 'workspace') void stateAdapter.set('savedWorkspaces.open', true);
  else {
    beforeRedirect();
    submitAccountForm(action);
  }
  return { data: null, ok: true };
}

/*** Publish the account view of the current server session into the shared state. */
async function loadAccountAsync(
  stateAdapter: StateAdapter
): Promise<RuntimeCapabilityExecutionResult> {
  const response = await fetch('/api/auth/github/session');
  if (!response.ok) return accountFailure('transport-error', 'account.load');
  const view = (await response.json()) as Record<string, boolean | string>;
  void stateAdapter.set('account.view', view);
  return { data: view, ok: true };
}

/*** Submit the sign-in or sign-out form of the existing GitHub routes. */
function submitAccountForm(action: AccountRedirectAction): void {
  const form = document.createElement('form');
  form.method = 'post';
  form.action = `/api/auth/github/${action === 'sign-out' ? 'logout' : 'login'}`;
  if (action === 'private-repositories') {
    const access = document.createElement('input');
    access.type = 'hidden';
    access.name = 'privateRepositoryAccess';
    access.value = 'true';
    form.append(access);
  }
  document.body.append(form);
  form.requestSubmit();
}

/*** Accept only the account actions the manifest can offer. */
function readAction(
  input: RuntimeCapabilityExecutionArgs['input']
): 'workspace' | AccountRedirectAction | undefined {
  const action =
    typeof input === 'object' && input !== null && 'action' in input ? input.action : undefined;
  return action === 'sign-in' ||
    action === 'sign-out' ||
    action === 'private-repositories' ||
    action === 'workspace'
    ? action
    : undefined;
}

/*** Report a bounded account failure without server or credential details. */
function accountFailure(
  code: 'missing-operation' | 'transport-error',
  capability: string
): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      { code, message: `Capability '${capability}' is unavailable.`, severity: 'error' },
    ],
    ok: false,
  };
}

type AccountRedirectAction = 'private-repositories' | 'sign-in' | 'sign-out';
