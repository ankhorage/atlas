'use client';
import { useCallback, useEffect, useState } from 'react';

import {
  createWorkspaceSelectionController,
  type LiveWorkspace,
} from '@/features/workspace/adapters/inbound/react/createWorkspaceSelectionController';
import type { WorkspaceSelectionEventDetail } from '@/features/workspace/adapters/inbound/react/ProjectSourceForm';

export type { LiveWorkspace };

/*** Applies the newest streamed repository-selection operation without replacing the graph runtime. */
export function useWorkspaceRepositorySelection(
  initialSource: string | undefined,
  initialSelectedIds: readonly string[],
  liveWorkspace: LiveWorkspace,
  setLiveWorkspace: (value: ((current: LiveWorkspace) => LiveWorkspace) | LiveWorkspace) => void
): (detail: WorkspaceSelectionEventDetail) => void {
  const [controller] = useState(() =>
    createWorkspaceSelectionController({
      initialSelectedIds,
      initialSource,
      liveWorkspace,
      setLiveWorkspace,
    })
  );
  useEffect(() => controller.setWorkspace(liveWorkspace), [controller, liveWorkspace]);
  useEffect(() => controller.dispose, [controller]);
  return useCallback(detail => controller.select(detail), [controller]);
}
