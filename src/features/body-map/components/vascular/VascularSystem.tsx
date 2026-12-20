/**
 * src/features/body-map/components/vascular/VascularSystem.tsx
 *
 * Major blood vessels (aorta, vena cava, pulmonary artery/vein) built from
 * curved tubes/cylinders, plus animated blood particles flowing through them.
 *
 * Blood flow uses Points geometry with animated positions along vessel paths.
 * Arterial blood (oxygenated) = bright red. Venous blood (deoxygenated) = darker red/blue.
 */

import { useFrame, useRef } from 'react';
import * as THREE from 'three';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import type { BodyPartId } from '../../../types/body';
import type { BodySystemStatus } from '../../../types/body';

const BLOOD_BRIGHT = 0xff4444; // oxygenated arterial red
const BLOOD_DARK = 0x8b0000;   // deoxygenated venous dark red
const VESSEL_COLOR = 0x5a0000; // vessel wall color

interface VascularSystemProps {
  partId: BodyPartId;
  status: BodySystemStatus;
  highlighted: boolean;
}

/** Build a curved blood vessel from multiple short cylinder segments. */
function buildVessel(path: THREE.Vector3[], radius: number, color: number) {
  const group = new THREE.Group();
  const segments = path.length - 1;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1 });

  for (let i = 0; i < segments; i++) {
    const start = path[i];
    const end = path[i + 1];
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, start.distanceTo(end), 8),
      mat
    );
    cyl.position.copy(mid);

    // Aim cylinder from start to end
    const dir = new THREE.Vector3().subVectors(end, start).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion();
    quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    cyl.quat.copy(quat);

    group.add(cyl);
  }
  return group;
}

/** Build the major vascular tree: aorta arch, vena cava, pulmonary vessels. */
function buildVascularTree() {
  const group = new THREE.Group();

  // Aorta: rises from heart, arches over to left, descends down
  const aortaPath = [
    new THREE.Vector3(0, 0.85, 0),      // start at heart
    new THREE.Vector3(0, 1.4, 0),       // arch up
    new THREE.Vector3(-0.5, 1.5, 0),    // arch left
    new THREE.Vector3(-0.7, 1.2, 0),    // arch over
    new THREE.Vector3(-0.7, 0.5, 0),    // descend
    new THREE.Vector3(-0.6, -0.2, 0),   // down to abdomen
    new THREE.Vector3(-0.5, -0.8, 0),   // further down
  ];
  group.add(buildVessel(aortaPath, 0.09, VESSEL_COLOR));

  // Superior vena cava: enters heart from top
  const svcPath = [
    new THREE.Vector3(0, 1.05, 0),
    new THREE.Vector3(0, 1.6, 0),
    new THREE.Vector3(0.3, 1.9, 0),
  ];
  group.add(buildVessel(svcPath, 0.08, VESSEL_COLOR));

  // Inferior vena cava: enters heart from bottom
  const ivcPath = [
    new THREE.Vector3(0, -0.4, 0),
    new THREE.Vector3(0, -0.9, 0),
    new THREE.Vector3(0.2, -1.3, 0),
  ];
  group.add(buildVessel(ivcPath, 0.09, VESSEL_COLOR));

  // Pulmonary artery: branches left from heart
  const paPath = [
    new THREE.Vector3(-0.15, 0.65, 0),
    new THREE.Vector3(-0.6, 0.6, 0),
    new THREE.Vector3(-0.9, 0.5, 0),
  ];
  group.add(buildVessel(paPath, 0.07, VESSEL_COLOR));

  // Pulmonary vein: returns to heart
  const pvPath = [
    new THREE.Vector3(-0.8, 0.4, 0),
    new THREE.Vector3(-0.4, 0.55, 0),
    new THREE.Vector3(-0.1, 0.65, 0),
  ];
  group.add(buildVessel(pvPath, 0.07, VESSEL_COLOR));

  // Coronary arteries on heart surface
  const coronaryPath = [
    new THREE.Vector3(-0.1, 0.8, 0),
    new THREE.Vector3(-0.25, 0.9, -0.1),
    new THREE.Vector3(-0.35, 0.95, -0.2),
  ];
  group.add(buildVessel(coronaryPath, 0.04, VESSEL_COLOR));

  return group;
}

/** Blood particle: moves along a vessel path over time. */
class BloodParticle {
  mesh: THREE.Mesh;
  path: THREE.Vector3[];
  t: number; // 0 to 1 along path
  speed: number;
  color: number;
  active: boolean;

  constructor(path: THREE.Vector3[], color: number, speed: number) {
    this.path = path;
    this.t = Math.random();
    this.speed = speed;
    this.color = color;
    this.active = true;

    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 6, 6),
      new THREE.MeshBasicMaterial({ color })
    );
    this.updatePosition();
  }

  updatePosition() {
    if (!this.active) return;
    const p = this.path[0];
    const q = this.path[this.path.length - 1];
    // Simple linear interpolation along path (approximate)
    const idx = Math.floor(this.t * (this.path.length - 1));
    const localT = (this.t * (this.path.length - 1)) % 1;
    const start = this.path[idx];
    const end = this.path[Math.min(idx + 1, this.path.length - 1)];
    this.mesh.position.copy(start).lerp(end, localT);
  }

  update(dt: number) {
    if (!this.active) return;
    this.t += this.speed * dt;
    if (this.t >= 1) this.t = 0;
    this.updatePosition();
  }
}

export function VascularSystem({ partId, status, highlighted }: VascularSystemProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);

  const meshRef = useRef<THREE.Group | null>(null);
  const particlesRef = useRef<BloodParticle[]>([]);
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());

  // Build vascular tree once
  const vascularTree = buildVascularTree();

  // Create blood particles flowing through vessels
  const aortaPath = [
    new THREE.Vector3(0, 0.85, 0),
    new THREE.Vector3(0, 1.4, 0),
    new THREE.Vector3(-0.5, 1.5, 0),
    new THREE.Vector3(-0.7, 1.2, 0),
    new THREE.Vector3(-0.7, 0.5, 0),
    new THREE.Vector3(-0.6, -0.2, 0),
    new THREE.Vector3(-0.5, -0.8, 0),
  ];
  const svcPath = [
    new THREE.Vector3(0.3, 1.9, 0),
    new THREE.Vector3(0, 1.6, 0),
    new THREE.Vector3(0, 1.05, 0),
  ];
  const ivcPath = [
    new THREE.Vector3(0.2, -1.3, 0),
    new THREE.Vector3(0, -0.9, 0),
    new THREE.Vector3(0, -0.4, 0),
  ];

  const particles: BloodParticle[] = [];
  // Arterial blood (bright red) flowing through aorta
  for (let i = 0; i < 12; i++) {
    particles.push(new BloodParticle(aortaPath, BLOOD_BRIGHT, 0.5 + Math.random() * 0.3));
  }
  // Venous blood (dark red) returning
  for (let i = 0; i < 8; i++) {
    particles.push(new BloodParticle(svcPath, BLOOD_DARK, 0.4 + Math.random() * 0.2));
    particles.push(new BloodParticle(ivcPath, BLOOD_DARK, 0.4 + Math.random() * 0.2));
  }
  particlesRef.current = particles;

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    particles.forEach((p) => p.update(delta));
  });

  return (
    <group
      ref={meshRef as unknown as React.Ref<THREE.Group>}
      position={[0, 0, 0]}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      <primitive object={vascularTree} />
      {particles.map((p, i) => (
        <mesh key={`blood-${i}`} geometry={p.mesh.geometry} material={p.mesh.material} position={p.mesh.position} />
      ))}
    </group>
  );
}
