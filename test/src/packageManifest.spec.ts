import { readFile } from 'node:fs/promises';

import { isAppManifest } from '@ankhorage/contracts';
import type { EventBinding } from '@ankhorage/contracts/bindings';
import type { Capability } from '@ankhorage/contracts/capability';
import { areCapabilityCatalogsEqual, isCapabilityCatalog } from '@ankhorage/capability';
import { dependencyGraphApi } from '@ankhorage/dependency-graph/api';
import { assert, describe, it } from '@artiphishle/testosterone';

import { CAPABILITIES } from '@/capabilities';

/*** Require single-capability targets, the only form these manifest bindings declare. */
function toInvocationBindings(bindings: readonly EventBinding[] | undefined) {
  return bindings?.map(binding => {
    const { target } = binding;
    if (!('capability' in target)) throw new Error('Expected a single-capability invocation.');
    return { ...binding, target };
  });
}

describe('[package manifest]', () => {
  it('publishes generated Node entrypoints without TypeScript runtime sources', async () => {
    const manifest = JSON.parse(await readFile('package.json', 'utf8')) as PackageManifest;

    assert.deepEqual(manifest.files, [
      'dist',
      'ankh.config.json',
      'public',
      '.next/BUILD_ID',
      '.next/*.js',
      '.next/*.json',
      '.next/server',
      '.next/static',
      'offline/atlas-workspace.css',
      'offline/atlas-workspace.js',
      'README.md',
      'CHANGELOG.md',
      'LICENSE',
      'paradox',
    ]);
    assert.equal(manifest.files.includes('.next'), false);
    assert.equal(manifest.name, '@ankhorage/atlas');
    assert.equal('@ankhorage/templates' in manifest.dependencies, false);
    assert.match(manifest.dependencies['@ankhorage/color-theory'] ?? '', /^\^\d+\.\d+\.\d+$/u);
    assert.equal(manifest.bin.atlas, 'dist/bin/atlas.js');
    assert.equal(manifest.ankh.provider, './dist/cli/index.js');
    assert.equal(manifest.scripts['build:package'] !== undefined, true);
    assert.equal(manifest.scripts.build.includes('bun run build:package'), true);
    assert.deepEqual(manifest.exports['./cli'], {
      types: './dist/cli/index.d.ts',
      import: './dist/cli/index.js',
    });
    assert.deepEqual(manifest.exports['./capabilities'], {
      types: './dist/capabilities/index.d.ts',
      import: './dist/capabilities/index.js',
    });
    const runtimeEntrypoints = [
      manifest.bin.atlas,
      manifest.ankh.provider,
      getRuntimeImportTarget(manifest.exports['./cli']),
      getRuntimeImportTarget(manifest.exports['./capabilities']),
    ];
    assert.equal(
      runtimeEntrypoints.some(entrypoint => entrypoint.endsWith('.ts')),
      false
    );
    const manifestCapabilities = manifest.ankh.capabilities as readonly Capability[];

    assert.equal(isCapabilityCatalog(manifestCapabilities), true);
    assert.equal(areCapabilityCatalogsEqual(CAPABILITIES, manifestCapabilities), true);
  });

  it('declares Atlas as a canonical app with the dependency-graph action binding', async () => {
    const manifest: unknown = JSON.parse(await readFile('ankh.config.json', 'utf8'));

    assert.equal(isAppManifest(manifest), true);
    if (!isAppManifest(manifest)) return;
    assert.equal(manifest.metadata.category, 'developer_tools');
    assert.equal(manifest.activeThemeMode, 'light');
    assert.equal(manifest.navigator.routes[0]?.screenId, 'workspace');
    assert.equal(
      manifest.infra.apis?.['dependency-graph']?.endpoints.actions.operations['dependency-graph']
        ?.intent,
      'action'
    );
    assert.deepEqual(manifest.infra.apis?.['dependency-graph'], dependencyGraphApi.definition);
    assert.deepEqual(manifest.screens.workspace?.dataLoaders, [
      { capability: 'repository.initializeDefaultBranches' },
      { capability: 'repository.publishSelection' },
      { capability: 'repository.persistColors' },
      { capability: 'savedWorkspaces.load' },
      { capability: 'workspace.start' },
      { capability: 'account.load' },
    ]);
    assert.equal(manifest.themes[manifest.activeThemeId]?.id, manifest.metadata.themeId);
    const compute = manifest.infra.environments.local.deployment.compute;
    if (compute === undefined) throw new Error('Atlas local deployment must declare its compute.');
    assert.equal(compute.provider, 'local');
    assert.equal(manifest.infra.environments.local.deployment.runtime.provider, 'minikube');
    assert.deepEqual(manifest.infra.environments.local.workloads?.['atlas-web'], {
      id: 'atlas-web',
      artifact: { kind: 'image', image: 'atlas-web:local' },
      ports: { http: { port: 3000, publishedPort: 3000 } },
      environment: {
        ATLAS_PROJECT_PATH: { kind: 'literal', value: '/workspace' },
      },
      health: {
        kind: 'http',
        port: 3000,
        path: '/',
        intervalSeconds: 5,
        timeoutSeconds: 3,
        failureThreshold: 12,
      },
      exposure: 'public',
      replicas: 1,
    });
  });
  it('declares the repository-source control slice with canonical event bindings', async () => {
    const manifest: unknown = JSON.parse(await readFile('ankh.config.json', 'utf8'));

    assert.equal(isAppManifest(manifest), true);
    if (!isAppManifest(manifest)) return;
    assert.equal(manifest.state?.provider, 'legend');
    const header = manifest.screens.workspace?.root.children?.[0];
    assert.deepEqual(
      header?.children?.map(node => [node.id, node.type]),
      [
        ['workspace-brand-identity', 'View'],
        ['workspace-header-actions', 'View'],
      ]
    );
    const actions = header?.children?.find(node => node.id === 'workspace-header-actions');
    assert.equal(actions?.props?.testID, 'workspace-header-actions');
    assert.equal(actions?.props?.wrap, 'wrap');
    assert.deepEqual(
      actions?.children?.map(node => [node.id, node.type]),
      [
        ['repository-source-entry', 'Popover'],
        ['workspace-theme-mode-toggle', 'ThemeModeToggle'],
      ]
    );
    const entry = actions?.children?.find(node => node.id === 'repository-source-entry');
    assert.equal(entry?.props?.presentation, 'inline');
    const tools = entry?.children?.find(node => node.id === 'repository-source-tools');
    assert.deepEqual(
      tools?.children?.map(node => [node.id, node.type]),
      [
        ['repository-source-heading-region', 'View'],
        ['account-menu', 'Popover'],
        ['repository-source-controls', 'View'],
        ['repository-source-workspace-actions', 'View'],
        ['repository-source-footer', 'View'],
      ]
    );
    const source = tools?.children?.find(node => node.id === 'repository-source-controls');
    assert.deepEqual(
      source?.children?.map(node => [node.id, node.type]),
      [
        ['repository-source-owner', 'TextInput'],
        ['repository-source-discovery-status', 'Text'],
        ['repository-source-selection-actions', 'View'],
      ]
    );
    const selectionActions = source?.children?.find(
      node => node.id === 'repository-source-selection-actions'
    );
    assert.deepEqual(
      selectionActions?.children?.map(node => [node.id, node.type]),
      [
        ['repository-source-select-all', 'Button'],
        ['repository-source-deselect-all', 'Button'],
        ['repository-source-picker-region', 'View'],
      ]
    );
    const workspaceActions = tools?.children?.find(
      node => node.id === 'repository-source-workspace-actions'
    );
    assert.deepEqual(
      workspaceActions?.children?.map(node => [node.id, node.type]),
      [
        ['repository-source-copy-links', 'IconButton'],
        ['saved-workspaces', 'Popover'],
      ]
    );
    const ownerBindings = toInvocationBindings(
      manifest.dataBindings?.['repository-source-owner']?.events?.changeText
    );
    assert.equal(
      ownerBindings?.some(binding => binding.target.capability === 'repository.discover'),
      true
    );
    assert.deepEqual(
      ownerBindings?.find(binding => binding.target.capability === 'repository.discover')?.target
        .schedule,
      { delayMs: 400, kind: 'debounce' }
    );
    assert.equal(
      ownerBindings?.find(binding => binding.target.capability === 'repository.discover')?.when,
      undefined
    );
    assert.deepEqual(ownerBindings?.[1]?.target.input, {
      path: { kind: 'literal', value: 'repositorySource.owner' },
      value: {
        capability: 'repository.ownerInput',
        result: 'repository-source-owner-change',
        path: 'owner',
      },
    });
    const discoveryResultGuard = {
      capability: 'repository.discover',
      result: 'repository-source-discovery',
      path: 'source',
    };
    const discoveryResultStateBindings = ownerBindings?.filter(
      binding =>
        binding.target.capability === 'state.set' &&
        JSON.stringify(binding.when?.source) === JSON.stringify(discoveryResultGuard)
    );
    assert.equal(discoveryResultStateBindings?.length, 2);
    for (const binding of discoveryResultStateBindings ?? []) {
      assert.deepEqual(binding.when, {
        source: discoveryResultGuard,
        operator: 'eq',
        value: { capability: 'state.repositorySource.owner' },
      });
    }
    const picker = selectionActions?.children
      ?.find(node => node.id === 'repository-source-picker-region')
      ?.children?.find(node => node.id === 'repository-source-picker');
    assert.equal(picker?.type, 'Popover');
    assert.deepEqual(
      manifest.dataBindings?.['repository-source-picker']?.props?.triggerLabel?.value,
      { capability: 'context.triggerLabel' }
    );
    const pickerContent = picker?.children?.find(
      node => node.id === 'repository-source-picker-content'
    );
    assert.equal(pickerContent?.type, 'Card');
    assert.deepEqual(pickerContent?.props, { compact: true, padding: 's', tone: 'default' });
    assert.equal(picker?.props?.placement, 'bottom-start');
    assert.equal(picker?.props?.offset, 8);
    const pickerLayout = pickerContent?.children?.find(
      node => node.id === 'repository-source-picker-layout'
    );
    const repositoryScroll = pickerLayout?.children?.find(
      node => node.id === 'repository-source-repositories-scroll'
    );
    assert.equal(repositoryScroll?.type, 'ScrollView');
    assert.equal(repositoryScroll?.props?.maxHeight, 360);
    const repositoryRows = repositoryScroll?.children?.find(
      node => node.id === 'repository-source-repositories'
    );
    assert.equal(repositoryRows?.repeat?.itemAlias, 'repository');
    assert.equal(repositoryRows?.repeat?.keyPath, 'id');
    assert.deepEqual(repositoryRows?.repeat?.source, { capability: 'context.visibleRepositories' });
    assert.equal(
      repositoryRows?.repeat?.empty?.[0]?.props?.children,
      'No repositories match this search.'
    );
    const repositoryRow = repositoryRows?.children?.find(
      node => node.id === 'repository-source-repository-row'
    );
    assert.deepEqual(repositoryRow?.props, {
      align: 'center',
      direction: 'row',
      gap: 's',
      wrap: 'wrap',
    });
    assert.deepEqual(
      repositoryRow?.children?.map(node => [node.id, node.type]),
      [
        ['repository-source-repository-selection', 'Checkbox'],
        ['repository-source-repository-color', 'RepositorySourceColorPicker'],
        ['repository-source-repository-branch-container', 'View'],
      ]
    );
    assert.deepEqual(
      manifest.dataBindings?.['repository-source-repository-color']?.props?.repositoryId?.value,
      { capability: 'context.repository', path: 'id' }
    );
    assert.deepEqual(
      manifest.dataBindings?.['repository-source-repository-color']?.props?.repositoryLabel?.value,
      { capability: 'context.repository', path: 'label' }
    );
    assert.equal(
      toInvocationBindings(
        manifest.dataBindings?.['repository-source-search']?.events?.changeText
      )?.[0]?.target.capability,
      'state.set'
    );
    const selectionBindings = toInvocationBindings(
      manifest.dataBindings?.['repository-source-repository-selection']?.events?.checkedChange
    );
    assert.deepEqual(
      manifest.dataBindings?.['repository-source-repository-selection']?.props?.children?.value,
      { capability: 'context.repository', path: 'label' }
    );
    assert.equal(
      manifest.dataBindings?.['repository-source-repository-selection']?.props?.label,
      undefined
    );
    assert.equal(
      selectionBindings?.some(binding => binding.target.capability === 'repository.branches'),
      true
    );
    assert.equal(
      selectionBindings?.some(binding => binding.target.capability === 'state.delete'),
      true
    );
    assert.equal(
      toInvocationBindings(
        manifest.dataBindings?.['repository-source-repository-branch']?.events?.valueChange
      )?.[0]?.target.capability,
      'state.set'
    );
    const repeatedBranchValue =
      manifest.dataBindings?.['repository-source-repository-branch']?.props?.value?.value;
    assert.deepEqual(repeatedBranchValue, {
      kind: 'fallback',
      value: {
        kind: 'state',
        path: {
          kind: 'array',
          items: [
            { kind: 'literal', value: 'repositorySource' },
            { kind: 'literal', value: 'branches' },
            { capability: 'context.repository', path: 'id' },
            { kind: 'literal', value: 'branch' },
          ],
        },
      },
      fallback: { kind: 'literal', value: '' },
    });
  });
});

interface PackageManifest {
  readonly dependencies: Readonly<Record<string, string>>;
  readonly ankh: {
    readonly capabilities: readonly Capability[];
    readonly provider: string;
  };
  readonly bin: Readonly<Record<string, string>>;
  readonly exports: Readonly<Record<string, PackageExportTarget>>;
  readonly files: readonly string[];
  readonly name: string;
  readonly scripts: Readonly<Record<string, string>>;
}

type PackageExportTarget = string | PackageRuntimeExport;

interface PackageRuntimeExport {
  readonly import: string;
  readonly types: string;
}

function getRuntimeImportTarget(exportTarget: PackageExportTarget): string {
  if (typeof exportTarget === 'string') {
    throw new Error('Runtime package exports must declare JavaScript and declaration targets.');
  }
  return exportTarget.import;
}
