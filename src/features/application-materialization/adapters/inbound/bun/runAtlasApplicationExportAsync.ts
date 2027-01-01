import { resolve } from 'node:path';

import { exportAtlasApplicationAsync } from '@/features/application-materialization/composition/exportAtlasApplicationAsync';
import { resolveAtlasPackageRoot } from '@/utils/resolveAtlasPackageRoot';

/*** Export the web application that the Atlas Next.js host serves from its `public` directory. */
export async function runAtlasApplicationExportAsync(outputDirectory?: string) {
  const applicationDirectory = resolveAtlasPackageRoot();
  await exportAtlasApplicationAsync({
    applicationDirectory,
    outputDirectory: resolve(applicationDirectory, outputDirectory ?? 'public'),
  });
}

if (import.meta.main) await runAtlasApplicationExportAsync(process.argv[2]);
