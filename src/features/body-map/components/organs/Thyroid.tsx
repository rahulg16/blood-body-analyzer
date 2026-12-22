/**
 * src/features/body-map/components/organs/Thyroid.tsx
 *
 * Butterfly-shaped thyroid: two cones (lobes) joined by a thin
 * cylinder (isthmus) at the front of the neck.
 */

import { meshGeometry, primitive } from '@react-three/drei';
import { useRef } from 'react';
import * as THREE from 'three';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import type { BodyPartId } from '../../../types/body';
import type { BodySystemStatus } from '../../../types/body';

const STATUS_COLOR: Record<BodySystemStatus, number> = {
  good: 0x2ecc71,
  borderline: 0xf1c40f,
  needs_attention: 0xe67e22,
  concerning: 0xe74c3c,
  no_data: 0x95a5a6,
};

interface ThyroidProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

export function Thyroid({ partId, status }: ThyroidProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const baseColor = STATUS_COLOR[status];

  // Isthmus (thin connector)
  const isthmusGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.25, 8);
  const isthmusMat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.6 });
  const isthmus = new THREE.Mesh(isthmusGeo, isthmusMat);
  isthmus.position.set(0, 0, 0);

  // Left lobe (cone)
  const lobeGeo = new THREE.ConeGeometry(0.18, 0.45, 12);
  const lobeMat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.6 });
  const leftLobe = new THREE.Mesh(lobeGeo, lobeMat);
  leftLobe.position.set(-0.22, 0.1, 0);
  leftLobe.rotation.x = Math.PI / 2;
  leftLobe.rotation.z = Math.PI / 6;

  // Right lobe
  const rightLobe = new THREE.Mesh(lobeGeo, lobeMat);
  rightLobe.position.set(0.22, 0.1, 0);
  rightLobe.rotation.x = Math.PI / 2;
  rightLobe.rotation.z = -Math.PI / 6;

  const group = new THREE.Group();
  group.add(isthmus, leftLobe, rightLobe);

  return (
    <mesh
      ref={meshRef as unknown as React.Ref<THREE.Mesh>}
      position={[0, 0.9, -0.4]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <group>
        <meshGeometry={isthmusGeo} material={isthmusMat} position={[0, 0, 0]} />
        <meshGeometry={lobeGeo} material={lobeMat} position={[-0.22, 0.1, 0]} rotation={[Math.PI / 2, 0, Math.PI / 6]} />
        <meshGeometry={lobeGeo} material={lobeMat} position={[0.22, 0.1, 0]} rotation={[Math.PI / 2, 0, -Math.PI / 6]} />
      </group>
    </mesh>
  );
}
