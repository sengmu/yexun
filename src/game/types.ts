export interface Vec2 {
  x: number;
  y: number;
}

export interface NodeDef {
  name: string;
  action: string;
  pos: Vec2;
  /** Vertical offset relative to the scene ground baseline at pos.x (undefined = elevated/tabletop prop) */
  groundOffset?: number;
}

/** [filename, targetH, hfrac, pivotFracY, yOffset] */
export type ObjArtSpec = readonly [string, number, number, number, number];

/** [filename, targetH, hfrac, pivotFracY] */
export type CharArtSpec = readonly [string, number, number, number];

export type Phase =
  | "title"
  | "opening"
  | "interlude"
  | "tutorial"
  | "explore"
  | "playing"
  | "failure"
  | "ending"
  | "epilogue";

export type ActiveSpirit = "acheng" | "azao";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function v2(x: number, y: number): Vec2 {
  return { x, y };
}

export function v2Add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function v2Sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function v2Dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function v2Lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function v2MoveToward(cur: Vec2, target: Vec2, maxDelta: number): Vec2 {
  const dx = target.x - cur.x;
  const dy = target.y - cur.y;
  const d = Math.hypot(dx, dy);
  if (d <= maxDelta || d === 0) return { x: target.x, y: target.y };
  const s = maxDelta / d;
  return { x: cur.x + dx * s, y: cur.y + dy * s };
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function moveToward(cur: number, target: number, maxDelta: number): number {
  if (Math.abs(target - cur) <= maxDelta) return target;
  return cur + Math.sign(target - cur) * maxDelta;
}

export function rectHasPoint(r: Rect, p: Vec2): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function rectGrow(r: Rect, amount: number): Rect {
  return {
    x: r.x - amount,
    y: r.y - amount,
    w: r.w + amount * 2,
    h: r.h + amount * 2,
  };
}

export function cloneNodes(src: Record<string, NodeDef>): Record<string, NodeDef> {
  const out: Record<string, NodeDef> = {};
  for (const k of Object.keys(src)) {
    const n = src[k];
    out[k] = {
      name: n.name,
      action: n.action,
      pos: { x: n.pos.x, y: n.pos.y },
      ...(n.groundOffset !== undefined ? { groundOffset: n.groundOffset } : {}),
    };
  }
  return out;
}

export function cloneGraph(src: Record<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const k of Object.keys(src)) {
    out[k] = [...src[k]];
  }
  return out;
}

export function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

export type BoolMap = Record<string, boolean>;
export type FlagsMap = Record<string, boolean | number | string>;
export type GraphMap = Record<string, string[]>;
export type NodeMap = Record<string, NodeDef>;

export const vec2 = v2;
export const dist = v2Dist;
export const growRect = rectGrow;
export const moveTowardVec = v2MoveToward;

export function stringHash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
