import { readGitHubAuthViewAsync } from '@/features/github-auth/adapters/inbound/next/readGitHubAuthViewAsync';

/*** Serve the same client-safe account view that the server-rendered workspace receives. */
export async function GET() {
  return Response.json(await readGitHubAuthViewAsync(), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
