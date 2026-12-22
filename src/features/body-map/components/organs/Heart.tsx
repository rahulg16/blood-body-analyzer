/**
 * src/features/body-map/components/organs/Heart.tsx
 *
 * Anatomically-inspired heart built from Three.js primitives:
 * - Main ventricular mass: tilted cone + sphere blend
 * - Aortic arch: curved tube/cylinder going up and over
 * - Pulmonary artery: cylinder branching left
 * - Superior/inferior vena cava: cylinders entering top/bottom
 * - Coronary vessels: thin tubes on surface
 *
 * Color: deep red with subtle shading. Glows when selected/highlighted.
 */

import { useFrame } from '@react-three/fiber';
import { meshGeometry, primitive } from '@react-three/drei';
import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import type { Mesh } from 'three';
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

interface HeartProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

/**
 * Build the aortic arch: a cylinder bent into a curve using multiple
 * short segments so it looks like a real arch leaving the heart.
 */
function buildAorticArch() {
  const group = new THREE.Group();
  const segments = 8;
  const radius = 0.08;
  const height = 1.4;
  const curveDepth = 0.6;

  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1);
    const geo = new THREE.CylinderGeometry(radius, radius, height / segments, 8);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x6b0000,
      roughness: 0.6,
      metalness: 0.1,
    });
    const cyl = new THREE.Mesh(geo, mat);
    cyl.position.set(0, -height / 2 + (height / segments) * (i + 0.5), 0);
    cyl.rotation.x = (t * Math.PI) / 4; // curve upward
    cyl.position.z = Math.sin(t * (Math.PI / 2)) * curveDepth * 0.5;
    group.add(cyl);
  }
  return group;
}

export function Heart({ partId, status }: HeartProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const baseColor = STATUS_COLOR[status];
  const emissive = isSelected ? baseColor : 0;

  useEffect(() => {
    // Pulse animation: slight scale oscillation when healthy/selected
    if (!meshRef.current) return;
    let frame = 0;
    const pulse = () => {
      frame += 0.05;
      const scale = 1 + Math.sin(frame) * (isSelected ? 0.08 : 0.03);
      meshRef.current.scale.set(scale, scale, scale);
      requestAnimationFrame(pulse);
    };
    pulse();
  }, [isSelected]);

  // Main heart mass: tilted cone + sphere for rounded top
  const mainGeo = new THREE.ConeGeometry(0.5, 1.2, 16);
  const mainMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.7,
    metalness: 0.05,
  });
  const main = new THREE.Mesh(mainGeo, mainMat);
  main.position.set(0, 0.1, 0);
  main.rotation.z = -0.3; // tilt slightly left (anatomical)

  // Rounded top (apex)
  const topGeo = new THREE.SphereGeometry(0.35, 16, 16);
  const top = new THREE.Mesh(topGeo, mainMat);
  top.position.set(0, 0.75, 0);

  // Aortic arch going up and arching right
  const aorticArch = buildAorticArch();
  aorticArch.position.set(0.15, 0.85, 0);

  // Pulmonary artery branching left
  const pulmGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.7, 8);
  const pulmMat = new THREE.MeshStandardMaterial({ color: 0x5a0000 });
  const pulm = new THREE.Mesh(pulmGeo, pulmMat);
  pulm.position.set(-0.25, 0.6, 0);
  pulm.rotation.z = 0.5;
  pulm.rotation.x = -0.3;

  // Superior vena cava (top)
  const svcGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8);
  const svc = new THREE.Mesh(svcGeo, mainMat);
  svc.position.set(0, 1.05, 0);

  // Inferior vena cava (bottom)
  const ivcGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8);
  const ivc = new THREE.Mesh(ivcGeo, mainMat);
  ivc.position.set(0, -0.4, 0);
  ivc.rotation.x = 0.1;

  const group = new THREE.Group();
  group.add(main, top, aorticArch, pulm, svc, ivc);
  group.position.set(0, -0.1, 0);

  // Apply materials to all children
  group.traverse((child) => {
    if (child instanceof THREE.Mesh && child !== main && child !== top) {
      child.material = mainMat;
    }
  });

  return (
    <mesh
      ref={meshRef as unknown as React.Ref<Mesh>}
      position={[0, -0.1, 0]}
      rotation={[0, 0, -0.3]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <group>
        <meshGeometry={mainGeo} material={mainMat} position={[0, 0.1, 0]} rotation={[0, 0, -0.3]} />
        <meshGeometry={topGeo} material={mainMat} position={[0, 0.75, 0]} />
        <primitive object={aorticArch} position={[0.15, 0.85, 0]} />
        <meshGeometry={pulmGeo} material={pulmMat} position={[-0.25, 0.6, 0]} rotation={[ -0.3, 0, 0.5]} />
        <meshGeometry={svcGeo} material={mainMat} position={[0, 1.05, 0]} />
        <meshGeometry={ivcGeo} material={mainMat} position={[0, -0.4, 0]} rotation={[0.1, 0, 0]} />
      </group>
    </mesh>
  );
}
