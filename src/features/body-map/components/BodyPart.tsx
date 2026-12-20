/**
 * src/features/body-map/components/BodyPart.tsx
 *
 * A single stylised body-region mesh. Colour encodes system status but is
 * always paired with a text label (rendered in BodyLegend / BodyPartPanel).
 * Never colour alone.
 *
 * Pure presentational 3D: reads hover/selection from Zustand, no parsing or
 * analysis compute on the main thread.
 */

import { useFrame } from '@react-three/fiber';
import { useReducedMotion } from '@mantine/hooks';
import { useRef, useEffect } from 'react';
import type { Mesh } from 'three';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import type { BodyPartId } from '../../../types/body';
import type { BodySystemStatus } from '../../../types/body';

// Stylised positions forming a rough upper-body layout. Not anatomical.
const PART_POSITIONS: Record<BodyPartId, [number, number, number]> = {
  thyroid: [0, 1.7, 0],
  heart: [0, 0.7, 0],
  blood: [0, -0.2, 0],
  liver: [1.15, -0.1, 0],
  kidneys: [-1.15, -0.5, 0],
  metabolic: [0, -1.3, 0],
};

// Different primitive per part so regions are visually distinguishable.
const PART_SHAPE: Record<BodyPartId, 'sphere' | 'box'> = {
  thyroid: 'sphere',
  heart: 'sphere',
  blood: 'sphere',
  liver: 'box',
  kidneys: 'box',
  metabolic: 'box',
};

const PART_SHAPE_ARGS: Record<BodyPartId, number[]> = {
  thyroid: [0.3, 0.3, 0.3],
  heart: [0.55, 0.55, 0.55],
  blood: [0.5, 0.5, 0.5],
  liver: [0.7, 0.5, 0.45],
  kidneys: [0.5, 0.5, 0.4],
  metabolic: [0.5, 0.55, 0.35],
};

// Status colours. Each is always paired with a text label elsewhere.
const STATUS_COLOR: Record<BodySystemStatus, number> = {
  good: 0x2ecc71,
  borderline: 0xf1c40f,
  needs_attention: 0xe67e22,
  concerning: 0xe74c3c,
  no_data: 0x95a5a6,
};

interface BodyPartProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

export function BodyPart({ partId, status }: BodyPartProps) {
  const isHovered = useAnalyzerStore((state) => state.hoveredPartId === partId);
  const isSelected = useAnalyzerStore((state) => state.selectedPartId === partId);
  const setHovered = useAnalyzerStore((state) => state.setHoveredPart);
  const setSelected = useAnalyzerStore((state) => state.setSelectedPart);
  const reducedMotion = useReducedMotion();

  const meshRef = useRef<Mesh | null>(null);
  const targetScaleRef = useRef(1);
  const basePosition = PART_POSITIONS[partId];

  useEffect(() => {
    targetScaleRef.current = isSelected ? 1.12 : isHovered ? 1.06 : 1;
  }, [isSelected, isHovered]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    // Smooth scale toward hovered/selected state (stops animating at rest).
    const current = mesh.scale.x;
    const target = targetScaleRef.current;
    mesh.scale.setScalar(current + (target - current) * 0.15);

    // Gentle float unless the user prefers reduced motion.
    if (reducedMotion) {
      mesh.position.set(basePosition[0], basePosition[1], basePosition[2]);
    } else {
      mesh.position.set(
        basePosition[0],
        basePosition[1] + Math.sin(state.clock.elapsedTime * 1.5) * 0.04,
        basePosition[2],
      );
    }
  });

  const color = STATUS_COLOR[status];
  const emissive = isSelected ? color : 0;
  const shapeArgs = PART_SHAPE_ARGS[partId] as [number, number, number];

  return (
    <mesh
      ref={meshRef}
      position={basePosition}
      onPointerOver={() => setHovered(partId)}
      onPointerOut={() => setHovered(null)}
      onClick={() => setSelected(partId)}
    >
      {PART_SHAPE[partId] === 'sphere' ? (
        <sphereGeometry args={shapeArgs} />
      ) : (
        <boxGeometry args={shapeArgs} />
      )}
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={isSelected ? 0.6 : 0}
      />
    </mesh>
  );
}
