import type { GitHubRepositoryVisibility } from '@ankhorage/repository/github';
import type { ProjectAnalysisSnapshot } from '@ankhorage/dependency-graph';

import type { Audit } from '@/types/audit';
import type { PackageDependencyGraph } from '@/types/dependencyAnalysis';
import type { ParserSelection } from '@/types/parserSelection';
import type { ProjectFileTree } from '@/types/projectFiles';
import type { ProjectTreeNode } from '@/types/projectTree';

export interface ProjectOverview {
  readonly packageGraph: PackageDependencyGraph;
  readonly projectIdentity: string;
  readonly tree: readonly ProjectTreeNode[];
  readonly evaluation: Audit['evaluation'];
}

/** A portable Atlas-owned workspace payload for an online or embedded host. */
export interface WorkspaceSnapshot {
  readonly version: 1;
  readonly audit: Audit;
  readonly navigationTree?: readonly ProjectTreeNode[];
}

export type WorkspaceLoadResult =
  | { readonly ok: true; readonly value: ProjectOverview }
  | { readonly ok: false; readonly error: string };

/*** Describes the transient outcome of loading one selected repository without changing its saved definition. */
export interface WorkspaceRepositoryLoadStatus {
  readonly failure?: WorkspaceRepositoryFailure;
  readonly description?: string;
  readonly repository: WorkspaceRepositoryIdentity;
  readonly status: 'cancelled' | 'failed' | 'loading' | 'successful';
}

/*** A credential-free repository record returned by authorized workspace inventory discovery. */
export interface WorkspaceRepositoryInventoryOption {
  readonly id: string;
  readonly name: string;
  readonly owner: string;
  readonly url: string;
  readonly visibility: GitHubRepositoryVisibility;
}

/*** The browser-to-server diff for one progressively analyzed workspace selection. */
export interface WorkspaceSelectionRequest {
  readonly addedRepositoryIds: readonly string[];
  readonly branchSelections?: Readonly<Record<string, string>>;
  readonly generation: number;
  readonly removedRepositoryIds: readonly string[];
  readonly runtimeId?: string;
  readonly source: string;
}

/*** A bounded, provider-safe explanation that may cross the workspace transport boundary. */
export interface WorkspaceRepositoryFailure {
  readonly category: WorkspaceRepositoryFailureCategory;
  /** An opaque identifier that lets support correlate one safe repository-operation failure. */
  readonly correlationId?: string;
  readonly retryAfterSeconds?: number;
  /** The Atlas boundary at which the repository operation stopped. */
  readonly stage?: WorkspaceRepositoryFailureStage;
}

/*** Classifies observable repository failures without exposing provider bodies, credentials, or paths. */
export type WorkspaceRepositoryFailureCategory =
  | 'authentication'
  | 'authorization'
  | 'cancelled'
  | 'not-found'
  | 'primary-rate-limit'
  | 'rate-limited'
  | 'secondary-rate-limit'
  | 'parsing'
  | 'runtime-limit'
  | 'timeout'
  | 'unknown'
  | 'upstream';

/** Identifies the bounded Atlas operation that produced a repository failure. */
export type WorkspaceRepositoryFailureStage = 'analysis' | 'materialization' | 'revision';

/*** Keeps repository presentation identity independent from checkout paths and provider response details. */
interface WorkspaceRepositoryIdentity {
  readonly id: string;
  readonly name: string;
  readonly owner: string;
}

/** A user-named, browser-portable description of a GitHub workspace. */
export interface WorkspaceDefinition {
  readonly version: 1;
  readonly id: string;
  readonly name: string;
  readonly sources: readonly WorkspaceSource[];
  readonly settings: WorkspacePresentationSettings;
  readonly branchSelections?: Readonly<Record<string, string>>;
}

/** Preserve owner-wide inclusion independently from explicit repository selections. */
export type WorkspaceSource =
  | {
      readonly kind: 'github-owner';
      readonly owner: string;
      readonly excludedRepositoryIds: readonly string[];
    }
  | { readonly kind: 'github-repository'; readonly repositoryId: string; readonly url: string };

/** Persist only graph presentation choices; analysis data belongs in the revision cache. */
export interface WorkspacePresentationSettings {
  readonly dependencyPrefix: string;
  readonly dependencyKinds: readonly ('runtime' | 'dev' | 'peer' | 'optional')[];
  readonly showCompoundNodes: boolean;
  readonly showVendorPackages: boolean;
  readonly subPackageDepth: number;
  readonly layout: string;
  readonly spacing: number;
  /** Explicit repository-only #RRGGBB overrides. Absent entries use the fixed graph default. */
  readonly repositoryColors: Readonly<Record<string, string>>;
}

/** Immutable identity for a safely reusable GitHub analysis within one authorization scope. */
export interface WorkspaceAnalysisCacheKey {
  readonly authorization: string;
  readonly provider: 'github';
  readonly repositoryId: string;
  readonly revision: string;
  readonly schemaVersion: number;
}

/*** A reusable, server-side repository analysis retained across workspace operations. */
export interface RepositoryAnalysis {
  readonly analysis: ProjectAnalysisSnapshot;
  readonly files: ProjectFileTree;
  readonly language: ParserSelection;
}
