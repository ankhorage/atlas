import path from 'node:path';

import type { ProjectFileMetadata, ProjectImportMetadata } from '@/types/projectFiles';

import { readSourceProjectFileMetadata } from './readSourceProjectFileMetadata';

/*** Read Kotlin file metadata retained by Atlas Tree and audit exports. */
export function readKotlinProjectFileMetadata(
  fullPath: string,
  projectRoot: string,
  imports: readonly ProjectImportMetadata[]
): ProjectFileMetadata {
  return readSourceProjectFileMetadata(fullPath, projectRoot, imports, ({ content, fileName }) => ({
    className: extractClassName(content, fileName),
    package: extractPackage(content),
  }));
}

/*** Extract the Kotlin package declaration retained for Tree mapping. */
function extractPackage(content: string): string {
  const packageMatch = /^\s*package\s+([\w.]+)/m.exec(content);
  return packageMatch?.[1] ?? '';
}

/*** Extract class/object/interface name with filename fallback. */
function extractClassName(content: string, fileName: string): string {
  const classMatch =
    /(?:^|\n)\s*(?:data\s+|sealed\s+|abstract\s+|open\s+)?(?:class|object|interface)\s+([A-Za-z0-9_]+)/m.exec(
      content
    );

  if (classMatch) return classMatch[1];
  return path.basename(fileName, path.extname(fileName));
}
