import type { WorkspaceRepositoryOption } from '@/features/workspace/composition/loadWorkspaceProjectSourceAsync';

/*** Copy domain inventory fields into Runtime's explicitly serializable state boundary. */
export function toRuntimeRepository(repository: WorkspaceRepositoryOption) {
  return {
    id: repository.id,
    name: repository.name,
    owner: repository.owner,
    selected: repository.selected,
    url: repository.url,
    visibility: repository.visibility,
  };
}
