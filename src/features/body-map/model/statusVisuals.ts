/**
 * src/features/body-map/model/statusVisuals.ts
 *
 * Status visual tokens shared by 3D materials, callouts, and badges.
 * Every status carries a plain-language text label in addition to color so
 * status is never communicated by color alone.
 */

import type { BodyPartId, BodySystemStatus } from '../../../types/body';
import type {
  BodyLayerState,
  BodyLayerOpacity,
  BodyPartVisual,
  BodyVisualRole,
  NodeMaterialStyle,
  StatusVisualToken,
} from './bodyMapTypes';
import { DEFAULT_BODY_LAYER_OPACITY, DEFAULT_BODY_LAYER_STATE } from './bodyMapTypes';

export const STATUS_VISUALS: Record<BodySystemStatus, StatusVisualToken> = {
  good: {
    status: 'good',
    label: 'Good',
    badgeColor: 'teal',
    hex: '#2f9e44',
    emissiveHex: '#2f9e44',
    emissiveIntensity: 0.08,
    opacity: 0.95,
    pulse: false,
    emphasis: 'subtle',
  },
  borderline: {
    status: 'borderline',
    label: 'Borderline',
    badgeColor: 'yellow',
    hex: '#f59f00',
    emissiveHex: '#f59f00',
    emissiveIntensity: 0.18,
    opacity: 0.95,
    pulse: false,
    emphasis: 'medium',
  },
  needs_attention: {
    status: 'needs_attention',
    label: 'Needs attention',
    badgeColor: 'orange',
    hex: '#fd7e14',
    emissiveHex: '#fd7e14',
    emissiveIntensity: 0.3,
    opacity: 0.96,
    pulse: true,
    emphasis: 'medium',
  },
  concerning: {
    status: 'concerning',
    label: 'Concerning',
    badgeColor: 'red',
    hex: '#e03131',
    emissiveHex: '#e03131',
    emissiveIntensity: 0.42,
    opacity: 0.98,
    pulse: true,
    emphasis: 'high',
  },
  no_data: {
    status: 'no_data',
    label: 'No data',
    badgeColor: 'gray',
    hex: '#868e96',
    emissiveHex: '#495057',
    emissiveIntensity: 0,
    opacity: 0.85,
    pulse: false,
    emphasis: 'none',
  },
};

/** Base colors for structural/vascular roles before status tinting. */
export const ROLE_BASE_COLORS: Record<BodyVisualRole, string> = {
  organ: '#c9958e',
  artery: '#d64545',
  vein: '#4c7ed9',
  vessel: '#9c6b8d',
  skeleton: '#e9e5dc',
  shell: '#d9c7b8',
  other: '#868e96',
};

export function getStatusVisual(status: BodySystemStatus | undefined): StatusVisualToken {
  return STATUS_VISUALS[status ?? 'no_data'] ?? STATUS_VISUALS.no_data;
}

export function getStatusLabel(status: BodySystemStatus | undefined): string {
  return getStatusVisual(status).label;
}

export function getStatusBadgeColor(status: BodySystemStatus | undefined): string {
  return getStatusVisual(status).badgeColor;
}

export function getRoleBaseColor(role: BodyVisualRole): string {
  return ROLE_BASE_COLORS[role] ?? ROLE_BASE_COLORS.other;
}

/** Build a status visual for one body system (e.g. for badges/callouts). */
export function getBodyPartVisual(
  partId: BodyPartId,
  status: BodySystemStatus | undefined,
): BodyPartVisual {
  const token = getStatusVisual(status);
  return {
    partId,
    status: token.status,
    color: token.hex,
    badgeColor: token.badgeColor,
    label: token.label,
    emphasis: token.emphasis,
  };
}

/** Compute a deterministic material style for a resolved GLB node. */
export function getNodeMaterialStyle(options: {
  role: BodyVisualRole;
  status: BodySystemStatus | undefined;
  selected?: boolean;
  hovered?: boolean;
  reducedMotion?: boolean;
  layers?: BodyLayerState;
  opacity?: BodyLayerOpacity;
}): NodeMaterialStyle {
  const {
    role,
    status,
    selected = false,
    hovered = false,
    reducedMotion = true,
    layers = DEFAULT_BODY_LAYER_STATE,
    opacity = DEFAULT_BODY_LAYER_OPACITY,
  } = options;

  const token = getStatusVisual(status);
  const layer =
    role === 'artery' || role === 'vein' || role === 'vessel'
      ? 'vascular'
      : role === 'skeleton'
        ? 'skeleton'
        : role === 'shell'
          ? 'shell'
          : 'organs';

  const isVascular = layer === 'vascular';
  const statusTint = status && status !== 'no_data';
  const color = isVascular && !statusTint ? getRoleBaseColor(role) : token.hex;
  const emphasisBoost = selected ? 0.3 : hovered ? 0.15 : 0;
  const pulseActive = token.pulse && !reducedMotion && !selected;
  const emissiveIntensity = Math.min(
    0.9,
    token.emissiveIntensity + emphasisBoost + (pulseActive ? 0.06 : 0),
  );
  const layerOpacity = opacity[layer];
  const finalOpacity =
    layer === 'shell'
      ? layerOpacity
      : Math.min(1, layerOpacity * token.opacity);

  return {
    color,
    emissive: token.emissiveHex,
    emissiveIntensity,
    opacity: finalOpacity,
    transparent: finalOpacity < 1,
    roughness: role === 'shell' ? 0.72 : 0.48,
    metalness: 0.02,
    visible: layers[layer] ?? true,
    depthWrite: layer !== 'shell',
  };
}
