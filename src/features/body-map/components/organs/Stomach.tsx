/**
 * src/features/body-map/components/organs/Stomach.tsx
 *
 * J-shaped stomach built from a torus segment (curved body) and
 * a cylinder (pylorus outlet). Positioned upper-left abdomen.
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

interface StomachProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

export function Stomach({ partId, status }: StomachProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const baseColor = STATUS_COLOR[status];

  // J-shaped stomach body: torus segment (curved)
  const stomachGeo = new THREE.TorusGeometry(0.4, 0.12, 16, 32, Math.PI / 2);
  const stomachMat = new THREE.MeshStandardMaterial({ color: 0xcd853f, roughness: 0.7 });
  const stomach = new THREE.Mesh(stomachGeo, stomachMat);
  stomach.position.set(0, 0, 0);
  stomach.rotation.x = Math.PI / 2;
  stomach.rotation.z = Math.PI / 4;

  // Pylorus outlet (small cylinder going down-right)
  const pylorusGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.35, 8);
  const pylorusMat = new THREE.MeshStandardMaterial({ color: 0xb87333 });
  const pylorus = new THREE.Mesh(pylorusGeo, pylorusMat);
  pylorus.position.set(0.28, -0.25, 0);
  pylorus.rotation.z = -0.5;

  const group = new THREE.Group();
  group.add(stomach, pylorus);

  return (
    <mesh
      ref={meshRef as unknown as React.Ref<THREE.Mesh>}
      position={[-1.1, -0.4, 0.3]}
      rotation={[0, -0.2, 0.2]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <group>
        <meshGeometry={stomachGeo} material={stomachMat} position={[0, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 4]} />
        <meshGeometry={pylorusGeo} material={pylorusMat} position={[0.28, -0.25, 0]} rotation={[0, 0, -0.5]} />
      </group>
    </mesh>
  );
}
