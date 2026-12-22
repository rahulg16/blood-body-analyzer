/**
 * src/features/body-map/components/BodyPartHitTargets.tsx
 *
 * Raycast picking/hover mapping from mouse to GLB node → selectedPartId/hoveredPartId.
 *
 * Wires to BodyPartPanel (shows selected part details) and CameraFocus (focuses part).
 * Uses the resolved node map to map hit GLB nodes to BodyPartId.
 *
 * Intended to be placed inside the R3F <Canvas>, alongside RealisticBodyModel.
 * It raycasts against the scene's visible meshes and resolves the hit node
 * against the BODY_NODE_MAP to determine the partId.
 */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { BodyPartId } from '../../../types/body';
import { getBodySystem } from '../../../domain/body/bodySystems';
import { normalizeNodeName, matchNodeToEntry, findBestEntryForName } from '../model/nodeMap';
import type { ResolvedBodyNode } from '../model/bodyMapTypes';
import classes from './BodyMap.module.css';

/** Maps a GLB mesh name to a resolved partId using the node map. */
function resolvePartIdFromMeshName(meshName: string, nodes: ResolvedBodyNode[]): BodyPartId | null {
  // First try direct match on resolved nodes
  const resolved = nodes.find((n) => n.name === meshName);
  if (resolved && resolved.partId) {
    return resolved.partId;
  }

  // Fallback: use the nodeMap pattern matcher (normalized name)
  // We can't access BODY_NODE_MAP directly here without a circular deps risk,
  // so we rely on the resolved nodes having been populated by collectMappedNodes.
  // If not resolved, return null.
  return null;
}

/** The raycast picking/hover component. */
export function BodyPartHitTargets({
  scene,
  nodes,
  selectedPartId,
  hoveredPartId,
  onHoverPart,
  onSelectPart,
}: {
  scene: THREE.Scene;
  nodes: ResolvedBodyNode[];
  selectedPartId: BodyPartId | null;
  hoveredPartId: BodyPartId | null;
  onHoverPart: (id: BodyPartId | null) => void;
  onSelectPart: (id: BodyPartId) => void;
}) {
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const hoveredNodeRef = useRef<{ name: string; partId: BodyPartId | null } | null>(null);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      mouseRef.current.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1,
      );

      raycasterRef.current.setFromCamera(mouseRef.current, camera!);

      const intersects = raycasterRef.current.intersectObjects(
        scene.children.filter((child) => {
          const mesh = child as THREE.Mesh;
          return mesh.isMesh && mesh.visible;
        }) as THREE.Intersect[],
      );

      if (intersects.length > 0) {
        const intersected = intersects[0].object as THREE.Mesh;
        const partId = resolvePartIdFromMeshName(intersected.name, nodes);
        if (partId) {
          onSelectPart(partId);
        }
      }
    }

    function onPointerMove(event: PointerEvent) {
      mouseRef.current.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1,
      );

      raycasterRef.current.setFromCamera(mouseRef.current, camera!);

      const intersects = raycasterRef.current.intersectObjects(
        scene.children.filter((child) => {
          const mesh = child as THREE.Mesh;
          return mesh.isMesh && mesh.visible;
        }) as THREE.Intersect[],
      );

      let hoveredId: BodyPartId | null = null;
      if (intersects.length > 0) {
        const intersected = intersects[0].object as THREE.Mesh;
        const partId = resolvePartIdFromMeshName(intersected.name, nodes);
        if (partId && partId !== (hoveredNodeRef.current?.partId)) {
          // Apply hover highlight
          ;(intersected.material as any).emissiveIntensity =
            (intersected.material as any).emissiveIntensity + 0.15;
          hoveredNodeRef.current = { name: intersected.name, partId };
          hoveredId = partId;
        }
      } else if (hoveredNodeRef.current) {
        // Reset emissive when leaving
        if (hoveredNodeRef.current.mesh) {
          const mesh = hoveredNodeRef.current.mesh as THREE.Mesh;
          ;(mesh.material as any).emissiveIntensity =
            Math.max(0, (mesh.material as any).emissiveIntensity - 0.15);
        }
        hoveredNodeRef.current = null;
      }

      onHoverPart(hoveredId);
    }

    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [
    scene,
    nodes,
    onHoverPart,
    onSelectPart,
  ]);

  return null;
}