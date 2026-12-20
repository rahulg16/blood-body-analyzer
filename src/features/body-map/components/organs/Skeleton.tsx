/**
 * src/features/body-map/components/organs/Skeleton.tsx
 *
 * Human skeletal system built procedurally from Three.js primitives inside
 * React Three Fiber. Skull, spine (cervical/thoracic/lumbar/sacrum), ribcage
 * with sternum, clavicles, pelvis, and humerus.
 *
 * Off-white bones with subtle shading. Glows when selected/highlighted.
 */

import { useRef } from 'react';
import * as THREE from 'three';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import type { BodyPartId } from '../../../types/body';
import type { BodySystemStatus } from '../../../types/body';

const BONE_COLOR = 0xe3dac9;

interface SkeletonProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

function buildVertebra() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8, metalness: 0.1 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12), mat);
  group.add(body);

  const spinous = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), mat);
  spinous.position.set(0, 0, -0.25);
  spinous.rotation.x = Math.PI / 6;
  group.add(spinous);

  const transL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8), mat);
  transL.position.set(-0.22, 0, 0);
  transL.rotation.z = Math.PI / 6;
  group.add(transL);

  const transR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8), mat);
  transR.position.set(0.22, 0, 0);
  transR.rotation.z = -Math.PI / 6;
  group.add(transR);

  return group;
}

function buildSkull() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8, metalness: 0.1 });
  const socketMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 24), mat);
  cranium.position.set(0, 0.25, 0);
  cranium.scale.set(1, 1.1, 0.9);
  group.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.25, 0.5), mat);
  jaw.position.set(0, -0.15, 0.25);
  group.add(jaw);

  const socketGeo = new THREE.SphereGeometry(0.08, 10, 10);
  const leftSocket = new THREE.Mesh(socketGeo, socketMat);
  leftSocket.position.set(-0.2, 0.35, 0.45);
  group.add(leftSocket);

  const rightSocket = new THREE.Mesh(socketGeo, socketMat);
  rightSocket.position.set(0.2, 0.35, 0.45);
  group.add(rightSocket);

  const noseGeo = new THREE.BoxGeometry(0.1, 0.15, 0.2);
  const nose = new THREE.Mesh(noseGeo, socketMat);
  nose.position.set(0, 0.25, 0.5);
  group.add(nose);

  return group;
}

function buildRib(side: number, index: number) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8, metalness: 0.1 });
  const curvature = 0.15 * index;
  const length = 0.9 + index * 0.03;

  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, length, 8), mat);
  rib.position.set(side * 0.45, 0, 0);
  rib.rotation.z = (side === -1 ? 1 : -1) * (0.3 + curvature);
  rib.rotation.x = (index / 12) * 0.4;
  group.add(rib);

  return group;
}

