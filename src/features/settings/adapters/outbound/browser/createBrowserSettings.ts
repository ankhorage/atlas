import { readSettingsEnvironment } from '@/features/settings/utils/readSettingsEnvironment';
import type { DependencyFilterKind, SettingsContextValue } from '@/types/settings';
import { isRepositoryColors } from '@/utils/isRepositoryColors';

/***
 * Read and write the persisted Atlas settings outside React, under the storage keys of the settings
 * provider, so a host without that provider shares the same preferences.
 */
export function createBrowserSettings(
  storage: Pick<Storage, 'getItem' | 'setItem'>,
  workspaceScope: string
): SettingsContextValue {
  const json = createJsonStorage(storage);
  const scope = `atlas.workspace.${encodeURIComponent(workspaceScope)}`;
  const graph = createGraphSettings(json);
  const dependencies = createDependencySettings(json, scope);
  const colors = createRepositoryColorSettings(json, `${scope}.repository-colors`);
  // Descriptors keep every value a live read of the storage.
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(graph),
      ...Object.getOwnPropertyDescriptors(dependencies),
      ...Object.getOwnPropertyDescriptors(colors),
    }
  ) as SettingsContextValue;
}

/*** Read and write JSON values, treating unreadable entries as absent. */
function createJsonStorage(storage: Pick<Storage, 'getItem' | 'setItem'>) {
  return {
    read: <Value>(key: string, fallback: Value): Value => {
      try {
        const value = storage.getItem(key);
        return value === null ? fallback : (JSON.parse(value) as Value);
      } catch {
        return fallback;
      }
    },
    write: (key: string, value: unknown) => storage.setItem(key, JSON.stringify(value)),
  };
}

/*** Own the graph preferences that are shared by every workspace. */
function createGraphSettings({ read, write }: ReturnType<typeof createJsonStorage>) {
  const environment = readSettingsEnvironment();
  const showCompoundNodes = () => read('showCompoundNodes', environment.showCompoundNodes);
  const showVendorPackages = () => read('showVendorPackages', environment.showVendorPackages);
  return {
    get cytoscapeLayout() {
      return read('cytoscapeLayout', environment.cytoscapeLayout);
    },
    get cytoscapeLayoutSpacing() {
      return read('cytoscapeLayoutSpacing', environment.cytoscapeLayoutSpacing);
    },
    get maxSubPackageDepth() {
      return read('maxSubPackageDepth', 1);
    },
    get showCompoundNodes() {
      return showCompoundNodes();
    },
    get showVendorPackages() {
      return showVendorPackages();
    },
    get subPackageDepth() {
      return read('subPackageDepth', environment.subPackageDepth);
    },
    setCytoscapeLayout: (layout: unknown) => write('cytoscapeLayout', layout),
    setCytoscapeLayoutSpacing: (spacing: number) => write('cytoscapeLayoutSpacing', spacing),
    setMaxSubPackageDepth: (depth: number) => write('maxSubPackageDepth', depth),
    setSubPackageDepth: (depth: number) => write('subPackageDepth', depth),
    toggleShowCompoundNodes: () => write('showCompoundNodes', !showCompoundNodes()),
    toggleShowVendorPackages: () => write('showVendorPackages', !showVendorPackages()),
  };
}

/*** Own the dependency visibility preferences of one workspace scope. */
function createDependencySettings(
  { read, write }: ReturnType<typeof createJsonStorage>,
  scope: string
) {
  const readKinds = () =>
    read<readonly DependencyFilterKind[]>(`${scope}.dependency.enabledKinds`, [
      'dependency',
      'devDependency',
      'peerDependency',
      'optionalDependency',
    ]);
  return {
    get dependencyPackagePrefix() {
      return read(`${scope}.dependency.packagePrefix`, '');
    },
    get enabledDependencyKinds() {
      return new Set(readKinds());
    },
    setDependencyPackagePrefix: (prefix: string) =>
      write(`${scope}.dependency.packagePrefix`, prefix),
    toggleDependencyKind: (kind: DependencyFilterKind) => {
      const kinds = readKinds();
      write(
        `${scope}.dependency.enabledKinds`,
        kinds.includes(kind) ? kinds.filter(candidate => candidate !== kind) : [...kinds, kind]
      );
    },
  };
}

/*** Own the validated repository color overrides of one workspace scope. */
function createRepositoryColorSettings(
  { read, write }: ReturnType<typeof createJsonStorage>,
  key: string
) {
  const readColors = () => {
    const colors = read<unknown>(key, {});
    return isRepositoryColors(colors) ? colors : {};
  };
  return {
    get repositoryColors() {
      return readColors();
    },
    setRepositoryColor: (repositoryId: string, color: string | undefined) => {
      const { [repositoryId]: _, ...remaining } = readColors();
      const next = color === undefined ? remaining : { ...remaining, [repositoryId]: color };
      if (isRepositoryColors(next)) write(key, next);
    },
  };
}
