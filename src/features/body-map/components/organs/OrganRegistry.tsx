/**
 * src/features/body-map/components/organs/OrganRegistry.tsx
 *
 * Renders the correct 3D organ model for the currently selected body part.
 * Each organ is built procedurally from Three.js primitives — anatomically
 * inspired, with veins and arteries where applicable.
 */

import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import type { BodyPartId } from '../../../types/body';
import type { BodySystemStatus } from '../../../types/body';
import { Heart } from './Heart';
import { Liver } from './Liver';
import { Kidneys } from './Kidneys';
import { Lungs } from './Lungs';
import { Thyroid } from './Thyroid';
import { Stomach } from './Stomach';
import { Skeleton } from './Skeleton';

const ORGAN_MAP: Record<BodyPartId, React.ComponentType<{ partId: BodyPartId; status: BodySystemStatus }>> = {
  heart: Heart,
  liver: Liver,
  kidneys: Kidneys,
  thyroid: Thyroid,
  blood: Heart, // blood uses heart/vascular rendering
  metabolic: Stomach, // metabolic uses stomach/intestines rendering
};

interface OrganRegistryProps {
  partId: BodyPartId;
  status: BodySystemStatus;
}

export function OrganRegistry({ partId, status }: OrganRegistryProps) {
  const OrganComponent = ORGAN_MAP[partId];
  if (!OrganComponent) return null;
  return <OrganComponent partId={partId} status={status} />;
}
