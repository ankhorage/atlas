import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { parseAppManifest } from '@ankhorage/contracts';
import {
  createExpoProjectMaterializer,
  type CreateExpoProjectMaterializerInput,
} from '@ankhorage/projects';

import { readAtlasApplicationDependenciesAsync } from '@/features/application-materialization/adapters/outbound/bun/readAtlasApplicationDependenciesAsync';
import { writeAtlasApplicationModuleAsync } from '@/features/application-materialization/adapters/outbound/bun/writeAtlasApplicationModuleAsync';
import { ATLAS_BINDING_CONTEXT } from '@/features/application-materialization/constants/bindingContext';
import { ATLAS_CAPABILITY_EXECUTOR } from '@/features/application-materialization/constants/capabilityExecutor';
import {
  ATLAS_COLOR_PICKER_REGISTRY_ENTRY,
  ATLAS_WORKSPACE_PANELS_REGISTRY_ENTRY,
} from '@/features/application-materialization/constants/componentRegistryEntry';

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
    applicationBindingContext: ATLAS_BINDING_CONTEXT,
    applicationCapabilityExecutor: ATLAS_CAPABILITY_EXECUTOR,
    applicationDependencies: await readAtlasApplicationDependenciesAsync(
      input.applicationDirectory
    ),
    applicationDirectory: input.applicationDirectory,
    componentRegistryEntries: [
      ATLAS_COLOR_PICKER_REGISTRY_ENTRY,
      ATLAS_WORKSPACE_PANELS_REGISTRY_ENTRY,
    ],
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
  await writeApplicationModulesAsync(input);
  return result;
}

/*** Write the application-owned modules that the generated shell and registry import. */
async function writeApplicationModulesAsync(input: AtlasApplicationInput) {
  await writeAtlasApplicationModuleAsync({
    ...input,
    declarationSource: CAPABILITY_EXECUTOR_DECLARATION,
    moduleSpecifier: ATLAS_CAPABILITY_EXECUTOR.moduleSpecifier,
    sourcePath: `${APPLICATION_MODULE_SOURCE_DIRECTORY}/${ATLAS_CAPABILITY_EXECUTOR.exportName}.ts`,
  });
  await writeAtlasApplicationModuleAsync({
    ...input,
    declarationSource: BINDING_CONTEXT_DECLARATION,
    moduleSpecifier: ATLAS_BINDING_CONTEXT.moduleSpecifier,
    sourcePath: `${APPLICATION_MODULE_SOURCE_DIRECTORY}/${ATLAS_BINDING_CONTEXT.exportName}.ts`,
  });
  await writeAtlasApplicationModuleAsync({
    ...input,
    declarationSource: COLOR_PICKER_DECLARATION,
    moduleSpecifier: ATLAS_COLOR_PICKER_REGISTRY_ENTRY.moduleSpecifier,
    sourcePath: `${APPLICATION_MODULE_SOURCE_DIRECTORY}/${ATLAS_COLOR_PICKER_REGISTRY_ENTRY.exportName}.tsx`,
  });
  await writeAtlasApplicationModuleAsync({
    ...input,
    declarationSource: WORKSPACE_PANELS_DECLARATION,
    moduleSpecifier: ATLAS_WORKSPACE_PANELS_REGISTRY_ENTRY.moduleSpecifier,
    sourcePath: `${APPLICATION_MODULE_SOURCE_DIRECTORY}/${ATLAS_WORKSPACE_PANELS_REGISTRY_ENTRY.exportName}.tsx`,
  });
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

const APPLICATION_MODULE_SOURCE_DIRECTORY = 'src/features/workspace/adapters/inbound/react';

const CAPABILITY_EXECUTOR_DECLARATION = `import type { ExpoRuntimeApplicationCapabilityExecutor } from '@ankhorage/expo-runtime/generated-app';

export declare const ${ATLAS_CAPABILITY_EXECUTOR.exportName}: ExpoRuntimeApplicationCapabilityExecutor;
`;

const BINDING_CONTEXT_DECLARATION = `import type { ExpoRuntimeApplicationBindingContextResolver } from '@ankhorage/expo-runtime/generated-app';

export declare const ${ATLAS_BINDING_CONTEXT.exportName}: ExpoRuntimeApplicationBindingContextResolver;
`;

const COLOR_PICKER_DECLARATION = `import type { ReactNode } from 'react';

export declare function ${ATLAS_COLOR_PICKER_REGISTRY_ENTRY.exportName}(props: {
  readonly repositoryId: string;
  readonly repositoryLabel: string;
}): ReactNode;
`;

const WORKSPACE_PANELS_DECLARATION = `import type { ReactNode } from 'react';

export declare function ${ATLAS_WORKSPACE_PANELS_REGISTRY_ENTRY.exportName}(): ReactNode;
`;

interface AtlasApplicationInput {
  readonly applicationDirectory: string;
  readonly targetDirectory: string;
  readonly resolveLockfileAsync?: CreateExpoProjectMaterializerInput['resolveLockfileAsync'];
}
