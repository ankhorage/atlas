'use client';
import { useManifestContext } from '@ankhorage/runtime';
import { GradientRendererProvider } from '@ankhorage/zora/web/gradient-renderer-provider';

import { ZoraGradientRenderer } from '@/features/theme/adapters/inbound/react/ZoraGradientRenderer';

import { RepositorySourceColorPicker } from './RepositorySourceColorPickers';

/***
 * Register the existing repository color picker with a materialized application, which passes only
 * manifest props, so the shared StateAdapter comes from the enclosing Runtime application scope.
 * The generated shell installs no gradient renderer, which the picker requires, so Atlas's own
 * renderer travels with this component.
 */
export function RepositorySourceColorPickerEntry({
  repositoryId,
  repositoryLabel,
}: {
  readonly repositoryId: string;
  readonly repositoryLabel: string;
}) {
  const { stateAdapter } = useManifestContext();
  if (stateAdapter === undefined) return null;
  return (
    <GradientRendererProvider renderer={ZoraGradientRenderer}>
      <RepositorySourceColorPicker
        repositoryId={repositoryId}
        repositoryLabel={repositoryLabel}
        stateAdapter={stateAdapter}
      />
    </GradientRendererProvider>
  );
}
