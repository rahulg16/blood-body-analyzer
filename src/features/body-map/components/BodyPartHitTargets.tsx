/**
 * src/features/body-map/components/BodyPartHitTargets.tsx
 *
 * Raycast picking/hover mapping from mouse to GLB node → selectedPartId/hoveredPartId.
 *
 * Wires to BodyPartPanel (shows selected part details) and CameraFocus (focuses part).
 * Uses the resolved node map to map hit GLB nodes to BodyPartId.
 *
 * Intended to be placed inside the R3F <Canvas>, alongside RealisticBodyModel.
 * Collects all meshes from the scene via traverse for reliable raycasting against
 * the full GLB hierarchy (meshes may be nested several levels deep inside the
 * GLB group, not just direct children of the Canvas scene).
 */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { BodyPartId } from '../../../types/body';
import { normalizeNodeName } from '../model/nodeMap';
import type { ResolvedBodyNode } from '../model/bodyMapTypes';
import classes from './BodyMap.module.css';

/**
 * Recursively collect all Mesh objects from a three.js Scene/Object3D.
 */
function collectAllMeshes(obj: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  if (obj.isMesh) {
    meshes.push(obj as THREE.Mesh);
  }
  obj.traverse((child) => {
    if (child.isMesh) {
      meshes.push(child as THREE.Mesh);
    }
  });
  return meshes;
}

/** Maps a GLB mesh name to a resolved partId using the node map. */
function resolvePartIdFromMeshName(
  meshName: string,
  nodes: ResolvedBodyNode[],
): BodyPartId | null {
  // First try direct match on resolved nodes (preferred, since these have
  // userData populated by nodeMap.ts with partId, role, layer, etc.)
  const resolved = nodes.find((n) => n.name === meshName);
  if (resolved && resolved.partId) {
    return resolved.partId;
  }

  // Fallback: try normalized pattern match against node map entries.
  // We can't access BODY_NODE_MAP directly here to avoid circular deps,
  // but the resolved nodes already contain the mapping information.
  return null;
}

/** The raycast picking/hover component. */
export function BodyPartHitTargets({
  scene,
  nodes,
  onHoverPart,
  onSelectPart,
}: {
  scene: THREE.Scene;
  nodes: ResolvedBodyNode[];
  onHoverPart: (id: BodyPartId | null) => void;
  onSelectPart: (id: BodyPartId) => void;
}) {
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const hoveredNodeRef = useRef<{ name: string; mesh: THREE.Mesh; partId: BodyPartId | null } | null>(null);

  useEffect(() => {
    // Collect all meshes from the scene once for raycasting.
    // This handles the GLB hierarchy where meshes are nested inside the
    // GLB group, not just direct children of the Canvas scene.
    const allMeshes = collectAllMeshes(scene);

    function onPointerDown(event: PointerEvent) {
      mouseRef.current.set(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1,
      );

      raycasterRef.current.setFromCamera(mouseRef.current, camera!);

      const intersects = raycasterRef.current.intersectObjects(
        allMeshes,
        /* recursive */ true,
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
        allMeshes,
        /* recursive */ true,
      );

      let hoveredId: BodyPartId | null = null;
      if (intersects.length > 0) {
        const intersected = intersects[0].object as THREE.Mesh;
        const partId = resolvePartIdFromMeshName(intersected.name, nodes);
        if (partId && partId !== (hoveredNodeRef.current?.partId)) {
          // Apply hover highlight
          ;(intersected.material as any).emissiveIntensity =
            (intersected.material as any).emissiveIntensity + 0.15;
          hoveredNodeRef.current = {
            name: intersected.name,
            mesh: intersected,
            partId,
          };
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
  }, [scene, nodes, onHoverPart, onSelectPart]);

  return null;
}