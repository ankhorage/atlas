import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { ATLAS_APPLICATION_DEPENDENCY_NAMES } from '@/features/application-materialization/constants/applicationDependencies';

/*** Declare the application-owned dependencies with the ranges Atlas itself is built against. */
export async function readAtlasApplicationDependenciesAsync(applicationDirectory: string) {
  const source = await readFile(resolve(applicationDirectory, 'package.json'), 'utf8');
  const { dependencies } = JSON.parse(source) as {
    readonly dependencies: Readonly<Partial<Record<string, string>>>;
  };
  return Object.fromEntries(
    ATLAS_APPLICATION_DEPENDENCY_NAMES.map(name => {
      const range = Object.entries(dependencies).find(([candidate]) => candidate === name)?.[1];
      if (range === undefined) throw new Error(`Atlas does not depend on '${name}'.`);
      return [name, range];
    })
  );
}
