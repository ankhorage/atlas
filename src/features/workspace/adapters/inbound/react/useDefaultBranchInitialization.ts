'use client';
import { useEffect } from 'react';

import type { StateAdapter } from '@ankhorage/contracts';

import { initializeRepositoryDefaultBranchesAsync } from '@/features/workspace/adapters/inbound/react/initializeRepositoryDefaultBranchesAsync';

/*** Keeps every selected repository's default branch initialized for as long as the shared Runtime state is mounted. */
export function useDefaultBranchInitialization(stateAdapter: StateAdapter): void {
  useEffect(() => {
    void initializeRepositoryDefaultBranchesAsync(stateAdapter);
    const subscription = stateAdapter.subscribe(
      'repositorySource',
      () => void initializeRepositoryDefaultBranchesAsync(stateAdapter)
    );
    return () => {
      if (subscription.ok) void subscription.data.unsubscribe();
    };
  }, [stateAdapter]);
}
