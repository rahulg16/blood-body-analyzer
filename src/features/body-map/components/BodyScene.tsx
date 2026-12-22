/**
 * src/features/body-map/components/BodyScene.tsx
 *
 * Contents of the 3D scene: the realistic GLB when loaded, otherwise the
 * existing procedural body map, plus camera focus behaviour. Reads per-system
 * statuses and the selected part from Zustand.
 */

import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { useBodyModel } from '../model/useBodyModel';
import { getAllBodySystems } from '../../../domain/body/bodySystems';
import type { SystemAnalysis } from '../../../types/analysis';
import { BodyModel } from './BodyModel';
import { CameraFocus } from './CameraFocus';
import type { BodyModelLoadState } from '../model/bodyMapTypes';

import { DEFAULT_BODY_LAYER_STATE, DEFAULT_BODY_LAYER_OPACITY } from '../model/bodyMapTypes';

export interface BodySceneProps {
  modelState?: BodyModelLoadState;
}

export function BodyScene({ modelState }: BodySceneProps) {
  const analysis = useAnalyzerStore((state) => state.analysis);
  const systems: SystemAnalysis[] = analysis?.systems ?? [];
  const allSystems = getAllBodySystems();
  const isRealisticReady = modelState?.status === 'ready';

  const selectedPartId = useAnalyzerStore((state) => state.selectedPartId);
  const hoveredPartId = useAnalyzerStore((state) => state.hoveredPartId);

  const onHoverPart = useAnalyzerStore((state) => state.setHoveredPart);
  const onSelectPart = useAnalyzerStore((state) => state.setSelectedPart);

  return (
    <>
      {isRealisticReady && modelState ? (
        <BodyModel
          modelState={modelState}
          systems={systems}
          allSystems={allSystems}
          selectedPartId={selectedPartId}
          hoveredPartId={hoveredPartId}
          onHoverPart={onHoverPart}
          onSelectPart={onSelectPart}
        />
      ) : (
        <BodyModel systems={systems} allSystems={allSystems} />
      )}
      <CameraFocus />
    </>
  );
}