export function Skeleton({ partId, status }: { partId: BodyPartId; status: BodySystemStatus }) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const emissive = isSelected ? BONE_COLOR : 0;

  const skull = buildSkull();
  skull.position.set(0, 1.9, 0);

  // Spine
  const spine = new THREE.Group();
  let y = 1.75;
  for (let i = 0; i < 7; i++) {
    const v = buildVertebra();
    v.position.set(0, y, -0.05 * i);
    v.rotation.x = i * 0.04;
    spine.add(v);
    y -= 0.16;
  }
  for (let i = 0; i < 12; i++) {
    const v = buildVertebra();
    v.position.set(0, y, -0.12 * i);
    v.rotation.x = 0.28 + i * 0.025;
    spine.add(v);
    y -= 0.175;
  }
  for (let i = 0; i < 5; i++) {
    const v = buildVertebra();
    v.position.set(0, y, -0.2 * i);
    v.rotation.x = 0.58 + i * 0.03;
    spine.add(v);
    y -= 0.2;
  }
  const sacrum = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.5), new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 }));
  sacrum.position.set(0, y - 0.18, 0.05);
  spine.add(sacrum);

  // Ribs
  const ribs = new THREE.Group();
  let ribY = 1.45;
  for (let i = 0; i < 12; i++) {
    const rL = buildRib(-1, i);
    rL.position.set(0, ribY, -0.05 * i);
    rL.rotation.x = (i / 12) * 0.5;
    ribs.add(rL);
    const rR = buildRib(1, i);
    rR.position.set(0, ribY, -0.05 * i);
    rR.rotation.x = (i / 12) * 0.5;
    ribs.add(rR);
    ribY -= 0.11;
  }

  const sternum = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 }));
  sternum.position.set(0, 0.75, 0.45);
  sternum.rotation.x = -0.2;

  const clavicleGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8);
  const leftClavicle = new THREE.Mesh(clavicleGeo, new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 }));
  leftClavicle.position.set(-0.5, 1.3, 0.1);
  leftClavicle.rotation.z = -0.25;
  leftClavicle.rotation.x = 0.1;

  const rightClavicle = new THREE.Mesh(clavicleGeo, new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 }));
  rightClavicle.position.set(0.5, 1.3, 0.1);
  rightClavicle.rotation.z = 0.25;
  rightClavicle.rotation.x = 0.1;

  // Pelvis
  const pelvis = new THREE.Group();
  const iliumGeo = new THREE.BoxGeometry(0.9, 0.7, 0.3);
  const iliumMat = new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 });
  const leftIlium = new THREE.Mesh(iliumGeo, iliumMat);
  leftIlium.position.set(-0.55, -0.55, 0.05);
  leftIlium.rotation.z = -0.15;
  pelvis.add(leftIlium);

  const rightIlium = new THREE.Mesh(iliumGeo, iliumMat);
  rightIlium.position.set(0.55, -0.55, 0.05);
  rightIlium.rotation.z = 0.15;
  pelvis.add(rightIlium);

  const humerusGeo = new THREE.CylinderGeometry(0.07, 0.05, 0.85, 8);
  const leftHumerus = new THREE.Mesh(humerusGeo, new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 }));
  leftHumerus.position.set(-0.62, 1.1, 0);
  leftHumerus.rotation.z = -0.4;
  pelvis.add(leftHumerus);

  const rightHumerus = new THREE.Mesh(humerusGeo, new THREE.MeshStandardMaterial({ color: BONE_COLOR, roughness: 0.8 }));
  rightHumerus.position.set(0.62, 1.1, 0);
  rightHumerus.rotation.z = 0.4;
  pelvis.add(rightHumerus);

  const group = new THREE.Group();
  group.add(skull, spine, ribs, sternum, leftClavicle, rightClavicle, pelvis);

  return (
    <group
      ref={meshRef as unknown as React.Ref<THREE.Group>}
      position={[0, -0.2, 0]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <primitive object={skull} position={[0, 0.25, 0]} scale={[1, 1.1, 0.9]} />
      {spine.children.map((child, i) => (
        <mesh key={`spine-${i}`} geometry={child.geometry} material={child.material} position={child.position} rotation={child.rotation} />
      ))}
      <mesh geometry={sacrum.geometry} material={sacrum.material} position={[0, y - 0.18, 0.05]} />
      {ribs.children.map((child, i) => (
        <mesh key={`rib-${i}`} geometry={child.geometry} material={child.material} position={child.position} rotation={child.rotation} />
      ))}
      <mesh geometry={sternum.geometry} material={sternum.material} position={[0, 0.75, 0.45]} rotation={[-0.2, 0, 0]} />
      <mesh geometry={leftClavicle.geometry} material={leftClavicle.material} position={[-0.62, 1.1, 0]} rotation={[0.1, 0, -0.4]} />
      <mesh geometry={rightHumerus.geometry} material={rightHumerus.material} position={[0.62, 1.1, 0]} rotation={[0.1, 0, 0.4]} />
    </group>
  );
}
