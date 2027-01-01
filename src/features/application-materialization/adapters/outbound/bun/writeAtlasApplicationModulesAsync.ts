import { build, type BunPlugin } from 'bun';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';

/***
 * Bundle the application-owned modules into the materialized application in one build, so code and
 * module state they share, such as the sessions held per StateAdapter, exist exactly once. React and
 * published Ankhorage packages stay imports so the generated application resolves its own released
 * copies. Imported stylesheets travel next to the modules for the application's own CSS pipeline.
 */
export async function writeAtlasApplicationModulesAsync(input: {
  readonly applicationDirectory: string;
  readonly modules: readonly AtlasApplicationModule[];
  readonly targetDirectory: string;
}) {
  const stylesheets = new Set<string>();
  const [directory, ...others] = new Set(
    input.modules.map(entry => dirname(entry.moduleSpecifier.replace('@/', 'src/')))
  );
  if (others.length > 0) throw new Error('Application modules must share one target directory.');
  const moduleDirectory = resolve(input.targetDirectory, directory);
  const result = await build({
    define: readPublicSettingsDefines(),
    entrypoints: input.modules.map(entry => resolve(input.applicationDirectory, entry.sourcePath)),
    external: ['@ankhorage/*', 'react', 'react/*'],
    format: 'esm',
    jsx: { development: false, runtime: 'automatic' },
    naming: { chunk: 'shared-[hash].[ext]', entry: '[name].[ext]' },
    plugins: [createApplicationImportPlugin(stylesheets)],
    splitting: true,
    target: 'browser',
    tsconfig: resolve(input.applicationDirectory, 'tsconfig.json'),
  });
  if (!result.success) {
    throw new Error(result.logs.map(log => log.message).join('\n'));
  }
  await mkdir(moduleDirectory, { recursive: true });
  for (const output of result.outputs)
    await writeFile(resolve(moduleDirectory, basename(output.path)), await output.text());
  for (const entry of input.modules)
    await writeFile(
      resolve(moduleDirectory, `${basename(entry.moduleSpecifier)}.d.ts`),
      entry.declarationSource
    );
  for (const stylesheet of stylesheets)
    await copyFile(stylesheet, resolve(moduleDirectory, basename(stylesheet)));
}

/*** Fix the public viewer defaults at build time, because the exported application has no server. */
function readPublicSettingsDefines(): Record<string, string> {
  const environment = new Map(Object.entries(process.env));
  return Object.fromEntries(
    PUBLIC_SETTINGS_VARIABLES.map(name => {
      const value = environment.get(name);
      return [`process.env.${name}`, value === undefined ? 'undefined' : JSON.stringify(value)];
    })
  );
}

const PUBLIC_SETTINGS_VARIABLES = [
  'NEXT_PUBLIC_SETTINGS_SHOW_CYCLES',
  'NEXT_PUBLIC_SETTINGS_LAYOUT',
  'NEXT_PUBLIC_SETTINGS_LAYOUT_SPACING',
  'NEXT_PUBLIC_SETTINGS_SHOW_COMPOUNDNODES',
  'NEXT_PUBLIC_SETTINGS_SHOW_VENDORPACKAGES',
  'NEXT_PUBLIC_SETTINGS_SUBPACKAGE_DEPTH',
] as const;

/***
 * Keep stylesheets external and move ZORA web-artifact imports to the entrypoints the generated shell
 * uses, so application components read the shell's theme. GraphView is published only as a web artifact.
 * The TreeView web artifact reads no theme runtime and keeps the compact rows and node icons.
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
  if (WEB_ARTIFACT_SPECIFIERS.has(specifier)) return specifier;
  return specifier === '@ankhorage/zora/web/pressable'
    ? '@ankhorage/zora/pressable'
    : '@ankhorage/zora';
}

const WEB_ARTIFACT_SPECIFIERS: ReadonlySet<string> = new Set([
  '@ankhorage/zora/web/graph-view',
  '@ankhorage/zora/web/tree-view',
]);

interface AtlasApplicationModule {
  readonly declarationSource: string;
  readonly moduleSpecifier: string;
  readonly sourcePath: string;
}
