/**
 * src/features/body-map/components/organs/Kidneys.tsx
 *
 * Pair of bean-shaped kidneys built from stretched spheres with an
 * indentation (scaled down on one axis). Each has a ureter tube
 * going down.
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

interface KidneysProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

function buildKidney(side: number) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8fbc8f, roughness: 0.7 });

  // Bean shape: stretched sphere, squished on x-axis
  const kidneyGeo = new THREE.SphereGeometry(0.45, 16, 16);
  const kidney = new THREE.Mesh(kidneyGeo, mat);
  kidney.scale.set(side * 0.5, 1, 0.8); // squish x for bean shape
  kidney.position.set(side * 0.3, 0, 0);
  group.add(kidney);

  // Ureter tube going down
  const ureterGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8);
  const ureterMat = new THREE.MeshStandardMaterial({ color: 0x6b8e70 });
  const ureter = new THREE.Mesh(ureterGeo, ureterMat);
  ureter.position.set(side * 0.3, -0.45, 0);
  group.add(ureter);

  return group;
}

export function Kidneys({ partId, status }: KidneysProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const baseColor = STATUS_COLOR[status];

  const leftKidney = buildKidney(-1);
  const rightKidney = buildKidney(1);

  const group = new THREE.Group();
  group.add(leftKidney, rightKidney);
  group.position.set(0, -0.5, 0);

  return (
    <mesh
      ref={meshRef as unknown as React.Ref<THREE.Mesh>}
      position={[-1.3, -0.5, 0]}
      rotation={[0, 0.1, -0.1]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <group>
        <primitive object={leftKidney} position={[-0.3, 0, 0]} />
        <primitive object={rightKidney} position={[0.3, 0, 0]} />
      </group>
    </mesh>
  );
}
