/**
 * src/features/body-map/components/BodyCanvas.tsx
 *
 * Top-level 3D canvas: lights, OrbitControls, Suspense fallback, and a
 * WebGL failure fallback that keeps the rest of the report usable.
 */

import { Component, Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { LoadingState } from '../../../components/common/LoadingState';
import { ErrorState } from '../../../components/common/ErrorState';
import { BodyScene } from './BodyScene';
import classes from './BodyMap.module.css';

class CanvasErrorBoundary extends Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(_error: Error): { error: Error | null } {
    return { error: _error };
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <div className={classes.webglFallback}>
          <ErrorState
            title="3D body map unavailable"
            message="WebGL failed to initialise on this device. Your marker results and report remain fully usable."
            retryLabel="Reload"
            onRetry={() => window.location.reload()}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

function supportsWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl') || canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

export function BodyCanvas() {
  const [webglSupported] = useState<boolean>(supportsWebgl());

  if (!webglSupported) {
    return (
      <div className={classes.webglFallback}>
        <ErrorState
          title="3D body map unavailable"
          message="WebGL is not supported on this device. Marker results and the report remain fully usable."
          retryLabel="Reload"
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className={classes.canvasWrap}>
      <Canvas camera={{ position: [0, 0, 5.5], fov: 45 }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 10, 5]} intensity={0.9} />
        <OrbitControls
          enablePan
          enableZoom
          enableRotate
          dampingFactor={0.05}
          enableDamping
        />
        <Suspense fallback={<LoadingState label="Loading body map…" />}>
          <CanvasErrorBoundary>
            <BodyScene />
          </CanvasErrorBoundary>
        </Suspense>
      </Canvas>
    </div>
  );
}
