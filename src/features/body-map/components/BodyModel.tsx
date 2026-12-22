/**
 * src/features/body-map/components/BodyModel.tsx
 *
 * Compatibility wrapper for the body model.
 *
 * When the realistic GLB model is loaded (modelState === 'ready'),
 * renders <RealisticBodyModel> with the scene graph, resolved nodes,
 * status visuals, and layer/opacity controls.
 *
 * When the GLB is unavailable or failed to load, falls back to the
 * existing procedural BodyModel (stylised six regions) so the report
 * and results remain usable per the safe-degrade constraint.
 */

import { type ReactNode } from 'react';
import { BodyModelLoadState } from '../model/bodyMapTypes';
import { RealisticBodyModel } from './RealisticBodyModel';
import { BodyPartPanel } from './BodyPartPanel';
import { CameraFocus } from './CameraFocus';
import { BodyLegend } from './BodyLegend';
import { getAllBodySystems } from '../../../domain/body/bodySystems';
import type { SystemAnalysis } from '../../../types/analysis';
import type { BodyModelLoadState } from '../model/bodyMapTypes';
import { DEFAULT_BODY_LAYER_STATE, DEFAULT_BODY_LAYER_OPACITY } from '../model/bodyMapTypes';

/** Props forwarded to the compatible BodyModel component. */
interface BodyCompatWrapperProps {
  modelState?: BodyModelLoadState;
  systems: SystemAnalysis[];
  allSystems: ReturnType<typeof getAllBodySystems>;
  selectedPartId: BodyPartId | null;
  hoveredPartId: BodyPartId | null;
  onHoverPart: (id: BodyPartId | null) => void;
  onSelectPart: (id: BodyPartId) => void;
}

/**
 * BodyModel — renders the appropriate 3D representation based on model load state.
 *
 * - If `modelState.status === 'ready'`: renders the realistic GLB scene via
 *   RealisticBodyModel with the scene graph, resolved nodes, status visuals,
 *   and default layer/opacity state.
 * - Otherwise: renders the existing procedural BodyModel (six styilised parts)
 *   so the UI remains functional when the GLB is loading, errored, or absent.
 */
export function BodyModel({
  modelState,
  systems,
  allSystems,
  selectedPartId,
  hoveredPartId,
  onHoverPart,
  onSelectPart,
}: BodyCompatWrapperProps) {
  const isRealisticReady = modelState?.status === 'ready';

  if (isRealisticReady) {
    return (
      <RealisticBodyModel
        scene={modelState.scene}
        nodes={modelState.nodes}
        systems={systems}
        selectedPartId={selectedPartId}
        hoveredPartId={hoveredPartId}
        onHoverPart={onHoverPart}
        onSelectPart={onSelectPart}
        layers={DEFAULT_BODY_LAYER_STATE}
        opacity={DEFAULT_BODY_LAYER_OPACITY}
        reducedMotion={false}
      />
    );
  }

  // Fallback: existing procedural body map (six stylised regions)
  const statusByPart = new Map<BodyPartId, BodySystemStatus>();
  for (const sys of systems) {
    statusByPart.set(sys.id, sys.status);
  }

  return (
    <group>
      {allSystems.map((sys) => (
        <BodyPart
          key={sys.id}
          partId={sys.id}
          status={statusByPart.get(sys.id) ?? 'no_data'}
        />
      ))}
    </group>
  );
}