'use client';

import { AuditRuleList } from '@/features/audit/adapters/inbound/react/AuditRuleList';
import { RuleDagExplorer } from '@/features/rule-explorer/adapters/inbound/react/RuleDagExplorer';
import type { Audit } from '@/types/audit';
import type { CycleInspection, CycleSelection } from '@/types/auditVisualization';

/*** Render only actual audit-rule findings while the Rules sidebar tab is active. */
export function AuditRulePanel({
  evaluation,
  cycleSelection,
  inspectedCycleId,
  onCycleInspectionChange,
}: AuditRulePanelProps) {
  return (
    <>
      <RuleDagExplorer evaluation={evaluation.genericRules} />
      <AuditRuleList
        cycleSelection={cycleSelection}
        evaluation={evaluation}
        inspectedCycleId={inspectedCycleId}
        onCycleInspectionChange={onCycleInspectionChange}
      />
    </>
  );
}

interface AuditRulePanelProps {
  readonly cycleSelection: CycleSelection;
  readonly evaluation: Audit['evaluation'];
  readonly inspectedCycleId?: null | string;
  readonly onCycleInspectionChange: (inspection: CycleInspection | null) => void;
}
