import type { AppManifest, UiNode } from '@ankhorage/contracts';

/***
 * Present one manifest-owned node of a screen as its own Runtime screen, without the screen's data
 * loaders, so the served workspace renders the same definition as the materialized application.
 */
export function createManifestSubtreeScreen(
  manifest: AppManifest,
  screenId: string,
  nodeId: string
) {
  const screen = Object.entries(manifest.screens).find(([id]) => id === screenId)?.[1];
  const root = screen === undefined ? undefined : findNode(screen.root, nodeId);
  if (root === undefined) throw new Error(`Manifest screen '${screenId}' has no node '${nodeId}'.`);
  return { id: nodeId, name: nodeId, root };
}

/*** Find one node by its manifest identity. */
function findNode(node: UiNode, nodeId: string): UiNode | undefined {
  if (node.id === nodeId) return node;
  return node.children?.reduce<UiNode | undefined>(
    (found, child) => found ?? findNode(child, nodeId),
    undefined
  );
}
