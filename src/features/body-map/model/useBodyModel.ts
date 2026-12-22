/**
 * src/features/body-map/model/useBodyModel.ts
 *
 * Loads and preloads the realistic human body GLB via `useGLTF`, resolves its
 * node map, and exposes loading/ready/error state so the canvas can degrade
 * safely to the existing procedural body map when the asset is missing.
 *
 * Main-thread 3D only: no Web Workers, no PDF/analysis/storage dependencies.
 */

import { createElement, useCallback, useEffect, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import type { Group, Material, Mesh } from 'three';
import type {
  BodyModelLoadState,
  ResolvedBodyNode,
  UseBodyModelResult,
} from './bodyMapTypes';
import { collectMappedNodes } from './nodeMap';

const configuredUrl = import.meta.env.VITE_BODY_MODEL_URL;
export const BODY_MODEL_URL: string =
  typeof configuredUrl === 'string' && configuredUrl.trim()
    ? configuredUrl.trim()
    : '/models/human-body.glb';

const availabilityCache = new Map<string, Promise<boolean>>();
const resolvedSceneNodes = new WeakMap<Group, ResolvedBodyNode[]>();

function describeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.length > 240 ? `${message.slice(0, 237)}…` : message;
}

async function probeAvailability(url: string): Promise<boolean> {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (head.ok) return true;
    // Some static servers do not implement HEAD.
    if (head.status === 405) {
      const get = await fetch(url);
      return get.ok;
    }
    return false;
  } catch {
    return false;
  }
}

export function checkBodyModelAvailability(
  url: string = BODY_MODEL_URL,
  force = false,
): Promise<boolean> {
  const cached = availabilityCache.get(url);
  if (cached && !force) return cached;
  const probe = probeAvailability(url);
  availabilityCache.set(url, probe);
  return probe;
}

/** Remove cached probe/GLTF entries so a retry can reload the asset. */
export function clearBodyModelCache(url: string = BODY_MODEL_URL): void {
  availabilityCache.delete(url);
  try {
    useGLTF.clear(url);
  } catch {
    // No cached loader entry yet.
  }
}

/** Best-effort preload; never throws into the UI. */
export function preloadBodyModel(url: string = BODY_MODEL_URL): void {
  if (typeof fetch !== 'function') return;
  void checkBodyModelAvailability(url)
    .then((available) => {
      if (!available) return;
      try {
        useGLTF.preload(url, true, true);
      } catch {
        clearBodyModelCache(url);
      }
    })
    .catch(() => {
      // Availability probe already catches network errors.
    });
}

/** Clone materials once before any status/visibility mutation (no shared side effects). */
function cloneMaterialsOnce(scene: Group): void {
  scene.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    const cloneOne = (material: Material): Material => {
      if (material.userData?.bodyModelCloned) return material;
      const cloned = material.clone();
      cloned.userData = { ...material.userData, bodyModelCloned: true };
      return cloned;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(cloneOne)
      : cloneOne(mesh.material);
  });
}

function resolveSceneOnce(scene: Group): ResolvedBodyNode[] {
  const cached = resolvedSceneNodes.get(scene);
  if (cached) return cached;
  cloneMaterialsOnce(scene);
  const nodes = collectMappedNodes(scene);
  resolvedSceneNodes.set(scene, nodes);
  return nodes;
}

/**
 * Dispose GPU resources of a loaded GLB scene. Only call after
 * `clearBodyModelCache(url)`, otherwise a later mount may reuse disposed
 * resources from `useGLTF`'s cache.
 */
export function disposeBodyModelScene(scene: Group): void {
  resolvedSceneNodes.delete(scene);
  scene.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose?.();
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
        ? [mesh.material]
        : [];
    for (const material of materials) {
      const withMaps = material as Material & Record<string, unknown>;
      for (const value of Object.values(withMaps)) {
        if (value && typeof value === 'object' && 'isTexture' in value) {
          (value as { dispose: () => void }).dispose?.();
        }
      }
      material.dispose?.();
    }
  });
}

type BodyModelLoaderProps = {
  url: string;
  onReady: (scene: Group, nodes: ResolvedBodyNode[]) => void;
  onError: (message: string) => void;
};

/** Suspends until the GLB is loaded; returns no renderable 3D objects itself. */
function BodyModelLoader({ url, onReady, onError }: BodyModelLoaderProps) {
  const gltf = useGLTF(url, true, true);

  useEffect(() => {
    try {
      if (!gltf?.scene) {
        throw new Error('GLB scene is empty');
      }
      const nodes = resolveSceneOnce(gltf.scene);
      onReady(gltf.scene, nodes);
    } catch (error) {
      onError(describeError(error));
    }
  }, [gltf, onReady, onError]);

  return null;
}

export function useBodyModel(url: string = BODY_MODEL_URL): UseBodyModelResult {
  const [state, setState] = useState<BodyModelLoadState>({ status: 'loading' });
  const [available, setAvailable] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });
    setAvailable(null);

    void checkBodyModelAvailability(url, attempt > 0).then((ok) => {
      if (cancelled) return;
      setAvailable(ok);
      if (!ok) {
        setState({
          status: 'error',
          error:
            'The detailed 3D body model is not available. Showing the simplified body map instead; your marker results and report remain usable.',
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [url, attempt]);

  const handleReady = useCallback((scene: Group, nodes: ResolvedBodyNode[]) => {
    setState({ status: 'ready', scene, nodes });
  }, []);

  const handleLoadError = useCallback(
    (message: string) => {
      clearBodyModelCache(url);
      setState({
        status: 'error',
        error: `Could not load the detailed 3D body model (${message}). Showing the simplified body map instead; your marker results and report remain usable.`,
      });
    },
    [url],
  );

  const preload = useCallback(() => preloadBodyModel(url), [url]);

  const retry = useCallback(() => {
    clearBodyModelCache(url);
    setAvailable(null);
    setAttempt((current) => current + 1);
  }, [url]);

  const loaderElement: ReactNode =
    available === true && state.status !== 'ready' && state.status !== 'error'
      ? createElement(BodyModelLoader, {
          url,
          onReady: handleReady,
          onError: handleLoadError,
        })
      : null;

  return {
    state,
    preload,
    retry,
    attempt,
    handleLoadError,
    loaderElement,
  };
}
