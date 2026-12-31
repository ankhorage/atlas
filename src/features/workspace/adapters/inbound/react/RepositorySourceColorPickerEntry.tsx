'use client';
import { useEffect } from 'react';

import { useManifestContext } from '@ankhorage/runtime';
import { GradientRendererProvider } from '@ankhorage/zora/web/gradient-renderer-provider';

import { createBrowserSettings } from '@/features/settings/adapters/outbound/browser/createBrowserSettings';
import { ZoraGradientRenderer } from '@/features/theme/adapters/inbound/react/ZoraGradientRenderer';

import { readActiveWorkspaceId } from './readActiveWorkspaceId';
import { RepositorySourceColorPicker } from './RepositorySourceColorPickers';
import { seedRepositoryColorState } from './seedRepositoryColorState';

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
  useEffect(() => {
    if (stateAdapter === undefined) return;
    const scope = readActiveWorkspaceId(stateAdapter) ?? 'default';
    seedRepositoryColorState(
      stateAdapter,
      repositoryId,
      createBrowserSettings(window.localStorage, scope).repositoryColors
    );
  }, [repositoryId, stateAdapter]);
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
