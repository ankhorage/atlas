'use server';
import { serializeAuditExportAsync } from '@/features/audit/composition/serializeAuditExportAsync';
import { createProjectSourceAuditAsync } from '@/features/project-source/composition/createProjectSourceAuditAsync';
import type { Audit } from '@/types/audit';

/*** Builds the audit payload for the configured project. */
export async function getAuditAction(source?: string): Promise<Audit> {
  return await createProjectSourceAuditAsync(source);
}

/*** Serializes the current project audit as JSON. */
export async function downloadAuditJsonAction(
  source?: string
): Promise<{ data: string; filename: string }> {
  return serializeAuditExportAsync('json', source);
}

/*** Serializes the current project audit as XML. */
export async function downloadAuditXmlAction(
  source?: string
): Promise<{ data: string; filename: string }> {
  return serializeAuditExportAsync('xml', source);
}
