import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { parseAppManifest } from '@ankhorage/contracts';
import {
  createExpoProjectMaterializer,
  type CreateExpoProjectMaterializerInput,
} from '@ankhorage/projects';

import { writeAtlasCapabilityExecutorAsync } from '@/features/application-materialization/adapters/outbound/bun/writeAtlasCapabilityExecutorAsync';
import { ATLAS_CAPABILITY_EXECUTOR } from '@/features/application-materialization/constants/capabilityExecutor';

/***
 * Materialize the Atlas application from its own root manifest through the published Projects and
 * Expo Runtime owners, without catalog Template provenance.
 *
 * Declared internal APIs are served by Atlas's own origin, so the generated application calls them
 * with the browser cookie session. The target directory must exist and be empty.
 */
export async function materializeAtlasApplicationAsync(input: AtlasApplicationInput) {
  const manifest = await readApplicationManifestAsync(input.applicationDirectory);
  const savedAt = new Date(0).toISOString();
  const revision = { id: manifest.metadata.version, manifest, savedAt };
  const result = await createExpoProjectMaterializer({
    applicationCapabilityExecutor: ATLAS_CAPABILITY_EXECUTOR,
    applicationDirectory: input.applicationDirectory,
    navigator: {
      bindings: { guards: {}, screens: {} },
      expoRouterVersion: EXPO_ROUTER_VERSION,
      platform: 'web',
    },
    resolveLockfileAsync: input.resolveLockfileAsync,
    sameOriginInternalApiIds: Object.values(manifest.infra.apis ?? {})
      .filter(api => api.origin === 'internal')
      .map(api => api.id),
    targetDirectory: input.targetDirectory,
    targetEnvironment: 'local',
  }).materializeAsync({
    project: {
      createdAt: savedAt,
      id: manifest.metadata.slug,
      manifest: { draft: null, revisions: [revision] },
      name: manifest.metadata.name,
      updatedAt: savedAt,
    },
    revision,
  });
  await writeAtlasCapabilityExecutorAsync(input);
  return result;
}

/*** Read the canonical manifest and fail before anything is written when it is invalid. */
async function readApplicationManifestAsync(applicationDirectory: string) {
  const source = await readFile(resolve(applicationDirectory, 'ankh.config.json'), 'utf8');
  const parsed = parseAppManifest(JSON.parse(source) as unknown);
  if (!parsed.ok) throw new Error(parsed.message);
  return parsed.manifest;
}

/*** Navigator requires an exact Expo Router release for the SDK that Expo Runtime generates. */
const EXPO_ROUTER_VERSION = '58.1.2';

interface AtlasApplicationInput {
  readonly applicationDirectory: string;
  readonly targetDirectory: string;
  readonly resolveLockfileAsync?: CreateExpoProjectMaterializerInput['resolveLockfileAsync'];
}
