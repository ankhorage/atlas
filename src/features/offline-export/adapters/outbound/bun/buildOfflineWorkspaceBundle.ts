import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'bun';

/*** Bundles the actual Atlas React and ZORA workspace for one inline browser artifact. */
export async function buildOfflineWorkspaceBundleAsync() {
  const moduleDirectory = dirname(fileURLToPath(import.meta.url));
  const outputPath = resolve(moduleDirectory, '../../../../../../offline/atlas-workspace.js');
  await mkdir(dirname(outputPath), { recursive: true });
  const result = await build({
    conditions: ['browser'],
    define: { 'process.env': '{}' },
    entrypoints: [resolve(moduleDirectory, '../../inbound/browser/bootstrapOfflineWorkspace.tsx')],
    format: 'iife',
    minify: true,
    naming: 'atlas-workspace.[ext]',
    outdir: dirname(outputPath),
    sourcemap: 'none',
    target: 'browser',
  });
  if (!result.success) {
    throw new Error(result.logs.map(log => log.message).join('\n'));
  }
  const css = result.outputs.find(output => output.path.endsWith('.css'));
  const javascript = result.outputs.find(output => output.path.endsWith('.js'));
  if (css === undefined || javascript === undefined) {
    throw new Error('Atlas offline bundle did not produce JavaScript and CSS artifacts.');
  }
  await embedOfflineFontsAsync(
    javascript.path,
    resolve(moduleDirectory, '../../../../../../node_modules')
  );
}

/*** Replaces the browser bundle's emitted vector-icon font URLs with portable data URLs. */
async function embedOfflineFontsAsync(javascriptPath: string, nodeModulesDirectory: string) {
  const javascript = await readFile(javascriptPath, 'utf8');
  const fontFileNames = [...javascript.matchAll(/\.\/([A-Za-z0-9_-]+\.ttf)/gu)].map(
    match => match[1]
  );
  const uniqueFontFileNames = [...new Set(fontFileNames)];
  const fontSources = await Array.fromAsync(
    new Bun.Glob('@react-native-vector-icons/*/fonts/*.ttf').scan({ cwd: nodeModulesDirectory })
  );
  const embeddedFonts = await Promise.all(
    uniqueFontFileNames.map(async fontFileName => {
      const fontSource = resolveFontSource(fontFileName, fontSources);
      const bytes = await readFile(resolve(nodeModulesDirectory, fontSource));
      return {
        fontFileName,
        dataUrl: `data:font/ttf;base64,${bytes.toString('base64')}`,
      };
    })
  );
  const selfContainedJavascript = embeddedFonts.reduce(
    (currentJavascript, { dataUrl, fontFileName }) =>
      currentJavascript.replaceAll(`./${fontFileName}`, dataUrl),
    javascript
  );
  await writeFile(javascriptPath, selfContainedJavascript);
}

/*** Resolves one generated vector-icon filename back to its installed package font source. */
function resolveFontSource(fontFileName: string, fontSources: readonly string[]): string {
  const sourceName = fontFileName.replace(/-[a-z0-9]+\.ttf$/iu, '.ttf');
  const source = fontSources.find(fontSource => fontSource.endsWith(`/fonts/${sourceName}`));
  if (source === undefined)
    throw new Error(`Atlas offline bundle cannot embed required font ${fontFileName}.`);
  return source;
}

if (import.meta.main) await buildOfflineWorkspaceBundleAsync();
