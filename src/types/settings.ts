import type { LayoutOptions } from 'cytoscape';

export interface SettingsContextValue {
  readonly cytoscapeLayout: LayoutOptions['name'];
  readonly cytoscapeLayoutSpacing: number;
  readonly dependencyPackagePrefix: string;
  readonly enabledDependencyKinds: ReadonlySet<DependencyFilterKind>;
  readonly maxSubPackageDepth: number;
  readonly repositoryColors: Readonly<Record<string, string>>;
  readonly showCompoundNodes: boolean;
  readonly showVendorPackages: boolean;
  readonly subPackageDepth: number;
  readonly setCytoscapeLayout: (layout: LayoutOptions['name']) => void;
  readonly setCytoscapeLayoutSpacing: (layoutSpacing: number) => void;
  readonly setDependencyPackagePrefix: (prefix: string) => void;
  readonly setMaxSubPackageDepth: (depth: number) => void;
  readonly setRepositoryColor: (repositoryId: string, color: string | undefined) => void;
  readonly setSubPackageDepth: (depth: number) => void;
  readonly toggleDependencyKind: (kind: DependencyFilterKind) => void;
  readonly toggleShowCompoundNodes: () => void;
  readonly toggleShowVendorPackages: () => void;
}

export type DependencyFilterKind =
  'dependency' | 'devDependency' | 'optionalDependency' | 'peerDependency';
