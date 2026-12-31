import { TONE_PAIR_CATALOG } from '@ankhorage/color-theory';
import type { StateAdapter } from '@ankhorage/contracts';

import { createRuntimeRepositoryColor } from '@/features/workspace/adapters/inbound/react/createRuntimeRepositoryColor';
import { toRuntimeColorTone } from '@/features/workspace/adapters/inbound/react/toRuntimeColorTone';

import { isRepositoryColorState } from './isRepositoryColorState';

/***
 * Supply the picker state that a materialized application does not receive from a server-rendered
 * inventory. Existing tones and colors are kept, so a host that already owns them is unaffected.
 */
export function seedRepositoryColorState(
  stateAdapter: StateAdapter,
  repositoryId: string,
  repositoryColors: Readonly<Record<string, string>> = {}
): void {
  const tones = stateAdapter.get('repositorySource.colorTones');
  if (!tones.ok || !Array.isArray(tones.data))
    void stateAdapter.set('repositorySource.colorTones', TONE_PAIR_CATALOG.map(toRuntimeColorTone));
  const path = ['repositorySource', 'colors', repositoryId];
  const color = stateAdapter.get(path);
  if (color.ok && isRepositoryColorState(color.data)) return;
  void stateAdapter.set(
    path,
    createRuntimeRepositoryColor({ id: repositoryId }, { repositoryColors })
  );
}
