/**
 * src/features/body-map/components/organs/Lungs.tsx
 *
 * Pair of lungs built from two elongated spheres (left/right) with
 * branching bronchi tubes (cylinders) going into each lung.
 */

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

interface LungsProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

function buildLung(side: number) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x98fb98, roughness: 0.8 });

  // Elongated oval lung
  const lungGeo = new THREE.SphereGeometry(0.55, 16, 16);
  const lung = new THREE.Mesh(lungGeo, mat);
  lung.scale.set(side * 0.6, 1.1, 0.85);
  lung.position.set(side * 0.55, 0, 0);
  group.add(lung);

  // Bronchus tube going into lung
  const bronchiGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.5, 8);
  const bronchiMat = new THREE.MeshStandardMaterial({ color: 0x7a8a7a });
  const bronchi = new THREE.Mesh(bronchiGeo, bronchiMat);
  bronchi.position.set(side * 0.1, 0, -0.4);
  bronchi.rotation.x = Math.PI / 2;
  group.add(bronchi);

  return group;
}

export function Lungs({ partId, status }: LungsProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const baseColor = STATUS_COLOR[status];

  const leftLung = buildLung(-1);
  const rightLung = buildLung(1);

  const group = new THREE.Group();
  group.add(leftLung, rightLung);
  group.position.set(0, 0.5, -0.8);

  return (
    <mesh
      ref={meshRef as unknown as React.Ref<THREE.Mesh>}
      position={[0, 0.5, -0.8]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <group>
        <primitive object={leftLung} position={[-0.55, 0, 0]} />
        <primitive object={rightLung} position={[0.55, 0, 0]} />
      </group>
    </mesh>
  );
}
