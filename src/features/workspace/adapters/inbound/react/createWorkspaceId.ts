import type { WorkspaceDefinition } from '@/types/workspace';

/*** Derive a stable readable browser-local id while avoiding collisions with existing definitions. */
export function createWorkspaceId(
  name: string,
  definitions: readonly WorkspaceDefinition[]
): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .slice(0, 56) || 'workspace';
  return new Set(definitions.map(definition => definition.id)).has(base)
    ? `${base}-${crypto.randomUUID().slice(0, 7)}`
    : base;
}
