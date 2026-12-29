import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

import { materializeAtlasApplicationAsync } from '@/features/application-materialization/composition/materializeAtlasApplicationAsync';
import { resolveAtlasPackageRoot } from '@/utils/resolveAtlasPackageRoot';

/*** Replace Atlas's generated application under its ignored `.ankh` directory with a fresh one. */
export async function runAtlasApplicationMaterializationAsync() {
  const applicationDirectory = resolveAtlasPackageRoot();
  const targetDirectory = resolve(applicationDirectory, '.ankh/application');
  await rm(targetDirectory, { force: true, recursive: true });
  await mkdir(targetDirectory, { recursive: true });
  const result = await materializeAtlasApplicationAsync({ applicationDirectory, targetDirectory });
  process.stdout.write(`Materialized Atlas revision ${result.revisionId} in ${targetDirectory}\n`);
}

if (import.meta.main) await runAtlasApplicationMaterializationAsync();
