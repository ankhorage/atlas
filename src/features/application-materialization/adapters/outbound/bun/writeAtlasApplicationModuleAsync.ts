import { build } from 'bun';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

/***
 * Bundle one application-owned module into the materialized application. React and published
 * Ankhorage packages stay imports so the generated application resolves its own released copies.
 */
export async function writeAtlasApplicationModuleAsync(input: {
  readonly applicationDirectory: string;
  readonly declarationSource: string;
  readonly moduleSpecifier: string;
  readonly sourcePath: string;
  readonly targetDirectory: string;
}) {
  const result = await build({
    entrypoints: [resolve(input.applicationDirectory, input.sourcePath)],
    external: ['@ankhorage/*', 'react', 'react/*'],
    format: 'esm',
    jsx: { development: false, runtime: 'automatic' },
    target: 'browser',
    tsconfig: resolve(input.applicationDirectory, 'tsconfig.json'),
  });
  const [bundle] = result.outputs;
  if (!result.success) {
    throw new Error(result.logs.map(log => log.message).join('\n'));
  }
  const modulePath = resolve(input.targetDirectory, input.moduleSpecifier.replace('@/', 'src/'));
  await mkdir(dirname(modulePath), { recursive: true });
  await writeFile(`${modulePath}.js`, await bundle.text());
  await writeFile(`${modulePath}.d.ts`, input.declarationSource);
}
