import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { assert, describe, it } from '@artiphishle/testosterone';

import { executeAccountCapabilityAsync } from '@/features/github-auth/adapters/inbound/react/executeAccountCapabilityAsync';

describe('[executeAccountCapabilityAsync]', () => {
  it('starts private-repository authorization again when the current session is marked private', async () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();
    void stateAdapter.set('account.view', {
      displayName: 'GitHub account',
      privateRepositoryAccess: true,
      status: 'authenticated',
    });
    const submitted: { action: string | null; method: string; privateAccess: unknown }[] = [];
    const captureSubmit = (event: Event) => {
      event.preventDefault();
      const form = event.target as HTMLFormElement;
      submitted.push({
        action: form.getAttribute('action'),
        method: form.method,
        privateAccess: form.querySelector<HTMLInputElement>('[name="privateRepositoryAccess"]')
          ?.value,
      });
    };
    document.addEventListener('submit', captureSubmit);

    try {
      await executeAccountCapabilityAsync(
        { capability: 'account.perform', input: { action: 'private-repositories' } },
        stateAdapter
      );
    } finally {
      document.removeEventListener('submit', captureSubmit);
    }

    assert.deepEqual(submitted, [
      { action: '/api/auth/github/login', method: 'post', privateAccess: 'true' },
    ]);
  });
});
