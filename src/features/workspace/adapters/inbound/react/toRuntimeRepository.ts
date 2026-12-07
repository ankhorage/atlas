import type { WorkspaceRepositoryInventoryOption } from '@/types/workspace';

/*** Copy domain inventory fields into Runtime's explicitly serializable state boundary. */
export function toRuntimeRepository(repository: WorkspaceRepositoryInventoryOption) {
  return {
    id: repository.id,
    name: repository.name,
    owner: repository.owner,
    selected: false,
    url: repository.url,
    visibility: repository.visibility,
  };
}
