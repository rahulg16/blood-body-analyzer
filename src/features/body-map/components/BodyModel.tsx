/**
 * src/features/body-map/components/BodyModel.tsx
 *
 * Renders all six stylised body regions as BodyPart meshes. Each part is
 * coloured by its aggregated system status; status is always shown as text in
 * the legend and panel, never colour alone.
 */

import { useMemo } from 'react';
import { getAllBodySystems } from '../../../domain/body/bodySystems';
import type { BodyPartId } from '../../../types/body';
import type { BodySystemStatus } from '../../../types/body';
import type { SystemAnalysis } from '../../../types/analysis';
import { BodyPart } from './BodyPart';

interface BodyModelProps {
  systems: SystemAnalysis[];
  allSystems: ReturnType<typeof getAllBodySystems>;
}

export function BodyModel({ systems, allSystems }: BodyModelProps) {
  const statusByPart = useMemo(() => {
    const map = new Map<BodyPartId, BodySystemStatus>();
    for (const sys of systems) {
      map.set(sys.bodyPartId, sys.status);
    }
    return map;
  }, [systems]);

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
