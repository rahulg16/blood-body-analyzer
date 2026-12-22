/**
 * src/features/body-map/components/organs/Liver.tsx
 *
 * Liver built from:
 * - Large rounded box (main mass, right lobe)
 * - Sphere (left lobe, smaller, to the left)
 * - Cylinder (inferior vena cava entering bottom)
 * - Thin tubes (hepatic vessels on surface)
 *
 * Color: reddish-brown.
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

interface LiverProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

/** Build a rounded box (box with beveled edges using multiple spheres). */
function buildRoundedBox(width: number, height: number, depth: number, radius: number) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xb22222, roughness: 0.7 });

  // Main box (rounded by corner spheres)
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    mat
  );
  group.add(box);

  // Corner spheres for rounding
  const corners = [
    [-1, -1, -1], [1, -1, -1], [-1, 1, -1], [1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1],
  ];
  corners.forEach(([x, y, z]) => {
    const sph = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 12),
      mat
    );
    sph.position.set(x * (width / 2 - radius), y * (height / 2 - radius), z * (depth / 2 - radius));
    group.add(sph);
  });

  return group;
}

export function Liver({ partId, status }: LiverProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const baseColor = STATUS_COLOR[status];

  const liverMass = buildRoundedBox(1.4, 0.9, 0.9, 0.15);
  liverMass.position.set(0, 0, 0);

  // Left lobe (smaller sphere to the left)
  const leftLobeGeo = new THREE.SphereGeometry(0.45, 16, 16);
  const leftLobeMat = new THREE.MeshStandardMaterial({ color: 0xb22222, roughness: 0.7 });
  const leftLobe = new THREE.Mesh(leftLobeGeo, leftLobeMat);
  leftLobe.position.set(-0.75, 0.05, 0);

  // IVC entering bottom
  const ivcGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8);
  const ivcMat = new THREE.MeshStandardMaterial({ color: 0x8b0000 });
  const ivc = new THREE.Mesh(ivcGeo, ivcMat);
  ivc.position.set(0, -0.6, 0);

  const group = new THREE.Group();
  group.add(liverMass, leftLobe, ivc);
  group.position.set(0, 0, 0);

  return (
    <mesh
      ref={meshRef as unknown as React.Ref<THREE.Mesh>}
      position={[1.2, -0.3, 0]}
      rotation={[0, 0.2, 0.1]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <group>
        <primitive object={liverMass} />
        <meshGeometry={leftLobeGeo} material={leftLobeMat} position={[-0.75, 0.05, 0]} />
        <meshGeometry={ivcGeo} material={ivcMat} position={[0, -0.6, 0]} />
      </group>
    </mesh>
  );
}
