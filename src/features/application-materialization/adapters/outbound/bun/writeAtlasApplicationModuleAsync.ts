import { build, type BunPlugin } from 'bun';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';

/***
 * Bundle one application-owned module into the materialized application. React and published
 * Ankhorage packages stay imports so the generated application resolves its own released copies.
 * Imported stylesheets travel next to the module for the application's own CSS pipeline.
 */
export async function writeAtlasApplicationModuleAsync(input: {
  readonly applicationDirectory: string;
  readonly declarationSource: string;
  readonly moduleSpecifier: string;
  readonly sourcePath: string;
  readonly targetDirectory: string;
}) {
  const stylesheets = new Set<string>();
  const result = await build({
    entrypoints: [resolve(input.applicationDirectory, input.sourcePath)],
    external: ['@ankhorage/*', 'react', 'react/*'],
    format: 'esm',
    jsx: { development: false, runtime: 'automatic' },
    plugins: [createApplicationImportPlugin(stylesheets)],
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
  for (const stylesheet of stylesheets)
    await copyFile(stylesheet, resolve(dirname(modulePath), basename(stylesheet)));
}

/***
 * Keep stylesheets external and move ZORA web-artifact imports to the entrypoints the generated shell
 * uses, so application components read the shell's theme. GraphView is published only as a web artifact.
 */
function createApplicationImportPlugin(stylesheets: Set<string>): BunPlugin {
  return {
    name: 'atlas-application-imports',
    setup(builder) {
      builder.onResolve({ filter: /\.css$/u }, args => {
        stylesheets.add(resolve(dirname(args.importer), args.path));
        return { external: true, path: `./${basename(args.path)}` };
      });
      builder.onResolve({ filter: /^@ankhorage\/zora\/web\//u }, args => ({
        external: true,
        path: resolveZoraEntrypoint(args.path),
      }));
    },
  };
}

/*** Map one ZORA web-artifact specifier to the entrypoint of the same component. */
function resolveZoraEntrypoint(specifier: string): string {
  if (specifier === '@ankhorage/zora/web/graph-view') return specifier;
  return specifier === '@ankhorage/zora/web/pressable'
    ? '@ankhorage/zora/pressable'
    : '@ankhorage/zora';
}
