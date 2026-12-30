import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import { createRuntimeMemoryStateAdapter } from '@ankhorage/runtime';
import { after, assert, before, describe, it } from '@artiphishle/testosterone';

import { materializeAtlasApplicationAsync } from '@/features/application-materialization/composition/materializeAtlasApplicationAsync';

describe('[materializeAtlasApplicationAsync]', () => {
  let targetDirectory = '';

  before(async () => {
    targetDirectory = await mkdtemp(resolve(tmpdir(), 'atlas-application-'));
    await materializeAtlasApplicationAsync({
      applicationDirectory: process.cwd(),
      resolveLockfileAsync: () => Promise.resolve(''),
      targetDirectory,
    });
  });

  after(async () => {
    await rm(targetDirectory, { force: true, recursive: true });
  });

  it('materializes the Atlas manifest without catalog Template content', async () => {
    const source = await readFile(resolve(process.cwd(), 'ankh.config.json'), 'utf8');
    const generated = await readFile(resolve(targetDirectory, 'ankh.config.json'), 'utf8');

    assert.equal(JSON.parse(generated).metadata.slug, JSON.parse(source).metadata.slug);
    assert.equal(JSON.parse(generated).templateProvenance, undefined);
  });

  it('routes the declared internal API to the page origin and composes the executor', async () => {
    const shell = await readFile(
      resolve(targetDirectory, 'src/generated/runtimeShell.tsx'),
      'utf8'
    );

    assert.equal(shell.includes('createSameOriginInternalRuntimeOperationTransport'), true);
    assert.equal(shell.includes('["dependency-graph"]'), true);
    assert.equal(shell.includes("from '@/atlas/executeRepositorySourceCapabilityAsync';"), true);
  });

  it('writes the existing Repository executor as a self-contained module', async () => {
    const modulePath = resolve(
      targetDirectory,
      'src/atlas/executeRepositorySourceCapabilityAsync.js'
    );
    const source = await readFile(modulePath, 'utf8');
    const imports = new Bun.Transpiler({ loader: 'js' }).scanImports(source);

    assert.deepEqual(
      imports.filter(({ path }) => !path.startsWith('@ankhorage/')),
      []
    );
    const { executeRepositorySourceCapabilityAsync } = await import(modulePath);
    const result = await executeRepositorySourceCapabilityAsync(
      { capability: 'repository.ownerInput', input: { source: 'ankhorage' } },
      createRuntimeMemoryStateAdapter()
    );
    assert.deepEqual(result, { data: { owner: 'ankhorage' }, ok: true });
  });

  it('registers the existing color picker with the shared Runtime StateAdapter', async () => {
    const registry = await readFile(
      resolve(targetDirectory, 'src/generated/runtimeComponentRegistry.tsx'),
      'utf8'
    );
    const source = await readFile(
      resolve(targetDirectory, 'src/atlas/RepositorySourceColorPickerEntry.js'),
      'utf8'
    );
    const imports = new Bun.Transpiler({ loader: 'js' }).scanImports(source);

    assert.equal(registry.includes("from '@/atlas/RepositorySourceColorPickerEntry';"), true);
    assert.equal(registry.includes("'RepositorySourceColorPicker': "), true);
    assert.equal(
      imports.some(({ path }) => path === 'react/jsx-runtime'),
      true
    );
    assert.deepEqual(
      imports.filter(({ path }) => !/^(@ankhorage\/|react($|\/jsx-runtime$))/u.test(path)),
      []
    );
    assert.equal(source.includes('useManifestContext'), true);
    assert.equal(source.includes('createRuntimeMemoryStateAdapter'), false);
  });
});
