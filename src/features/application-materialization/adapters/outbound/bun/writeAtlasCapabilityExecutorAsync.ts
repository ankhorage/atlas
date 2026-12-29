import { build } from 'bun';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

import { ATLAS_CAPABILITY_EXECUTOR } from '@/features/application-materialization/constants/capabilityExecutor';

/***
 * Bundle Atlas's Repository capability executor into the materialized application. Published
 * Ankhorage packages stay imports so the generated application resolves its own released copies.
 */
export async function writeAtlasCapabilityExecutorAsync(input: {
  readonly applicationDirectory: string;
  readonly targetDirectory: string;
}) {
  const result = await build({
    entrypoints: [resolve(input.applicationDirectory, EXECUTOR_SOURCE_PATH)],
    external: ['@ankhorage/*'],
    format: 'esm',
    target: 'browser',
    tsconfig: resolve(input.applicationDirectory, 'tsconfig.json'),
  });
  const [bundle] = result.outputs;
  if (!result.success) {
    throw new Error(result.logs.map(log => log.message).join('\n'));
  }
  const modulePath = resolve(
    input.targetDirectory,
    ATLAS_CAPABILITY_EXECUTOR.moduleSpecifier.replace('@/', 'src/')
  );
  await mkdir(dirname(modulePath), { recursive: true });
  await writeFile(`${modulePath}.js`, await bundle.text());
  await writeFile(`${modulePath}.d.ts`, DECLARATION_SOURCE);
}

const EXECUTOR_SOURCE_PATH = `src/features/workspace/adapters/inbound/react/${ATLAS_CAPABILITY_EXECUTOR.exportName}.ts`;
const DECLARATION_SOURCE = `import type { ExpoRuntimeApplicationCapabilityExecutor } from '@ankhorage/expo-runtime/generated-app';

export declare const ${ATLAS_CAPABILITY_EXECUTOR.exportName}: ExpoRuntimeApplicationCapabilityExecutor;
`;
