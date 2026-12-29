import { access } from 'node:fs/promises';
import { resolve } from 'node:path';

/*** Refuses to run unless the fixture was built by the paired Next production-build command. */
export async function assertFixtureBuildAsync(fixtureBuildDirectory: string): Promise<void> {
  await Promise.all([
    access(resolve(fixtureBuildDirectory, 'BUILD_ID')),
    access(resolve(fixtureBuildDirectory, 'static')),
  ]);
}
