import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

import { isRecord } from './isRecord';
import { isRepositoryOption } from './isRepositoryOption';

/*** Keep state that Runtime owns serializable and shaped for dynamic manifest paths. */
export function isRepositorySourceState(value: unknown): value is {
  readonly branches: Readonly<Record<string, unknown>>;
  readonly owner: string;
  readonly repositories: readonly WorkspaceRepositoryOption[];
  readonly selectionDefault: boolean;
  readonly selectionOverrides: Readonly<Record<string, boolean>>;
  readonly search?: string;
} {
  return (
    isRecord(value) &&
    typeof value.owner === 'string' &&
    Array.isArray(value.repositories) &&
    value.repositories.every(isRepositoryOption) &&
    typeof value.selectionDefault === 'boolean' &&
    isRecord(value.selectionOverrides) &&
    Object.values(value.selectionOverrides).every(selected => typeof selected === 'boolean') &&
    isRecord(value.branches)
  );
}
