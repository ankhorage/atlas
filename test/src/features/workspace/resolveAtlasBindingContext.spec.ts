import type { StateAdapter } from '@ankhorage/contracts';
import { describe, expect, test } from 'bun:test';

import { resolveAtlasBindingContext } from '@/features/workspace/adapters/inbound/react/resolveAtlasBindingContext';

const labelFor = (view: unknown) =>
  resolveAtlasBindingContext({
    get: (path: string) => ({ ok: true, data: path === 'account.view' ? view : undefined }),
  } as unknown as StateAdapter).accountMenuLabel;

describe('resolveAtlasBindingContext account menu label', () => {
  test('names the GitHub login for an anonymous session', () => {
    expect(labelFor({ status: 'anonymous' })).toBe('GitHub sign-in');
  });

  test('names the signed-in account', () => {
    expect(labelFor({ status: 'authenticated', displayName: 'octocat' })).toBe('octocat');
  });

  test('does not offer a login while the session state is unknown', () => {
    expect(labelFor(undefined)).toBe('GitHub account');
  });
});
