/*** Reads a non-empty Cytoscape node identity from unknown graph metadata. */
export function readGraphNodeId(value: unknown): null | string {
  return typeof value === 'string' && value.length > 0 ? value : null;
}
