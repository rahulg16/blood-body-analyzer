/**
 * src/features/body-map/components/CameraFocus.tsx
 *
 * Lerps the orbit camera onto the selected body part and provides a reset
 * view control. Runs on the main thread (3D/UI only).
 */

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Badge, Button } from '@mantine/core';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { getBodySystem } from '../../../domain/body/bodySystems';
import type { BodyPartId } from '../../../types/body';
import { Vector3 } from 'three';
import classes from './BodyMap.module.css';

const DEFAULT_POSITION = [0, 0, 5.5] as [number, number, number];
const DEFAULT_LOOKAT = [0, 0, 0] as [number, number, number];

const PART_POSITIONS: Record<BodyPartId, [number, number, number]> = {
  thyroid: [0, 1.7, 0],
  heart: [0, 0.7, 0],
  blood: [0, -0.2, 0],
  liver: [1.15, -0.1, 0],
  kidneys: [-1.15, -0.5, 0],
  metabolic: [0, -1.3, 0],
};

export function CameraFocus() {
  const { camera } = useThree();
  const { selectedPartId, setSelectedPart } = useAnalyzerStore((state) => ({
    selectedPartId: state.selectedPartId,
    setSelectedPart: state.setSelectedPart,
  }));

  const targetRef = useRef<Vector3>(new Vector3(...DEFAULT_POSITION));
  const lookAtRef = useRef<Vector3>(new Vector3(...DEFAULT_LOOKAT));

  useEffect(() => {
    if (selectedPartId) {
      const p = PART_POSITIONS[selectedPartId];
      targetRef.current.set(p[0], p[1], p[2] + 3.5);
      lookAtRef.current.set(p[0], p[1], p[2]);
    } else {
      targetRef.current.set(...DEFAULT_POSITION);
      lookAtRef.current.set(...DEFAULT_LOOKAT);
    }
  }, [selectedPartId]);

  useFrame(() => {
    if (selectedPartId) {
      // Drive the camera directly while a part is focused.
      camera.position.lerp(targetRef.current, 0.1);
      camera.lookAt(lookAtRef.current);
    }
  });

  const resetView = () => setSelectedPart(null);
  const part = selectedPartId ? getBodySystem(selectedPartId) : null;

  return (
    <div className={classes.cameraOverlay}>
      {part ? (
        <Badge color="teal" size="xs">
          Focused: {part.name}
        </Badge>
      ) : null}
      <Button size="xs" variant="outline" onClick={resetView}>
        Reset view
      </Button>
    </div>
  );
}
