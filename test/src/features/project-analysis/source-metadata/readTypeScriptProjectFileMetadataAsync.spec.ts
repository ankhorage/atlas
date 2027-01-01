import { describe, expect, it, resolve } from '@artiphishle/testosterone';

import { readTypeScriptProjectFileMetadata } from '@/features/project-analysis/adapters/outbound/source-metadata/readTypeScriptProjectFileMetadata';
import { parseProjectPath } from '@/utils/parseProjectPath';

describe('[TypeScript: readTypeScriptProjectFileMetadata]', () => {
  it('parses file metadata while preserving canonical dependency imports', async () => {
    process.env.ATLAS_PROJECT_PATH = resolve(process.cwd());
    const projectPath = parseProjectPath();
    const file = resolve(projectPath, 'src/app/api/dependency-graph/route.ts');
    const imports = [{ name: 'src.screens.home', pkg: 'src.screens.home', isIntrinsic: true }];
    const parsedFile = await readTypeScriptProjectFileMetadata(file, projectPath, imports);

    expect(parsedFile.className).toBe('route');
    expect(parsedFile.imports).toEqual(imports);
    expect(parsedFile.package).toBe('src.app.api.dependency-graph');
    expect(parsedFile.path).toBe('src/app/api/dependency-graph/route.ts');
  });
});
