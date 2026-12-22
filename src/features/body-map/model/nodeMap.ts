/**
 * src/features/body-map/model/nodeMap.ts
 *
 * Deterministic mapping from GLB node names to app body-system ids and visual
 * roles. The explicit BODY_NODE_MAP table is authoritative; unknown nodes fail
 * safe as non-selectable structural nodes rather than guessing organ ownership.
 */

import type { Group, Mesh, Object3D } from 'three';
import type { BodyPartId } from '../../../types/body';
import type { BodyNodeMapEntry, ResolvedBodyNode } from './bodyMapTypes';

export const BODY_NODE_MAP: BodyNodeMapEntry[] = [
  // Organs (selectable)
  { pattern: 'organ_heart', match: 'prefix', partId: 'heart', role: 'organ', layer: 'organs', focusAnchor: true, priority: 100 },
  { pattern: 'organ_liver', match: 'prefix', partId: 'liver', role: 'organ', layer: 'organs', focusAnchor: true, priority: 100 },
  { pattern: 'organ_kidney_left', match: 'prefix', partId: 'kidneys', role: 'organ', layer: 'organs', side: 'left', priority: 110 },
  { pattern: 'organ_kidney_right', match: 'prefix', partId: 'kidneys', role: 'organ', layer: 'organs', side: 'right', priority: 110 },
  { pattern: 'organ_kidney', match: 'prefix', partId: 'kidneys', role: 'organ', layer: 'organs', focusAnchor: true, priority: 100 },
  { pattern: 'organ_thyroid', match: 'prefix', partId: 'thyroid', role: 'organ', layer: 'organs', focusAnchor: true, priority: 100 },

  // Metabolic proxy (educational region, not a disease location)
  { pattern: 'organ_pancreas', match: 'prefix', partId: 'metabolic', role: 'organ', layer: 'organs', focusAnchor: true, priority: 100 },
  { pattern: 'organ_stomach', match: 'prefix', partId: 'metabolic', role: 'organ', layer: 'organs', priority: 90 },
  { pattern: 'organ_intestine', match: 'prefix', partId: 'metabolic', role: 'organ', layer: 'organs', priority: 90 },
  { pattern: 'organ_gut', match: 'prefix', partId: 'metabolic', role: 'organ', layer: 'organs', priority: 90 },

  // Vascular (selectable as the blood system; arteries and veins keep distinct roles)
  { pattern: 'pulmonary_artery', match: 'includes', partId: 'blood', role: 'artery', layer: 'vascular', priority: 90 },
  { pattern: 'pulmonary_vein', match: 'includes', partId: 'blood', role: 'vein', layer: 'vascular', priority: 90 },
  { pattern: 'vena_cava', match: 'includes', partId: 'blood', role: 'vein', layer: 'vascular', priority: 85 },
  { pattern: 'aorta', match: 'includes', partId: 'blood', role: 'artery', layer: 'vascular', priority: 85 },
  { pattern: 'artery', match: 'includes', partId: 'blood', role: 'artery', layer: 'vascular', priority: 82 },
  { pattern: 'vein', match: 'includes', partId: 'blood', role: 'vein', layer: 'vascular', priority: 82 },
  { pattern: 'vascular_blood', match: 'includes', partId: 'blood', role: 'vessel', layer: 'vascular', priority: 70 },
  { pattern: 'vascular', match: 'prefix', partId: 'blood', role: 'vessel', layer: 'vascular', focusAnchor: true, priority: 60 },

  // Non-selectable structure
  { pattern: 'skeleton', match: 'prefix', partId: null, role: 'skeleton', layer: 'skeleton', priority: 50 },
  { pattern: 'bone', match: 'prefix', partId: null, role: 'skeleton', layer: 'skeleton', priority: 50 },
  { pattern: 'shell', match: 'prefix', partId: null, role: 'shell', layer: 'shell', priority: 50 },
  { pattern: 'skin', match: 'prefix', partId: null, role: 'shell', layer: 'shell', priority: 50 },
];

const CANONICAL_PART_IDS: readonly BodyPartId[] = [
  'heart',
  'liver',
  'kidneys',
  'thyroid',
  'blood',
  'metabolic',
];

const MATCH_PRECEDENCE: Record<BodyNodeMapEntry['match'], number> = {
  exact: 4,
  prefix: 3,
  includes: 2,
  regex: 1,
};

const warnedMissingParts = new Set<string>();

/** Lowercase, trim, and normalize separators before matching. */
export function normalizeNodeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s\-.]+/g, '_')
    .replace(/_+/g, '_');
}

export function matchNodeToEntry(nodeName: string, entry: BodyNodeMapEntry): boolean {
  const normalized = normalizeNodeName(nodeName);
  const pattern = normalizeNodeName(entry.pattern);
  if (!normalized || !pattern) return false;

  switch (entry.match) {
    case 'exact':
      return normalized === pattern;
    case 'prefix':
      return normalized.startsWith(pattern);
    case 'includes':
      return normalized.includes(pattern);
    case 'regex':
      try {
        return new RegExp(entry.pattern, 'i').test(nodeName);
      } catch {
        return false;
      }
    default:
      return false;
  }
}

