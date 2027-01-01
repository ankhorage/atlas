import { afterEach, assert, describe, it } from '@artiphishle/testosterone';

import {
  createWorkspaceSelectionController,
  type LiveWorkspace,
} from '@/features/workspace/adapters/inbound/react/createWorkspaceSelectionController';

const originalFetch = globalThis.fetch;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

describe('[createWorkspaceSelectionController]', () => {
  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalWindow === undefined) Reflect.deleteProperty(globalThis, 'window');
    else Object.defineProperty(globalThis, 'window', originalWindow);
  });

  it('clears the final repository locally without calling an expired selection runtime', () => {
    const addresses: string[] = [];
    let requests = 0;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        clearTimeout,
        history: {
          replaceState: (_data: unknown, _title: string, address: URL | string) =>
            addresses.push(address.toString()),
        },
        location: { href: 'http://atlas.local/?source=ankhorage' },
        setTimeout,
      },
    });
    globalThis.fetch = Object.assign(
      () => {
        requests += 1;
        return Promise.resolve(new Response(null, { status: 410 }));
      },
      { preconnect: originalFetch.preconnect }
    );
    let live: LiveWorkspace = {
      projectName: 'ankhorage',
      repositoryStatuses: undefined,
      runtimeId: 'expired-runtime',
      workspace: { ok: false, error: 'Dependency analysis failed.' },
    };
    const controller = createWorkspaceSelectionController({
      initialSelectedIds: ['atlas'],
      initialSource: 'ankhorage',
      liveWorkspace: live,
      setLiveWorkspace: value => {
        live = typeof value === 'function' ? value(live) : value;
      },
    });

    controller.select({ selectedIds: [], source: 'ankhorage' });

    assert.equal(requests, 0);
    assert.equal(live.runtimeId, undefined);
    assert.equal(live.selectionRequired, true);
    assert.equal(addresses.length, 1);
    controller.dispose();
  });
});
