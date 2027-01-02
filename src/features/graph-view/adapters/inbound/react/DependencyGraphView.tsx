'use client';

import type { ElementsDefinition, LayoutOptions } from 'cytoscape';
import { type ReactNode, useEffect, useMemo } from 'react';

import type { SelectionIntent } from '@ankhorage/utility/selection';
import {
  GraphView,
  type GraphViewElementEvent,
  type GraphViewLayoutName,
} from '@ankhorage/zora/web/graph-view';
import { useZoraTheme, type ZoraRuntimeTheme } from '@ankhorage/zora/web/runtime';

import { LAYOUTS } from '@/features/graph-view/adapters/inbound/cytoscape/constants';
import { createPackageGraphElements } from '@/features/graph-view/adapters/inbound/cytoscape/createPackageGraphElements';
import { createGraphViewModel } from '@/features/graph-view/adapters/inbound/react/createGraphViewModel';
import { createGraphViewStyles } from '@/features/graph-view/adapters/inbound/react/createGraphViewStyles';
import { GraphZoomControls } from '@/features/graph-view/adapters/inbound/react/GraphZoomControls';
import { useGraphFocus } from '@/features/graph-view/adapters/inbound/react/useGraphFocus';
import { useGraphInteractions } from '@/features/graph-view/adapters/inbound/react/useGraphInteractions';
import { useGraphProjection } from '@/features/graph-view/adapters/inbound/react/useGraphProjection';
import { useGraphViewport } from '@/features/graph-view/adapters/inbound/react/useGraphViewport';
import { useSettings } from '@/features/settings/adapters/inbound/react/useSettings';
import type { CycleHighlight, CycleInspection } from '@/types/auditVisualization';
import type { PackageDependencyGraph } from '@/types/dependencyAnalysis';

import styles from './DependencyGraphView.module.css';

const GRAPH_CANVAS_STYLE = {
  display: 'flex',
  flex: 1,
  flexDirection: 'column',
  gap: 8,
  minHeight: 0,
  minWidth: 0,
  overflow: 'hidden',
} as const;

const GRAPH_VIEWPORT_STYLE = {
  flex: 1,
  minHeight: 0,
  overflow: 'hidden',
  position: 'relative',
} as const;

/*** Render Atlas graph policy through the materialized ZORA GraphView runtime. */
export function DependencyGraphView(props: DependencyGraphViewProps) {
  const settings = useSettings();
  const { theme } = useZoraTheme();
  const viewport = useGraphViewport({
    cycleHighlights: props.cycleHighlights,
    layout: settings.cytoscapeLayout,
    onSpacingFactorChange: settings.setCytoscapeLayoutSpacing,
    spacingFactor: settings.cytoscapeLayoutSpacing,
  });
  const packageGraph = usePackageGraphElements(props.packageGraph);
  const visibleElements = useDependencyGraphProjection(props, packageGraph, settings);
  useCycleEvidenceVisibility(
    props.cycleInspection,
    visibleElements,
    props.onCycleEvidenceVisibilityChange
  );

  useGraphFocus({
    cycleHighlights: props.cycleHighlights,
    currentPackage: props.currentPackage,
    setCurrentPackage: props.setCurrentPackage,
    setSubPackageDepth: settings.setSubPackageDepth,
    subPackageDepth: settings.subPackageDepth,
    visibleElements,
  });

  const presentation = useGraphViewPresentation({
    cycleHighlights: props.cycleHighlights,
    layout: settings.cytoscapeLayout,
    packageGraph,
    repositoryColors: settings.repositoryColors,
    theme,
    visibleElements,
  });
  if (presentation.model === null) return null;

  return (
    <DependencyGraphCanvas
      {...props}
      layout={presentation.layout}
      layoutOptions={presentation.layoutOptions}
      model={presentation.model}
      spacingFactor={settings.cytoscapeLayoutSpacing}
      styles={presentation.styles}
      theme={theme}
      viewport={viewport}
    />
  );
}

/*** Applies workspace settings to the one existing graph projection pipeline. */
function useDependencyGraphProjection(
  props: DependencyGraphViewProps,
  packageGraph: ElementsDefinition,
  settings: ReturnType<typeof useSettings>
) {
  return useGraphProjection({
    currentPackage: props.currentPackage,
    dependencyPackagePrefix: settings.dependencyPackagePrefix,
    elements: packageGraph,
    enabledDependencyKinds: settings.enabledDependencyKinds,
    preservePackageScope: props.cycleHighlights.length > 0,
    revealedCycle: props.revealedCycle?.cycle,
    setCurrentPackage: props.setCurrentPackage,
    setMaxSubPackageDepth: settings.setMaxSubPackageDepth,
    setSubPackageDepth: settings.setSubPackageDepth,
    showCompoundNodes: settings.showCompoundNodes,
    showVendorPackages: settings.showVendorPackages,
    subPackageDepth: settings.subPackageDepth,
  });
}

