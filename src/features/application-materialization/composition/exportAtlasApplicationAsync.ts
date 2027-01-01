import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { materializeAtlasApplicationAsync } from '@/features/application-materialization/composition/materializeAtlasApplicationAsync';

/***
 * Materialize the Atlas application, export it for the web and replace the target directory with that
 * export. The application is generated and installed in a temporary directory, so neither its sources
 * nor its dependencies become part of the Atlas package.
 */
export async function exportAtlasApplicationAsync(input: {
  readonly applicationDirectory: string;
  readonly outputDirectory: string;
}) {
  const workDirectory = await mkdtemp(join(tmpdir(), 'atlas-application-'));
  try {
    await materializeAtlasApplicationAsync({
      applicationDirectory: input.applicationDirectory,
      targetDirectory: workDirectory,
    });
    await runAsync(['bun', 'install'], workDirectory);
    await runAsync(['bun', 'x', 'expo', 'export', '--platform', 'web'], workDirectory);
    await rm(input.outputDirectory, { force: true, recursive: true });
    await cp(resolve(workDirectory, 'dist'), input.outputDirectory, { recursive: true });
  } finally {
    await rm(workDirectory, { force: true, recursive: true });
  }
}

/*** Run one build step of the generated application and fail with it. */
async function runAsync(command: string[], cwd: string): Promise<void> {
  const exitCode = await Bun.spawn(command, {
    cwd,
    env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1' },
    stderr: 'inherit',
    stdout: 'inherit',
  }).exited;
  if (exitCode !== 0) throw new Error(`${command.join(' ')} exited with ${exitCode}.`);
}
