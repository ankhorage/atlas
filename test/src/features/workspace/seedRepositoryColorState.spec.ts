import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { assert, describe, it } from '@artiphishle/testosterone';

import { seedRepositoryColorState } from '@/features/workspace/adapters/inbound/react/seedRepositoryColorState';

describe('[seedRepositoryColorState]', () => {
  it('supplies tones and a default color to an application without picker state', () => {
    const stateAdapter = createRuntimeMemoryStateAdapter();

    seedRepositoryColorState(stateAdapter, 'atlas');

    const tones = stateAdapter.get('repositorySource.colorTones');
    const color = stateAdapter.get(['repositorySource', 'colors', 'atlas', 'primaryColor']);
    const defaultColor = stateAdapter.get(['repositorySource', 'colors', 'atlas', 'defaultColor']);
    assert.equal(tones.ok && Array.isArray(tones.data) && tones.data.length > 0, true);
    assert.equal(color.ok && typeof color.data === 'string', true);
    assert.deepEqual(color, defaultColor);
  });

  it('keeps the colors and tones a host already owns', () => {
    const color = {
      defaultColor: '#336699',
      dialogOpen: false,
      popoverOpen: true,
      primaryColor: '#112233',
      tone: 'jewel-on-neutral-light',
    };
    const stateAdapter = createRuntimeMemoryStateAdapter({
      initialState: { repositorySource: { colorTones: [], colors: { atlas: color } } },
    });

    seedRepositoryColorState(stateAdapter, 'atlas');

    const stored = stateAdapter.get(['repositorySource', 'colors', 'atlas']);
    const tones = stateAdapter.get('repositorySource.colorTones');
    assert.deepEqual(stored.ok ? stored.data : undefined, color);
    assert.deepEqual(tones.ok ? tones.data : undefined, []);
  });
});
