/**
 * src/features/body-map/components/BodyCanvas.tsx
 *
 * Top-level 3D canvas: lights, OrbitControls, R3F-safe Suspense fallback,
 * GLB preload/load wiring, and WebGL/model failure fallbacks that keep the
 * rest of the report usable. No DOM/Mantine nodes are rendered inside <Canvas>.
 */

import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Button, Text } from '@mantine/core';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { LoadingState } from '../../../components/common/LoadingState';
import { ErrorState } from '../../../components/common/ErrorState';
import { useBodyModel } from '../model/useBodyModel';
import { BodyScene } from './BodyScene';
import classes from './BodyMap.module.css';

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error): { error: Error | null } {
    return { error };
  }

  render(): ReactNode {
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

/** Catches GLB load/suspense errors inside the R3F tree without rendering DOM. */
class BodyModelLoadBoundary extends Component<
  { onError: (message: string) => void; children: ReactNode },
  { failed: boolean }
> {
  state: { failed: boolean } = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error): void {
    this.props.onError(error.message || 'Model load failed');
  }

  render(): ReactNode {
    return this.state.failed ? null : this.props.children;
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
  const bodyModel = useBodyModel();

  useEffect(() => {
    bodyModel.preload();
  }, [bodyModel.preload]);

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
    <CanvasErrorBoundary>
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
          <Suspense fallback={null}>
            <BodyModelLoadBoundary
              key={bodyModel.attempt}
              onError={bodyModel.handleLoadError}
            >
              {bodyModel.loaderElement}
            </BodyModelLoadBoundary>
            <BodyScene modelState={bodyModel.state} />
          </Suspense>
        </Canvas>

        {bodyModel.state.status === 'loading' ? (
          <div className={classes.modelOverlay} role="status" aria-live="polite">
            <LoadingState label="Loading 3D body map…" />
          </div>
        ) : null}

        {bodyModel.state.status === 'error' ? (
          <div className={classes.modelFallbackNotice} role="status" aria-live="polite">
            <Text size="xs" c="gray.1">
              Simplified body map shown — detailed 3D model unavailable. Marker results remain usable.
            </Text>
            <Button size="xs" variant="light" color="gray" onClick={bodyModel.retry}>
              Retry 3D model
            </Button>
          </div>
        ) : null}
      </div>
    </CanvasErrorBoundary>
  );
}
