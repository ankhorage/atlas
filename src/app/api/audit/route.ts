import { serializeAuditExportAsync } from '@/features/audit/composition/serializeAuditExportAsync';

/*** Serve the audit download that the served UI obtains through its server actions. */
export async function GET(request: Request): Promise<Response> {
  const query = new URL(request.url).searchParams;
  const format = query.get('format');
  if (format !== 'json' && format !== 'xml')
    return Response.json({ error: 'Invalid audit export format.' }, { status: 400 });
  try {
    return Response.json(
      await serializeAuditExportAsync(format, query.get('source') ?? undefined),
      {
        headers: { 'cache-control': 'private, no-store' },
      }
    );
  } catch {
    return Response.json({ error: 'Unable to export the audit.' }, { status: 500 });
  }
}