/*** Report whether the inspected canonical cycle is fully present in the current projection. */
function useCycleEvidenceVisibility(
  inspection: CycleInspection | null | undefined,
  elements: ElementsDefinition | null,
  onChange: ((hidden: boolean) => void) | undefined
) {
  useEffect(() => {
    if (onChange === undefined) return;
    if (inspection === null || inspection === undefined || elements === null) {
      onChange(false);
      return;
    }
    const visibleEdges = new Set(
      elements.edges.map(edge => `${String(edge.data.source)}->${String(edge.data.target)}`)
    );
    onChange(inspection.cycle.edges.some(edge => !visibleEdges.has(`${edge.from}->${edge.to}`)));
  }, [elements, inspection, onChange]);
}

/*** Convert the dependency package graph once per source graph identity. */
function usePackageGraphElements(packageGraph: PackageDependencyGraph) {
  return useMemo(() => createPackageGraphElements(packageGraph), [packageGraph]);
}

/***
 * Memoize GraphView model, style, and layout inputs from the active Atlas projection.
 * @performance
 * Stable inputs avoid repeated projection work and let the owner distinguish presentation from
 * topology/layout changes. Do not recreate these objects on unrelated renders or add compensating
 * layout effects here. ZORA owns runtime reconciliation; memoization alone is not a correctness gate.
 */
function useGraphViewPresentation(input: GraphViewPresentationInput) {
  const topologyKey = useMemo(
    () => createGraphTopologyKey(input.visibleElements),
    [input.visibleElements]
  );
  const model = useMemo(
    () =>
      input.visibleElements === null
        ? null
        : createGraphViewModel(
            input.packageGraph,
            input.visibleElements,
            input.cycleHighlights,
            input.repositoryColors
          ),
    [input.cycleHighlights, input.packageGraph, input.repositoryColors, input.visibleElements]
  );
  const styles = useMemo(
    () =>
      input.visibleElements === null
        ? []
        : createGraphViewStyles(input.visibleElements, input.theme, input.layout),
    [input.layout, input.theme, input.visibleElements]
  );
  const layoutOptions = useMemo<Readonly<Record<string, unknown>>>(
    () => createTopologyAwareLayoutOptions(input.layout, topologyKey),
    [input.layout, topologyKey]
  );

  return {
    layout: readGraphViewLayout(input.layout),
    layoutOptions,
    model,
    styles,
  };
}

/*** Change ZORA's layout input only when rendered topology, rather than graph styling, changes. */
function createGraphTopologyKey(elements: ElementsDefinition | null): string {
  if (elements === null) return '';
  return [
    ...elements.nodes.map(node => `node:${String(node.data.id)}`),
    ...elements.edges.map(edge => `edge:${String(edge.data.id)}`),
  ]
    .sort()
    .join('|');
}

/*** Refresh the layout input reference for topology changes without leaking an Atlas-only option. */
function createTopologyAwareLayoutOptions(layout: LayoutOptions['name'], topologyKey: string) {
  void topologyKey;
  const entry = Object.entries(LAYOUTS).find(([name]) => name === layout);
  return { ...entry?.[1] };
}

