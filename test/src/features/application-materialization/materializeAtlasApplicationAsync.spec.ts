import { mkdtemp, readdir, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';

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
    // The generated modules import published packages that Atlas itself has installed.
    await symlink(resolve(process.cwd(), 'node_modules'), resolve(targetDirectory, 'node_modules'));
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
    assert.equal(shell.includes("from '@/atlas/executeAtlasCapabilityAsync';"), true);
  });

  it('writes the application executor as a self-contained module', async () => {
    const modulePath = resolve(targetDirectory, 'src/atlas/executeAtlasCapabilityAsync.js');
    const { imports } = await readModuleGraphAsync(modulePath);

    assert.deepEqual(
      imports.filter(({ path }) => !path.startsWith('@ankhorage/')),
      []
    );
    const { executeAtlasCapabilityAsync } = await import(modulePath);
    const result = await executeAtlasCapabilityAsync(
      { capability: 'repository.ownerInput', input: { source: 'ankhorage' } },
      createRuntimeMemoryStateAdapter()
    );
    assert.deepEqual(result, { data: { owner: 'ankhorage' }, ok: true });
  });

  it('bundles the per-StateAdapter sessions once for every application module', async () => {
    const directory = resolve(targetDirectory, 'src/atlas');
    const sources = await Promise.all(
      (await readdir(directory))
        .filter(name => name.endsWith('.js'))
        .map(name => readFile(resolve(directory, name), 'utf8'))
    );

    for (const declaration of [
      'function openWorkspaceAnalysisSession(',
      'function openRepositorySourceSession(',
    ]) {
      assert.equal(sources.filter(source => source.includes(declaration)).length, 1);
    }
  });

  it('registers the existing color picker with the shared Runtime StateAdapter', async () => {
    const registry = await readFile(
      resolve(targetDirectory, 'src/generated/runtimeComponentRegistry.tsx'),
      'utf8'
    );
    const { imports, source } = await readModuleGraphAsync(
      resolve(targetDirectory, 'src/atlas/RepositorySourceColorPickerEntry.js')
    );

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

  it('composes the reactive repository-source binding context over the shared state', async () => {
    const shell = await readFile(
      resolve(targetDirectory, 'src/generated/runtimeShell.tsx'),
      'utf8'
    );
    const { resolveAtlasBindingContext } = await import(
      resolve(targetDirectory, 'src/atlas/resolveAtlasBindingContext.js')
    );
    const stateAdapter = createRuntimeMemoryStateAdapter();

    assert.equal(shell.includes('<GeneratedApplicationBindingContext'), true);
    assert.equal(
      shell.includes(
        '["account","repositorySource","savedWorkspaces","workspaceAnalysis","workspaceNavigation"]'
      ),
      true
    );
    assert.equal(resolveAtlasBindingContext(stateAdapter).triggerLabel, 'Repositories (0/0)');
    await stateAdapter.set('repositorySource', {
      branches: {},
      owner: 'ankhorage',
      repositories: [
        {
          id: 'atlas',
          name: 'atlas',
          owner: 'ankhorage',
          url: 'https://github.com/ankhorage/atlas',
          visibility: 'public',
        },
      ],
      selectionDefault: true,
      selectionOverrides: {},
    });
    assert.equal(resolveAtlasBindingContext(stateAdapter).triggerLabel, 'Repositories (1/1)');
  });

  it('declares every package the application-owned modules import', async () => {
    const { dependencies } = JSON.parse(
      await readFile(resolve(targetDirectory, 'package.json'), 'utf8')
    ) as { readonly dependencies: Readonly<Record<string, string>> };
    const modules = await readdir(resolve(targetDirectory, 'src/atlas'));
    const sources = await Promise.all(
      modules
        .filter(name => name.endsWith('.js'))
        .map(name => readFile(resolve(targetDirectory, 'src/atlas', name), 'utf8'))
    );
    const packageNames = sources
      .flatMap(source => new Bun.Transpiler({ loader: 'js' }).scanImports(source))
      .filter(({ path }) => !path.startsWith('./'))
      .map(({ path }) =>
        path
          .split('/')
          .slice(0, path.startsWith('@') ? 2 : 1)
          .join('/')
      );

    assert.equal(packageNames.includes('@ankhorage/color-theory'), true);
    assert.deepEqual(
      packageNames.filter(name => dependencies[name] === undefined),
      []
    );
  });

  it('renders the manifest header with the repository controls and theme toggle', async () => {
    const registry = await readFile(
      resolve(targetDirectory, 'src/generated/runtimeComponentRegistry.tsx'),
      'utf8'
    );

    assert.equal(registry.includes('Heading'), true);
    assert.equal(registry.includes('ThemeModeToggle'), true);
    assert.equal(registry.includes('Avatar'), true);
    assert.equal(registry.includes('Image'), true);
  });

  it('registers the existing workspace panels with their stylesheets', async () => {
    const registry = await readFile(
      resolve(targetDirectory, 'src/generated/runtimeComponentRegistry.tsx'),
      'utf8'
    );
    const { imports } = await readModuleGraphAsync(
      resolve(targetDirectory, 'src/atlas/WorkspacePanelsEntry.js')
    );
    const files = await readdir(resolve(targetDirectory, 'src/atlas'));

    assert.equal(registry.includes("'AtlasWorkspacePanels': "), true);
    assert.equal(registry.includes('Breadcrumbs'), true);
    assert.deepEqual(
      imports.filter(
        ({ path }) =>
          path.startsWith('@ankhorage/zora/web/') &&
          path !== '@ankhorage/zora/web/graph-view' &&
          path !== '@ankhorage/zora/web/tree-view'
      ),
      []
    );
    assert.deepEqual(
      imports.filter(({ path }) => path.endsWith('.css') && !files.includes(path.slice(2))),
      []
    );
    assert.equal(files.includes('DependencyGraphView.module.css'), true);
  });
});

/*** Read one generated module together with the chunks it shares with its siblings. */
async function readModuleGraphAsync(entryPath: string) {
  const pending = [entryPath];
  const sources = new Map<string, string>();
  const imports: { readonly path: string }[] = [];
  for (let path = pending.pop(); path !== undefined; path = pending.pop()) {
    if (sources.has(path)) continue;
    const source = await readFile(path, 'utf8');
    sources.set(path, source);
    for (const imported of new Bun.Transpiler({ loader: 'js' }).scanImports(source)) {
      if (imported.path.startsWith('./') && imported.path.endsWith('.js'))
        pending.push(resolve(dirname(path), imported.path));
      else imports.push(imported);
    }
  }
  return { imports, source: [...sources.values()].join('\n') };
}
