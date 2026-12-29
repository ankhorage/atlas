import type { SourceGraph } from '@ankhorage/dependency-graph';
import type { RuleEvaluationResult } from '@ankhorage/rules';
import type {
  ArchitectureDetectionResult,
  ArchitectureEvaluationResult,
  ArchitectureModel,
  ArchitectureProfile,
  ArchitectureProfileEvaluationResult,
} from '@ankhorage/rules-architecture';

import type { PackageDependencyGraph } from '@/types/dependencyAnalysis';
import type { ParserSelection } from '@/types/parserSelection';
import type { ProjectFileTree } from '@/types/projectFiles';

type AuditRuleMode = 'audit' | 'block' | 'off';
type AuditRulePolicy = 'advisory' | 'blocking';
type AuditRuleStatus = 'failed' | 'passed';

export type AuditArchitectureTarget =
  | { readonly id: ArchitectureModel['id']; readonly kind: 'model' }
  | { readonly id: ArchitectureProfile['id']; readonly kind: 'profile' };

export type AuditArchitectureEvaluation =
  | {
      readonly result: ArchitectureEvaluationResult;
      readonly target: Extract<AuditArchitectureTarget, { readonly kind: 'model' }>;
    }
  | {
      readonly result: ArchitectureProfileEvaluationResult;
      readonly target: Extract<AuditArchitectureTarget, { readonly kind: 'profile' }>;
    };

export interface AuditRuleConfiguration {
  readonly id: string;
  readonly mode: AuditRuleMode;
}

export interface AuditConfiguration {
  readonly failOnRuleViolation: boolean;
  readonly rules: readonly AuditRuleConfiguration[];
  readonly architectureTarget?: AuditArchitectureTarget;
}

export interface ResolveAuditConfigurationInput {
  readonly architectureTarget?: AuditArchitectureTarget;
  readonly failOnRuleViolation?: boolean;
  readonly rules?: readonly AuditRuleConfiguration[];
}

export interface ImportEvidence {
  readonly fileClass: string;
  readonly filePath: string;
  readonly importName: string;
  readonly isIntrinsic?: boolean;
}

export interface CycleEdgeEvidence {
  readonly from: string;
  readonly to: string;
  readonly via: readonly ImportEvidence[];
}

export interface PackageCycleDetail {
  readonly edges: readonly CycleEdgeEvidence[];
  /** Canonical graph identities retained for highlighting and persistence. */
  readonly packages: readonly string[];
  /** Human-readable labels derived from canonical graph metadata. */
  readonly displayPackages?: readonly string[];
  /** Repository owners represented by the cycle; empty for legacy single-project audits. */
  readonly projects?: readonly CycleProject[];
}

export interface CycleProject {
  readonly id: string;
  readonly label: string;
}

export interface AuditRuleResult<TEvidence = unknown> {
  readonly details: readonly string[];
  readonly evidence: TEvidence;
  readonly id: string;
  readonly message: string;
  readonly policy: AuditRulePolicy;
  readonly status: AuditRuleStatus;
}

export interface CyclicDependenciesEvidence {
  readonly cycles: readonly PackageCycleDetail[];
}

interface AuditEvaluation {
  readonly architecture: ArchitectureDetectionResult;
  readonly cyclicPackages: readonly PackageCycleDetail[];
  readonly genericRules: RuleEvaluationResult;
  readonly rules: readonly AuditRuleResult[];
  readonly architectureEvaluation?: AuditArchitectureEvaluation;
}

interface AuditSourceMetadata {
  readonly kind: 'github';
  readonly revision: string;
  readonly url: string;
}

export interface AuditMetaInput {
  readonly projectName?: string;
  readonly source?: AuditSourceMetadata;
  readonly workspaceIdentity?: string;
}

interface AuditMeta {
  readonly language: ParserSelection;
  readonly projectName: string;
  readonly timeEnd: number;
  readonly timeStart: number;
  readonly source?: AuditSourceMetadata;
  readonly workspaceIdentity?: string;
}

export interface Audit {
  readonly configuration: AuditConfiguration;
  readonly evaluation: AuditEvaluation;
  readonly files: ProjectFileTree;
  readonly meta: AuditMeta;
  readonly packageGraph: PackageDependencyGraph;
  readonly sourceGraph: string;
}

export interface EvaluateAuditRulesInput {
  readonly configuration: AuditConfiguration;
  readonly cyclicPackages: readonly PackageCycleDetail[];
  readonly sourceGraph: SourceGraph;
}

export interface EvaluateAuditRulesResult {
  readonly genericRules: RuleEvaluationResult;
  readonly rules: readonly AuditRuleResult[];
}
