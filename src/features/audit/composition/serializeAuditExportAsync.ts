import { js2xml } from 'xml-js';

import { createProjectSourceAuditAsync } from '@/features/project-source/composition/createProjectSourceAuditAsync';

/*** Serialize the audit of the configured project or one GitHub repository for download. */
export async function serializeAuditExportAsync(
  format: 'json' | 'xml',
  source?: string
): Promise<{ data: string; filename: string }> {
  const audit = await createProjectSourceAuditAsync(source);
  return format === 'json'
    ? { data: JSON.stringify(audit, null, 2), filename: 'audit.json' }
    : {
        data: js2xml({ audit }, { compact: true, spaces: 2 }),
        filename: `socomo-${audit.meta.timeEnd}-${audit.meta.projectName}-audit.xml`,
      };
}
