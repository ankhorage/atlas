import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { afterEach, assert, beforeEach, describe, it } from '@artiphishle/testosterone';

import { copySelectedRepositoryLinksAsync } from '@/features/workspace/adapters/inbound/react/copySelectedRepositoryLinksAsync';

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

describe('[copySelectedRepositoryLinksAsync]', () => {
  let copied: string[] = [];

  beforeEach(() => {
    copied = [];
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        navigator: { clipboard: { writeText: async (text: string) => void copied.push(text) } },
      },
    });
  });

  afterEach(() => {
    if (originalWindow === undefined) Reflect.deleteProperty(globalThis, 'window');
    else Object.defineProperty(globalThis, 'window', originalWindow);
  });

  it('copies the selected repository URLs and ignores deselected ones', async () => {
    await copySelectedRepositoryLinksAsync(createState({ shared: false }));

    assert.deepEqual(copied, ['https://github.com/ankhorage/atlas']);
  });

  it('leaves the clipboard unchanged without a selection', async () => {
    await copySelectedRepositoryLinksAsync(createState({ atlas: false, shared: false }));

    assert.deepEqual(copied, []);
  });
});

/*** Hold two discovered repositories with the given selection overrides. */
function createState(selectionOverrides: Record<string, boolean>) {
  return createRuntimeMemoryStateAdapter({
    initialState: {
      repositorySource: {
        branches: {},
        owner: 'ankhorage',
        repositories: ['atlas', 'shared'].map(name => ({
          id: name,
          name,
          owner: 'ankhorage',
          selected: false,
          url: `https://github.com/ankhorage/${name}`,
          visibility: 'public',
        })),
        selectionDefault: true,
        selectionOverrides,
      },
    },
  });
}