/*** Own GraphView controller callbacks and render the viewport plus zoom controls. */
function DependencyGraphCanvas(props: DependencyGraphCanvasProps) {
  const { viewport } = props;
  const interactions = useGraphCanvasInteractions(props);
  const visibleNodeIds = useMemo(() => props.model.nodes.map(node => node.id), [props.model.nodes]);

  return (
    <div className={styles.canvas} style={GRAPH_CANVAS_STYLE}>
      <div className={styles.viewport} style={GRAPH_VIEWPORT_STYLE}>
        <GraphView
          sizeNodesToLabels
          edges={interactions.edges}
          layout={props.layout}
          layoutOptions={props.layoutOptions}
          maxFitLabelSize={24}
          maxZoom={2}
          minReadableLabelSize={24}
          minZoom={0.5}
          nodes={interactions.nodes}
          selectedNodeIds={interactions.selectedNodeIds}
          spacingFactor={props.spacingFactor}
          style={{ background: props.theme.semantics.surface.default }}
          styleRules={props.styles}
          topologyUpdatePolicy="preserve-positions"
          zoomMode="fit-relative"
          onLayoutComplete={controller => viewport.handleLayoutComplete(controller, visibleNodeIds)}
          onNodeEvent={interactions.handleNodeEvent}
          onReady={viewport.handleReady}
          onSpacingFactorChange={viewport.handleSpacingFactorChange}
          onViewportChange={viewport.handleViewportChange}
        />
        {props.overlay}
      </div>
      <div
        className={styles.zoomControls}
        style={{
          backgroundColor: props.theme.semantics.surface.raised,
          borderColor: props.theme.semantics.border.subtle,
          color: props.theme.semantics.content.default,
        }}
      >
        <GraphZoomControls
          controller={viewport.controller}
          maxZoom={viewport.max}
          minZoom={viewport.min}
          zoom={viewport.zoom}
          onFit={viewport.fitGraph}
        />
      </div>
    </div>
  );
}

/*** Compose local hover presentation with workspace-owned controlled graph selection. */
function useGraphCanvasInteractions(props: DependencyGraphCanvasProps) {
  const interactions = useGraphInteractions(
    props.model.nodes,
    props.model.edges,
    props.selectedNodeIds,
    props.model.parentById
  );
  return {
    ...interactions,
    handleNodeEvent: createGraphNodeEventHandler({
      handleInteraction: interactions.handleNodeEvent,
      onNodeSelect: props.onNodeSelect,
      parentNodeIds: props.model.parentNodeIds,
      setCurrentPackage: props.setCurrentPackage,
    }),
  };
}

/*** Bridge semantic GraphView press intent without coupling selection to renderer select events. */
function createGraphNodeEventHandler(input: GraphNodeEventHandlerInput) {
  return (event: GraphViewElementEvent) => {
    input.handleInteraction(event);
    if (event.type === 'press' && event.selectionIntent !== undefined) {
      input.onNodeSelect(event.id, event.selectionIntent);
      return;
    }
    if (event.type !== 'double-press' || !input.parentNodeIds.has(event.id)) return;
    input.setCurrentPackage(event.id);
  };
}

/*** Narrow persisted Cytoscape layout names to the layouts supported by ZORA GraphView. */
function readGraphViewLayout(layout: LayoutOptions['name']): GraphViewLayoutName {
  if (layout === 'breadthfirst') return 'breadthfirst';
  if (layout === 'circle') return 'circle';
  if (layout === 'elk') return 'elk';
  if (layout === 'grid') return 'grid';
  return 'concentric';
}

interface GraphNodeEventHandlerInput {
  readonly parentNodeIds: ReadonlySet<string>;
  readonly handleInteraction: (event: GraphViewElementEvent) => void;
  readonly onNodeSelect: (id: string, intent: SelectionIntent) => void;
  readonly setCurrentPackage: (path: string) => void;
}

interface DependencyGraphViewProps {
  readonly currentPackage: string;
  readonly cycleHighlights: readonly CycleHighlight[];
  readonly packageGraph: PackageDependencyGraph;
  readonly selectedNodeIds: readonly string[];
  readonly cycleInspection?: CycleInspection | null;
  readonly overlay?: ReactNode;
  readonly revealedCycle?: CycleHighlight | null;
  readonly onNodeSelect: (id: string, intent: SelectionIntent) => void;
  readonly setCurrentPackage: (path: string) => void;
  readonly onCycleEvidenceVisibilityChange?: (hidden: boolean) => void;
}

interface GraphViewPresentationInput {
  readonly cycleHighlights: readonly CycleHighlight[];
  readonly layout: LayoutOptions['name'];
  readonly packageGraph: ElementsDefinition;
  readonly repositoryColors: Readonly<Record<string, string>>;
  readonly theme: ZoraRuntimeTheme;
  readonly visibleElements: ElementsDefinition | null;
}

interface DependencyGraphCanvasProps extends DependencyGraphViewProps {
  readonly layout: GraphViewLayoutName;
  readonly layoutOptions: Readonly<Record<string, unknown>>;
  readonly model: NonNullable<ReturnType<typeof createGraphViewModel>>;
  readonly spacingFactor: number;
  readonly styles: ReturnType<typeof createGraphViewStyles>;
  readonly theme: ZoraRuntimeTheme;
  readonly viewport: ReturnType<typeof useGraphViewport>;
}
