/** The owner-wide source policy that can be restored into the shared Runtime picker state. */
export interface WorkspaceRestoreDetail {
  readonly branchSelections: Readonly<Record<string, string>>;
  readonly excludedRepositoryIds: readonly string[];
  readonly repositoryColors: Readonly<Record<string, string>>;
  readonly source: string;
}

export interface WorkspaceOpenDetail extends WorkspaceRestoreDetail {
  readonly href: string;
  readonly id: string;
}
