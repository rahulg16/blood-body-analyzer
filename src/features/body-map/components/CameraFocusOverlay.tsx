/**
 * src/features/body-map/components/CameraFocusOverlay.tsx
 *
 * HTML overlay for camera focus state — renders OUTSIDE the <Canvas> so it
 * can use Mantine components (Badge, Button) without R3F complaining about
 * non-THREE objects. Shows the currently focused body part and a reset
 * button.
 */

import { Badge, Button } from '@mantine/core';
import { useAnalyzerStore } from '../../../store/useAnalyzerStore';
import { getBodySystem } from '../../../domain/body/bodySystems';

export function CameraFocusOverlay() {
  const selectedPartId = useAnalyzerStore((state) => state.selectedPartId);
  const setSelectedPart = useAnalyzerStore((state) => state.setSelectedPart);

  const part = selectedPartId ? getBodySystem(selectedPartId) : null;

  const resetView = () => setSelectedPart(null);

  return (
    <div className="camera-focus-overlay">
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
