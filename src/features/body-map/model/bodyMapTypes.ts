/**
 * src/features/body-map/model/bodyMapTypes.ts
 *
 * Shared types for the realistic body map: GLB node mapping, layer state,
 * status visual tokens, and loader state. Kept free of React/DOM rendering
 * and Web Worker dependencies.
 */

import type { ReactNode } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { Group, Mesh, Object3D } from 'three';
import type { BodyPartId, BodySystemStatus } from '../../../types/body';
import type { SystemAnalysis } from '../../../types/analysis';

/** The only 6 system ids the app supports (shared contract). */
export type SupportedBodyPartId = BodyPartId;

export type BodyVisualRole =
  | 'organ'
  | 'artery'
  | 'vein'
  | 'vessel'      // generic vessel when artery/vein unknown
  | 'skeleton'
  | 'shell'       // skin/body shell
  | 'other';

export type BodyLayerId = 'shell' | 'skeleton' | 'organs' | 'vascular' | 'labels';

export type BodyLayerState = {
  shell: boolean;
  skeleton: boolean;
  organs: boolean;
  vascular: boolean;
  labels: boolean;
};

export type BodyLayerOpacity = {
  shell: number;      // 0..1 (e.g. 0.18 default for semi-transparent shell)
  skeleton: number;
  organs: number;
  vascular: number;
};

export const DEFAULT_BODY_LAYER_STATE: BodyLayerState = {
  shell: true,
  skeleton: true,
  organs: true,
  vascular: true,
  labels: true,
};

export const DEFAULT_BODY_LAYER_OPACITY: BodyLayerOpacity = {
  shell: 0.18,
  skeleton: 0.85,
  organs: 0.95,
  vascular: 0.9,
};

/** One GLB node (or node pattern) mapped to app semantics. */
export type BodyNodeMapEntry = {
  /** Exact GLB node name, or prefix/pattern token used by matcher. */
  pattern: string;
  match: 'exact' | 'prefix' | 'includes' | 'regex';
  partId: SupportedBodyPartId | null; // null for non-selectable structural nodes
  role: BodyVisualRole;
  layer: Exclude<BodyLayerId, 'labels'>;
  /** Optional side/specificity for kidneys etc. */
  side?: 'left' | 'right' | 'midline' | 'unknown';
  /** Higher wins when multiple rules match. */
  priority?: number;
  /** Marks node as the camera focus anchor for its part. */
  focusAnchor?: boolean;
};

export type ResolvedBodyNode = {
  node: Object3D;
  mesh?: Mesh;
  name: string;
  partId: SupportedBodyPartId | null;
  role: BodyVisualRole;
  layer: Exclude<BodyLayerId, 'labels'>;
  side?: 'left' | 'right' | 'midline' | 'unknown';
  focusAnchor?: boolean;
  /** The map rule that resolved this node (useful for debugging asset naming). */
  sourcePattern?: string;
};

export type BodyPartVisual = {
  partId: SupportedBodyPartId;
  status: BodySystemStatus;
  color: string;          // hex/css color for material tint/emissive
  badgeColor: string;     // Mantine color token
  label: string;          // plain-language status label (never color-only)
  emphasis: 'none' | 'subtle' | 'medium' | 'high';
};

export type BodyModelLoadState =
  | { status: 'idle' | 'loading' }
  | { status: 'ready'; scene: Group; nodes: ResolvedBodyNode[] }
  | { status: 'error'; error: string };

export type UseBodyModelResult = {
  state: BodyModelLoadState;
  /** Preload for route/step entry. Safe to call multiple times. */
  preload: () => void;
  /** Clear cached probe/GLTF entry and try loading again. */
  retry: () => void;
  /** Increments on retry so load error boundaries can reset. */
  attempt: number;
  /** Report a load error thrown by the R3F Suspense/error boundary. */
  handleLoadError: (message: string) => void;
  /** Mount inside the R3F <Canvas> (within Suspense) to load the GLB. */
  loaderElement: ReactNode;
};

export type RealisticBodyModelProps = {
  scene: Group;
  nodes: ResolvedBodyNode[];
  systems: SystemAnalysis[];
  selectedPartId: SupportedBodyPartId | null;
  hoveredPartId: SupportedBodyPartId | null;
  onHoverPart: (id: SupportedBodyPartId | null) => void;
  onSelectPart: (id: SupportedBodyPartId) => void;
  layers: BodyLayerState;
  opacity: BodyLayerOpacity;
  reducedMotion: boolean;
  /** Optional: show only abnormal parts (Task 5 control; harmless in Task 3). */
  abnormalOnly?: boolean;
};

export type BodyPartHitTargetProps = {
  nodes: ResolvedBodyNode[];
  selectedPartId: SupportedBodyPartId | null;
  hoveredPartId: SupportedBodyPartId | null;
  onHoverPart: (id: SupportedBodyPartId | null) => void;
  onSelectPart: (id: SupportedBodyPartId) => void;
};

export type BodyHitEvent = ThreeEvent<PointerEvent> & { stopPropagation: () => void };

export type StatusVisualToken = {
  status: BodySystemStatus;
  label: string;          // "Good", "Borderline", "Needs attention", "Concerning", "No data"
  badgeColor: string;     // Mantine: teal/yellow/orange/red/gray
  hex: string;            // material base tint
  emissiveHex: string;    // selected/abnormal glow tint
  emissiveIntensity: number;
  opacity: number;
  pulse: boolean;         // only when reducedMotion is false and status is abnormal
  emphasis: BodyPartVisual['emphasis'];
};

export type NodeMaterialStyle = {
  color: string;
  emissive: string;
  emissiveIntensity: number;
  opacity: number;
  transparent: boolean;
  roughness: number;
  metalness: number;
  visible: boolean;
  depthWrite: boolean;
};
