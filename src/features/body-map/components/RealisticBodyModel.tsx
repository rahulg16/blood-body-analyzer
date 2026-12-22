/**
 * src/features/body-map/components/RealisticBodyModel.tsx
 *
 * Renders the realistic GLB human body scene with layer visibility/opacity
 * toggles and status material application.
 *
 * Uses the resolved node map (from nodeMap.ts) to determine which GLB nodes
 * map to which BodyPartId/role. Layer state and opacity are applied per-layer.
 * Status never colour-only: text badge + colour material tint.
 *
 * The GLB scene group's meshes are traversed and their materials are replaced
 * with status-coloured variants. Raycast picking is handled by
 * BodyPartHitTargets; this component focuses on material/layer state.
 */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { BodyNodeMapEntry, ResolvedBodyNode, BodyLayerId } from '../model/bodyMapTypes';
import { getNodeMaterialStyle } from '../model/statusVisuals';
import { STATUS_VISUALS, getStatusVisual, getRoleBaseColor } from '../model/statusVisuals';
import type { SystemAnalysis, BodySystemStatus } from '../../../types/analysis';
import type { BodyPartId } from '../../../types/body';
import type { BodyVisualRole } from '../model/bodyMapTypes';
import type { BodyLayerState, BodyLayerOpacity } from '../model/bodyMapTypes';
import { getAllBodySystems } from '../../../domain/body/bodySystems';

/**
 * Apply a status-based material style to a single mesh.
 * The mesh userData should already contain partId, role, layer, etc.
 * (populated by nodeMap.ts resolveNode / tagUserData).
 */
function applyMeshMaterial(
  mesh: THREE.Mesh,
  resolved: ResolvedBodyNode,
  systemAnalysisMap: Map<BodyPartId, BodySystemStatus>,
  layers: BodyLayerState,
  opacity: BodyLayerOpacity,
  reducedMotion: boolean,
) {
  const partId: BodyPartId | null = resolved.partId;
  const role: BodyVisualRole = resolved.role;
  const layer: Exclude<BodyLayerId, 'labels'> = resolved.layer;

  // Skip if layer is toggled off
  if (!layers[layer]) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;

  const status = partId ? systemAnalysisMap.get(partId) : undefined;
  const token = getStatusVisual(status);
  const isVascular = layer === 'vascular';
  const statusTint = status && status !== 'no_data';
  const color = isVascular && !statusTint ? getRoleBaseColor(role) : token.hex;

  // Build material style, merging with existing mesh material props
  const layerOpacityVal = opacity[layer];
  const finalOpacity = layer === 'shell'
    ? layerOpacityVal
    : Math.min(1, layerOpacityVal * token.opacity);

  mesh.material = mesh.material ?? new THREE.MeshStandardMaterial();
  // @ts-expect-error - assigning compatible material shape
  Object.assign(mesh.material, {
    color,
    emissive: token.emissiveHex,
    emissiveIntensity: token.emissiveIntensity,
    opacity: finalOpacity,
    transparent: finalOpacity < 1,
    roughness: role === 'shell' ? 0.72 : 0.48,
    metalness: 0.02,
    depthWrite: layer !== 'shell',
  });
}

/** The realistic body model component. */
export function RealisticBodyModel({
  scene,
  nodes,
  systems,
  selectedPartId,
  hoveredPartId,
  onHoverPart,
  onSelectPart,
  layers,
  opacity,
  reducedMotion,
}: {
  scene: THREE.Group;
  nodes: ResolvedBodyNode[];
  systems: SystemAnalysis[];
  selectedPartId: BodyPartId | null;
  hoveredPartId: BodyPartId | null;
  onHoverPart: (id: BodyPartId | null) => void;
  onSelectPart: (id: BodyPartId) => void;
  layers: BodyLayerState;
  opacity: BodyLayerOpacity;
  reducedMotion: boolean;
}) {
  // Map partId -> status for quick lookup
  const systemAnalysisMap = new Map<BodyPartId, BodySystemStatus>();
  for (const sys of systems) {
    systemAnalysisMap.set(sys.bodyPartId, sys.status);
  }

  // Apply materials to all meshes in the scene on mount/update
  useEffect(() => {
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;

      // Find the resolved node for this mesh by name
      const resolved = nodes.find((n) => n.name === mesh.name);
      if (!resolved) return;

      applyMeshMaterial(
        mesh,
        resolved,
        systemAnalysisMap,
        layers,
        opacity,
        reducedMotion,
      );
    });
  }, [
    scene,
    nodes,
    systemAnalysisMap,
    layers,
    opacity,
    reducedMotion,
  ]);

  // Expose the scene for raycasting by BodyPartHitTargets
  // The scene group's meshes are already in the R3F scene graph,
  // so BodyPartHitTargets can raycast against scene.children.

  return null; // Rendering is via three.js scene traversal; no DOM inside Canvas.
}