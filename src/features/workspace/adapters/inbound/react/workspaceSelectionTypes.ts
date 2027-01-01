export interface WorkspaceSelectionEventDetail {
  readonly selectedIds: readonly string[];
  readonly source: string;
  readonly branchSelections?: Readonly<Record<string, string>>;
  /** The discovered default branch of each selected repository whose default is known. */
  readonly defaultBranches?: Readonly<Record<string, string>>;
  /** Marks a saved-workspace activation that replaces, rather than amends, the running analysis. */
  readonly supersede?: boolean;
}
