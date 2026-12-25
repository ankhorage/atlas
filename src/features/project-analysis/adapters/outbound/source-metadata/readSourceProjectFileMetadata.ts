import path from 'node:path';

import { readTextFileWithinRoot } from '@ankhorage/utility/node/fs';
import { toPortablePath } from '@ankhorage/utility/node/path';

import type { ProjectFileMetadata, ProjectImportMetadata } from '@/types/projectFiles';

/*** Read one source file within the project and describe it with language-specific extraction. */
export function readSourceProjectFileMetadata(
  fullPath: string,
  projectRoot: string,
  imports: readonly ProjectImportMetadata[],
  describe: (source: {
    readonly content: string;
    readonly fileName: string;
    readonly resolvedPath: string;
  }) => Pick<ProjectFileMetadata, 'className' | 'package'>
): ProjectFileMetadata {
  const { content, path: resolvedPath } = readTextFileWithinRoot({
    rootPath: projectRoot,
    filePath: fullPath,
  });

  return {
    ...describe({ content, fileName: path.basename(resolvedPath), resolvedPath }),
    imports: [...imports],
    path: toPortablePath(path.relative(projectRoot, resolvedPath)),
  };
}
