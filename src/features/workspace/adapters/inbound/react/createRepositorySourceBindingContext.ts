import { isRepositorySourceState } from './isRepositorySourceState';

/*** Projects the Runtime-owned picker snapshot for declarative manifest reads. */
export function createRepositorySourceBindingContext(value: unknown): Record<string, unknown> {
  if (!isRepositorySourceState(value))
    return {
      noSelection: true,
      selectedCount: 0,
      totalCount: 0,
      triggerLabel: 'Repositories (0/0)',
      visibleRepositories: [],
    };
  const search = typeof value.search === 'string' ? value.search.toLocaleLowerCase() : '';
  const visibleRepositories = value.repositories
    .filter(repository =>
      `${repository.owner}/${repository.name}`.toLocaleLowerCase().includes(search)
    )
    .map(repository => ({ ...repository, label: `${repository.owner}/${repository.name}` }));
  const selectedCount = value.repositories.filter(
    repository => value.selectionOverrides[repository.id] ?? value.selectionDefault
  ).length;
  const totalCount = value.repositories.length;
  return {
    noSelection: selectedCount === 0,
    selectedCount,
    pickerDisabled: value.owner.includes(','),
    totalCount,
    triggerLabel: `Repositories (${selectedCount}/${totalCount})`,
    visibleRepositories,
  };
}
