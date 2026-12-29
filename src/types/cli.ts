import type { AuditArchitectureTarget, AuditRuleConfiguration } from '@/types/audit';

export interface AtlasCliOptions {
  readonly failOnRuleViolation: boolean;
  readonly help: boolean;
  readonly open: boolean;
  readonly out: string;
  readonly pretty: boolean;
  readonly prod: boolean;
  readonly rules: readonly AuditRuleConfiguration[];
  readonly serve: boolean;
  readonly verbose: boolean;
  readonly waitMs: number;
  readonly architectureTarget?: AuditArchitectureTarget;
  readonly exportFormat?: 'csv' | 'json' | 'offline';
  readonly port?: number;
  readonly source?: string;
}
