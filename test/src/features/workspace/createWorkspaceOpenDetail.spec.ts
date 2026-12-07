import { assert, describe, it } from '@artiphishle/testosterone';

import { createWorkspaceOpenDetail } from '@/features/workspace/adapters/inbound/react/createWorkspaceOpenDetail';
import type { WorkspaceDefinition } from '@/types/workspace';

describe('[createWorkspaceOpenDetail]', () => {
  it('exposes the saved source, exclusions, branches, colors, and navigation target', () => {
    const workspace: WorkspaceDefinition = {
      version: 1,
      id: 'saved',
      name: 'Saved',
      sources: [{ kind: 'github-owner', owner: 'ankhorage', excludedRepositoryIds: ['R_b'] }],
      settings: {
        dependencyKinds: ['runtime'],
        dependencyPrefix: '@ankhorage/',
        layout: 'breadthfirst',
        repositoryColors: { R_a: '#112233' },
        showCompoundNodes: true,
        showVendorPackages: false,
        spacing: 80,
        subPackageDepth: 2,
      },
      branchSelections: { R_a: 'dev' },
    };

    const detail = createWorkspaceOpenDetail(workspace);

    assert.deepEqual(detail, {
      branchSelections: { R_a: 'dev' },
      excludedRepositoryIds: ['R_b'],
      href: '/?source=ankhorage%7Cexclude%3DR_b&workspace=saved',
      id: 'saved',
      repositoryColors: { R_a: '#112233' },
      source: 'ankhorage',
    });
  });
});
