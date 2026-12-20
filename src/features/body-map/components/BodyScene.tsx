/**
 * src/features/body-map/components/BodyScene.tsx
 *
 * Contents of the 3D scene: the body model plus camera focus behaviour. Reads
 * per-system statuses and the selected part from Zustand.
 */

import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { getAllBodySystems } from '../../../domain/body/bodySystems';
import type { SystemAnalysis } from '../../../types/analysis';
import { BodyModel } from './BodyModel';
import { CameraFocus } from './CameraFocus';

export function BodyScene() {
  const analysis = useAnalyzerStore((state) => state.analysis);
  const systems: SystemAnalysis[] = analysis?.systems ?? [];
  const allSystems = getAllBodySystems();
  return (
    <>
      <BodyModel systems={systems} allSystems={allSystems} />
      <CameraFocus />
    </>
  );
}
