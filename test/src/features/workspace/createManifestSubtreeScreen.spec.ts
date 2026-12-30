import { parseAppManifest } from '@ankhorage/contracts';
import { assert, describe, it } from '@artiphishle/testosterone';

import { createManifestSubtreeScreen } from '@/features/workspace/adapters/inbound/react/createManifestSubtreeScreen';

import appManifest from '../../../../ankh.config.json';

describe('[createManifestSubtreeScreen]', () => {
  const parsed = parseAppManifest(appManifest);
  if (!parsed.ok) throw new Error(parsed.message);

  it('presents the header repository controls without the workspace data loaders', () => {
    const screen = createManifestSubtreeScreen(
      parsed.manifest,
      'workspace',
      'repository-source-controls'
    );

    assert.equal(screen.root.id, 'repository-source-controls');
    assert.equal('dataLoaders' in screen, false);
  });

  it('fails when the manifest no longer declares the node', () => {
    assert.throws(() => createManifestSubtreeScreen(parsed.manifest, 'workspace', 'missing'));
  });
});
