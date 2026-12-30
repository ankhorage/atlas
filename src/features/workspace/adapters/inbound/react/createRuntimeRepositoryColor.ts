import { repositoryColor } from '@/constants/repositoryColor';
import type { SettingsContextValue } from '@/types/settings';

/*** Create one serializable Runtime picker value from the persisted repository override. */
export function createRuntimeRepositoryColor(
  repository: { readonly id: string },
  settings: Pick<SettingsContextValue, 'repositoryColors'>
) {
  const defaultColor = repositoryColor.default;
  return {
    defaultColor,
    dialogOpen: false,
    popoverOpen: false,
    primaryColor: settings.repositoryColors[repository.id] ?? defaultColor,
    tone: 'jewel-on-neutral-light',
  };
}