/** Lower value = better match: precedence, then priority, then pattern length. */
function compareEntries(a: BodyNodeMapEntry, b: BodyNodeMapEntry): number {
  const byPrecedence = MATCH_PRECEDENCE[b.match] - MATCH_PRECEDENCE[a.match];
  if (byPrecedence !== 0) return byPrecedence;
  const byPriority = (b.priority ?? 0) - (a.priority ?? 0);
  if (byPriority !== 0) return byPriority;
  return normalizeNodeName(b.pattern).length - normalizeNodeName(a.pattern).length;
}

function findBestEntryForName(nodeName: string): BodyNodeMapEntry | null {
  let best: BodyNodeMapEntry | null = null;
  for (const entry of BODY_NODE_MAP) {
    if (!matchNodeToEntry(nodeName, entry)) continue;
    if (!best || compareEntries(entry, best) < 0) {
      best = entry;
    }
  }
  return best;
}

function isHelperNode(node: Object3D): boolean {
  const candidate = node as Object3D & { isCamera?: boolean; isLight?: boolean };
  if (candidate.isCamera || candidate.isLight) return true;
  return /(^__|helper|gizmo|collider)/i.test(node.name);
}

function isMesh(node: Object3D): node is Mesh {
  return (node as Mesh).isMesh === true;
}

function isGroup(node: Object3D): node is Group {
  return (node as Group).isGroup === true;
}

function tagUserData(resolved: ResolvedBodyNode): void {
  const target = resolved.mesh ?? resolved.node;
  target.userData = {
    ...target.userData,
    bodyPartId: resolved.partId,
    bodyRole: resolved.role,
    bodyLayer: resolved.layer,
    bodySide: resolved.side,
    bodyFocusAnchor: resolved.focusAnchor,
    bodyMatchedPattern: resolved.sourcePattern,
  };
}

/**
 * Resolve a single GLB node (and its ancestors up to `root`) against the
 * authoritative map. Returns null for helper/camera/light nodes. Unmatched
 * renderable nodes resolve to a non-selectable `other` node.
 */
export function resolveNode(node: Object3D, root?: Object3D): ResolvedBodyNode | null {
  if (isHelperNode(node)) return null;
  if (!isMesh(node) && !isGroup(node)) return null;

  let best: BodyNodeMapEntry | null = null;
  let current: Object3D | null = node;

  while (current && current !== root) {
    if (!isHelperNode(current)) {
      const candidate = findBestEntryForName(current.name);
      if (candidate && (!best || compareEntries(candidate, best) < 0)) {
        best = candidate;
      }
    }
    current = current.parent;
  }

  const resolved: ResolvedBodyNode = {
    node,
    mesh: isMesh(node) ? node : undefined,
    name: node.name,
    partId: best?.partId ?? null,
    role: best?.role ?? 'other',
    layer: best?.layer ?? 'organs',
    side: best?.side,
    focusAnchor: best?.focusAnchor ?? false,
    sourcePattern: best?.pattern,
  };
  tagUserData(resolved);
  return resolved;
}

/** Traverse a GLB scene once and resolve all renderable mesh nodes. */
export function collectMappedNodes(root: Object3D): ResolvedBodyNode[] {
  const resolved: ResolvedBodyNode[] = [];

  root.traverse((obj) => {
    if (obj === root || !isMesh(obj) || isHelperNode(obj)) return;
    const node = resolveNode(obj, root);
    if (node) resolved.push(node);
  });

  // Keep exactly one focus anchor per body part; fall back to the first node.
  const anchoredParts = new Set<BodyPartId>();
  for (const node of resolved) {
    if (!node.partId) continue;
    if (node.focusAnchor && !anchoredParts.has(node.partId)) {
      anchoredParts.add(node.partId);
    } else {
      node.focusAnchor = false;
    }
  }
  for (const node of resolved) {
    if (node.partId && !anchoredParts.has(node.partId)) {
      node.focusAnchor = true;
      anchoredParts.add(node.partId);
    }
  }
  for (const node of resolved) {
    tagUserData(node);
  }

  if (import.meta.env.DEV) {
    const presentParts = new Set(
      resolved.map((node) => node.partId).filter((id): id is BodyPartId => id !== null),
    );
    for (const partId of CANONICAL_PART_IDS) {
      if (!presentParts.has(partId) && !warnedMissingParts.has(partId)) {
        warnedMissingParts.add(partId);
        console.warn(
          `[body-map] No GLB nodes mapped to "${partId}". Check node names against BODY_NODE_MAP.`,
        );
      }
    }
  }

  return resolved;
}

export function getNodesForPart(
  nodes: ResolvedBodyNode[],
  partId: BodyPartId,
): ResolvedBodyNode[] {
  return nodes.filter((node) => node.partId === partId);
}

export function getPartFocusAnchor(
  nodes: ResolvedBodyNode[],
  partId: BodyPartId,
): Object3D | null {
  const partNodes = getNodesForPart(nodes, partId);
  const anchor = partNodes.find((node) => node.focusAnchor) ?? partNodes[0];
  return anchor?.node ?? null;
}
