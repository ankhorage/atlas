import type {
  DependencyImportEvidence,
  DependencyNodeClassification,
} from '@ankhorage/dependency-graph';
import type { Graph } from '@ankhorage/graph';

export interface PackageDependencyNodeData extends Readonly<Record<string, unknown>> {
  readonly classification: DependencyNodeClassification;
  /** Semantic source-graph node kind; identity never turns this into a visible compound segment. */
  readonly kind: 'module' | 'package';
  readonly label: string;
  readonly name: string;
  readonly parent: string;
  readonly path: string;
  readonly isIntrinsic?: boolean;
  readonly isWorkspaceRoot?: boolean;
  /** Immutable selected-repository identity, absent for unscoped single-project nodes. */
  readonly repositoryId?: string;
  /** Canonical repository metadata for audit presentation, never a checkout path. */
  readonly repositoryLabel?: string;
}

/** Stable Atlas presentation identity for one repository-backed analysis project. */
export interface RepositoryGraphIdentity {
  readonly id: string;
  readonly label: string;
}

export interface PackageDependencyEdgeData extends Readonly<Record<string, unknown>> {
  readonly evidence: readonly DependencyImportEvidence[];
  readonly weight: number;
}

export type PackageDependencyGraph = Graph<PackageDependencyNodeData, PackageDependencyEdgeData>;
