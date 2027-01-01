import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { tn } from './i18n'
import { FH, innerRect, type Bounds, type Furn, type Op, type Plan, type Room, type Wall } from './archlang'

export type Mode = 'building' | 'floor'
export interface Part { type: 'room' | 'furniture' | 'door' | 'window' | 'wall'; name: string; info: string; room?: string }
export interface Events { onHover?: (i: number | null) => void; onPick?: (i: number) => void; onPart?: (p: Part | null) => void }
export type Viewer = ReturnType<typeof createViewer>

const SL = 0.2 // slab thickness; floor surface sits at +SL above the level base
const PI = Math.PI

/** Plan-unit aware number formatting (all geometry is stored in metres). */
export const num = (v: number, u: string) => (u === 'mm' ? String(Math.round(v * 1000)) : u === 'cm' ? String(+(v * 100).toFixed(1)) : v.toFixed(2))
export const fmt = (v: number, u: string) => `${num(v, u)} ${u}`

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o })
const mk = () => ({
  ext: std('#ece6dc'), part: std('#f8f6f2'), slab: std('#9d9c98', { roughness: 0.95 }),
  frame: std('#242a33', { roughness: 0.4, metalness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: '#8cc8ea', transparent: true, opacity: 0.3, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.5, side: THREE.DoubleSide, depthWrite: false }),
  door: std('#a87548', { roughness: 0.55 }), metal: std('#8b929b', { roughness: 0.35, metalness: 0.7 }),
  wood: std('#c8a27a', { roughness: 0.6 }), tile: std('#d6dde3', { roughness: 0.25 }), stone: std('#b9b3a8', { roughness: 0.8 }), asphalt: std('#34373d', { roughness: 1 }),
  white: std('#f3f3f1'), dark: std('#252830'), sofa: std('#5b7a8e'), fab: std('#e8dfcf'), rug: std('#b4675a'),
  edge: new THREE.LineBasicMaterial({ color: '#58c4ff', transparent: true, opacity: 0.55 }),
  dim: new THREE.LineBasicMaterial({ color: '#fbbf24' }),
  grid: new THREE.LineBasicMaterial({ color: '#3b82f6', transparent: true, opacity: 0.22 }),
})
type M = ReturnType<typeof mk>

const UNIT = new THREE.BoxGeometry(1, 1, 1)
const box = (g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, mt: THREE.Material) => {
  const k = new THREE.Mesh(UNIT, mt); k.scale.set(w, h, d)
  k.position.set(x, y + h / 2, z); k.castShadow = k.receiveShadow = true; g.add(k); return k
}

/** Text lying flat on the floor/wall top, rotated along `ang` (kept upright for reading). */
function flat(text: string, h: number, color: string, ang = 0) {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, S = 72
  const F = `600 ${S * 0.55}px "IBM Plex Sans", system-ui, sans-serif`
  x.font = F; c.width = Math.ceil(x.measureText(text).width + S * 0.7); c.height = S
  x.font = F; x.fillStyle = 'rgba(10,16,28,.8)'; x.beginPath(); x.roundRect(0, 0, c.width, S, S / 2); x.fill()
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, S / 2 + 2)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  const m = new THREE.Mesh(new THREE.PlaneGeometry((h * c.width) / S, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }))
  m.rotation.x = -PI / 2; m.userData.noPick = true; m.renderOrder = 5
  const g = new THREE.Group(); g.add(m)
  let a = Math.atan2(Math.sin(ang), Math.cos(ang)); if (Math.abs(a) > PI / 2 + 1e-6) a += PI
  g.rotation.y = -a; return g
}

const kindOf = (r: Room) => {
  const t = `${r.label} ${r.uses.join(' ')}`.toLowerCase()
  return /park|aisle|garage/.test(t) ? 'asphalt' : /bath|wc|toilet/.test(t) ? 'tile' : /bed|living|kitchen/.test(t) ? 'wood' : 'stone'
}

function fixture(b: THREE.Group, w: Wall, o: Op, m: M) {
  const c = o.c, W = o.w, H = o.h, y = o.sill, f = 0.05, d = Math.min(w.t * 0.75, 0.14)
  const bar = (ww: number, hh: number, x: number, yy: number) => box(b, ww, hh, d, x, yy, 0, m.frame)
  if (o.kind === 'window') {
    bar(W, f, c, y); bar(W, f, c, y + H - f); bar(f, H, c - W / 2 + f / 2, y); bar(f, H, c + W / 2 - f / 2, y)
    const n = Math.max(1, Math.round(W / 1.2)); for (let i = 1; i < n; i++) bar(0.03, H, c - W / 2 + (W * i) / n, y)
    box(b, W - f * 2, H - f * 2, 0.02, c, y + f, 0, m.glass)
    box(b, W + 0.08, 0.04, w.t + 0.1, c, y - 0.04, 0, m.white) // sill
  } else if (o.style === 'sliding') {
    box(b, W, H, 0.06, c, y, 0, m.metal)
    for (let i = 1; i < 7; i++) box(b, W, 0.012, 0.07, c, y + (H * i) / 7, 0, m.dark)
  } else {
    bar(f, H, c - W / 2 + f / 2, y); bar(f, H, c + W / 2 - f / 2, y); bar(W, f, c, y + H - f)
    box(b, W - f * 2, H - f, 0.04, c, y, 0, m.door); box(b, 0.12, 0.03, 0.08, c + W / 2 - 0.12, y + 1, 0, m.metal)
  }
}

function furn(f: Furn, m: M) {
  const g = new THREE.Group(); g.position.set(f.x + f.w / 2, SL, f.y + f.d / 2)
  const { w, d, h } = f, b = (ww: number, hh: number, dd: number, x: number, y: number, z: number, mt: THREE.Material) => box(g, ww, hh, dd, x, y, z, mt)
  switch (f.kind) {
    case 'bed':
      b(w, 0.3, d, 0, 0, 0, m.wood); b(w - 0.08, 0.2, d - 0.1, 0, 0.3, 0.04, m.fab); b(w, 0.8, 0.06, 0, 0, -d / 2 + 0.03, m.wood)
      b(w * 0.4, 0.12, 0.35, -w * 0.23, 0.5, -d / 2 + 0.3, m.white); b(w * 0.4, 0.12, 0.35, w * 0.23, 0.5, -d / 2 + 0.3, m.white); break
    case 'sofa':
      b(w, 0.4, d, 0, 0, 0, m.sofa)
      if (d > w) b(0.2, 0.4, d, -w / 2 + 0.1, 0.4, 0, m.sofa); else b(w, 0.4, 0.2, 0, 0.4, d / 2 - 0.1, m.sofa); break
    case 'table':
      b(w, 0.05, d, 0, 0.7, 0, m.wood)
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(0.06, 0.7, 0.06, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), m.dark); break
    case 'elevator': b(w, h, d, 0, 0, 0, m.metal); b(w * 0.5, 2.1, 0.02, 0, 0, d / 2 + 0.005, m.dark); break
    case 'wc': b(w, 0.25, d * 0.6, 0, 0, d * 0.2, m.white); b(w, 0.4, d * 0.25, 0, 0, -d * 0.375, m.white); break
    case 'shower':
      b(w, 0.06, d, 0, 0, 0, m.white); b(w, 2, 0.02, 0, 0.06, d / 2 - 0.01, m.glass); b(0.02, 2, d, w / 2 - 0.01, 0.06, 0, m.glass); break
    case 'basin': b(0.15, 0.7, 0.15, 0, 0, -d / 4, m.white); b(w, 0.15, d, 0, 0.7, 0, m.white); break
    case 'stove': b(w, 0.9, d, 0, 0, 0, m.metal); for (const s of [-1, 1]) for (const t of [-1, 1]) b(0.15, 0.01, 0.15, s * 0.14, 0.9, t * 0.14, m.dark); break
    case 'kitchen_sink': b(w, 0.9, d, 0, 0, 0, m.white); b(w * 0.55, 0.02, d * 0.6, 0, 0.9, 0, m.metal); break
    case 'counter': b(w, 0.86, d, 0, 0, 0, m.white); b(w, 0.04, d, 0, 0.86, 0, m.dark); break
    case 'fridge': b(w, h, d, 0, 0, 0, m.metal); b(w, 0.01, d + 0.01, 0, h * 0.62, 0, m.dark); break
    case 'robe':
      b(w, h, d, 0, 0, 0, m.wood); for (let i = 1; i < 3; i++) b(0.01, h, d + 0.01, -w / 2 + (w * i) / 3, 0, 0, m.dark); break
    case 'rug': b(w, 0.02, d, 0, 0, 0, m.rug); break
    default: b(w, h, d, 0, 0, 0, m.stone)
  }
  return g
}

// Alternating stairs: one flight per storey, switching halves, with a turning landing at both ends.
const RISERS = 9 // per flight: two flights = 18 risers of 167 mm per 3 m storey
const stairsOf = (p?: Plan) => p?.furn.filter(f => f.kind === 'stairs') ?? []
const planAt = (plans: Plan[], level: number) => plans.find(p => p.level === level && stairsOf(p).length)

const roomAt = (p: Plan, f: Furn) => p.rooms.find(r => f.x + f.w / 2 >= r.x && f.x + f.w / 2 <= r.x + r.w && f.y + f.d / 2 >= r.y && f.y + f.d / 2 <= r.y + r.d)

/** Doors on the stair room walls: extent along the run axis (lo, hi) and position across it (v). */
function stairDoors(p: Plan, f: Furn, alongY: boolean) {
  const r = roomAt(p, f), out: { lo: number; hi: number; v: number }[] = []
  if (!r) return out
  for (const w of p.walls) for (const s of w.segs) for (const o of s.ops) {
    if (o.kind !== 'door') continue
    const dx = (s.b.x - s.a.x) / s.len, dy = (s.b.y - s.a.y) / s.len
    const x = s.a.x + dx * o.c, y = s.a.y + dy * o.c
    if (x < r.x - 0.01 || x > r.x + r.w + 0.01 || y < r.y - 0.01 || y > r.y + r.d + 0.01) continue
    const u = alongY ? y : x, half = (Math.abs(alongY ? dy : dx) * o.w) / 2
    out.push({ lo: u - half, hi: u + half, v: alongY ? x : y })
  }
  return out
}

/** Shared by all floors so flights stack. d = distance from the door end of the room. */
function layout(p: Plan, f: Furn, plans: Plan[]) {
  const room = roomAt(p, f)
  const R = room ? innerRect(p, room) : { x0: f.x, y0: f.y, x1: f.x + f.w, y1: f.y + f.d }
  const alongY = R.y1 - R.y0 >= R.x1 - R.x0
  const [u0, u1, v0, v1] = alongY ? [R.y0, R.y1, R.x0, R.x1] : [R.x0, R.x1, R.y0, R.y1]
  const doors = plans.flatMap(q => stairsOf(q).flatMap(s => stairDoors(q, s, alongY)))
  const avg = (k: 'lo' | 'v', none: number) => (doors.length ? doors.reduce((a, d) => a + d[k], 0) / doors.length : none)
  const flip = avg('lo', u0) > (u0 + u1) / 2, doorLow = avg('v', v0) < (v0 + v1) / 2
  const len = u1 - u0, mid = Math.min(1, len * 0.3)
  const reach = Math.max(0.9, ...doors.map(d => (flip ? u1 - d.lo : d.hi - u0) + 0.05))
  const front = Math.min(reach, len - mid - 1.2) // floor landing covers the doors
  const run = len - front - mid, fw = Math.min(mid, (v1 - v0 - 0.1) / 2)
  const pt = (d: number, v: number, y: number) => {
    const u = flip ? u1 - d : u0 + d
    return alongY ? new THREE.Vector3(v, y, u) : new THREE.Vector3(u, y, v)
  }
  return { len, front, run, v0, v1, fw, doorLow, alongY, pt }
}

/** Openings to cut in this floor so the flight from below can arrive. */
function stairHoles(p: Plan, plans: Plan[]): Bounds[] {
  const below = planAt(plans, p.level - 1)
  return stairsOf(below).map(f => {
    const L = layout(below!, f, plans), a = L.pt(L.front, L.v0, 0), b = L.pt(L.len, L.v1, 0)
    return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.z, b.z), y1: Math.max(a.z, b.z) }
  })
}

/** Rectangle minus holes, as a list of smaller rectangles. */
function subtract(outer: Bounds, holes: Bounds[]): Bounds[] {
  return holes.reduce((rects, h) => rects.flatMap(a => {
    const x0 = Math.max(a.x0, h.x0), x1 = Math.min(a.x1, h.x1), y0 = Math.max(a.y0, h.y0), y1 = Math.min(a.y1, h.y1)
    if (x0 >= x1 || y0 >= y1) return [a]
    return [
      { x0: a.x0, y0: a.y0, x1: a.x1, y1: y0 }, { x0: a.x0, y0: y1, x1: a.x1, y1: a.y1 },
      { x0: a.x0, y0, x1: x0, y1 }, { x0: x1, y0, x1: a.x1, y1 },
    ].filter(r => r.x1 - r.x0 > 1e-3 && r.y1 - r.y0 > 1e-3)
  }), [outer])
}

/** Handrail from a to b (points at walking surface) with posts. */
function rail(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, mt: THREE.Material) {
  const H = 0.95, dir = b.clone().sub(a), mid = a.clone().lerp(b, 0.5)
  const bar = box(g, 0.05, 0.05, dir.length(), mid.x, mid.y + H, mid.z, mt)
  bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize())
  for (let i = 0; i <= 4; i++) { const q = a.clone().lerp(b, i / 4); box(g, 0.04, H, 0.04, q.x, q.y, q.z, mt) }
}

function planter(g: THREE.Group, at: THREE.Vector3, alongY: boolean, pot: THREE.Material) {
  const P = new THREE.Group(); P.position.copy(at); P.rotation.y = alongY ? 0 : PI / 2; g.add(P)
  const leaf = std('#4d8b55'), blooms = ['#e86a92', '#f4c542', '#f1f1ee'].map(c => std(c))
  box(P, 0.9, 0.35, 0.35, 0, 0, 0, pot)
  const ball = (r: number, x: number, y: number, z: number, mt: THREE.Material) => {
    const k = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mt); k.position.set(x, y, z); k.castShadow = true; P.add(k)
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.34 + i * 0.17
    ball(0.13, x, 0.42, 0, leaf); ball(0.05, x, 0.56, i % 2 ? 0.05 : -0.05, blooms[i % 3])
  }
}

function buildStairs(g: THREE.Group, p: Plan, plans: Plan[], m: M) {
  const above = planAt(plans, p.level + 1), below = planAt(plans, p.level - 1)

  const rise = FH / (RISERS * 2), half = SL + FH / 2

  if (above) for (const f of stairsOf(p)) {
    const L = layout(p, f, plans), t = L.run / (RISERS - 1), end = L.front + L.run
    const lowIn = L.v0 + L.fw, highIn = L.v1 - L.fw
    const slab = (d0: number, d1: number, va: number, vb: number, ya: number, yb: number, mt: THREE.Material) => {
      const a = L.pt(d0, va, ya), b = L.pt(d1, vb, yb)
      box(g, Math.abs(a.x - b.x), yb - ya, Math.abs(a.z - b.z), (a.x + b.x) / 2, ya, (a.z + b.z) / 2, mt)
    }
    const step = (d0: number, va: number, vb: number, top: number) => {
      slab(d0, d0 + t, va, vb, Math.max(SL, top - rise - 0.12), top - 0.03, m.stone)
      slab(d0, d0 + t, va, vb, top - 0.03, top, m.white)
    }
    for (let i = 1; i < RISERS; i++) {
      step(L.front + (i - 1) * t, highIn, L.v1, SL + i * rise) // flight 1: away from the door
      step(end - i * t, L.v0, lowIn, half + i * rise) // flight 2: back to the next floor
    }
    slab(end, L.len, L.v0, L.v1, half - 0.16, half, m.stone) // mid-landing for turning
    rail(g, L.pt(L.front, highIn, SL + rise), L.pt(end, highIn, half), m.metal)
    rail(g, L.pt(end, lowIn, half + rise), L.pt(L.front, lowIn, SL + FH), m.metal)
    rail(g, L.pt(end, lowIn, half), L.pt(end, highIn, half), m.metal)
  }

  // guard rail at the edge of the stairwell
  if (below) for (const f of stairsOf(below)) {
    const L = layout(below, f, plans)
    rail(g, L.pt(L.front, L.v0 + L.fw, SL), L.pt(L.front, above ? L.v1 - L.fw : L.v1, SL), m.metal)
  }

  // flowers: under the mid-landing on the first floor, landing corner away from the door on the last
  if (!above !== !below) for (const f of stairsOf(p)) {
    const L = layout(p, f, plans)
    const low = above ? L.doorLow : !L.doorLow
    planter(g, L.pt(above ? L.len - 0.25 : 0.25, low ? L.v0 + 0.5 : L.v1 - 0.5, SL), L.alongY, m.wood)
  }
}

/** Bake all static parts sharing a material into one object: far fewer draw calls. */
function merge(root: THREE.Group) {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert()
  const sets = new Map<string, (THREE.Mesh | THREE.LineSegments)[]>()
  root.traverse(o => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments) || o.userData.noPick) return
    const key = `${o.type}:${(o.material as THREE.Material).uuid}:${o.castShadow}`
    const list = sets.get(key)
    if (list) list.push(o); else sets.set(key, [o])
  })
  sets.forEach(list => {
    const parts = list.map(o => o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)))
    const geo = mergeGeometries(parts)
    parts.forEach(g => g.dispose())
    if (!geo) return
    const first = list[0], mt = first.material as THREE.Material
    const n = first instanceof THREE.Mesh ? new THREE.Mesh(geo, mt) : new THREE.LineSegments(geo, mt)
    n.castShadow = first.castShadow; n.receiveShadow = first.receiveShadow
    list.forEach(o => { o.removeFromParent(); o.geometry.dispose() })
    root.add(n)
  })
}

const mkSite = () => ({
  apron: std('#8d8a80'), walk: std('#c9c4b8'), drive: std('#6f716f'), road: std('#2b2f36'), mark: std('#e8e4d8'),
  trunk: std('#6b4a34'), leaf: std('#3f7a4a', { flatShading: true }), leaf2: std('#5d9457', { flatShading: true }),
  bloom: std('#e58a9f', { flatShading: true }), pole: std('#20252d', { metalness: 0.6, roughness: 0.4 }),
  lamp: std('#fff1c4', { emissive: '#ffd27a', emissiveIntensity: 1.6 }),
})
type SiteMats = ReturnType<typeof mkSite>

/** Garden, paths, sidewalk and street around the ground floor. The side with the most door width faces the street. */
function landscape(p: Plan, m: SiteMats) {
  const { x0, y0, x1, y1 } = p.bounds, cx = (x0 + x1) / 2, cz = (y0 + y1) / 2
  const doors: { x: number; z: number; w: number; car: boolean; side: number }[] = [], score = [0, 0, 0, 0]
  for (const wl of p.walls) if (wl.kind === 'exterior') for (const s of wl.segs) for (const o of s.ops) {
    if (o.kind !== 'door') continue
    const x = s.a.x + ((s.b.x - s.a.x) * o.c) / s.len, z = s.a.y + ((s.b.y - s.a.y) * o.c) / s.len
    const gap = [y1 - z, x1 - x, z - y0, x - x0], side = gap.indexOf(Math.min(...gap))
    doors.push({ x, z, w: o.w, car: o.style === 'sliding', side }); score[side] += o.w
  }
  const front = score.indexOf(Math.max(...score)), a = (front * PI) / 2
  const hw = (front % 2 ? y1 - y0 : x1 - x0) / 2, hd = (front % 2 ? x1 - x0 : y1 - y0) / 2
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = a
  const flat = (w: number, h: number, d: number, x: number, z: number, mt: THREE.Material) => box(g, w, h, d, x, 0, z, mt)
  const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, mt: THREE.Material) => {
    const k = new THREE.Mesh(geo, mt); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k)
  }
  const ball = (r: number, x: number, y: number, z: number, mt: THREE.Material) => add(new THREE.SphereGeometry(r, 7, 5), x, y, z, mt)
  const tree = (x: number, z: number, s: number) => {
    add(new THREE.CylinderGeometry(0.09 * s, 0.14 * s, 1.4 * s, 6), x, 0.7 * s, z, m.trunk)
    ball(0.85 * s, x, 1.9 * s, z, m.leaf); ball(0.6 * s, x + 0.35 * s, 2.45 * s, z - 0.15 * s, m.leaf2); ball(0.5 * s, x - 0.45 * s, 2.2 * s, z + 0.25 * s, m.leaf2)
  }
  const long = hw * 2 + 24

  flat(hw * 2 + 1.2, 0.012, hd * 2 + 1.2, 0, 0, m.apron)
  for (const d of doors) if (d.side === front) {
    const lx = (d.x - cx) * Math.cos(a) - (d.z - cz) * Math.sin(a)
    flat(d.w + 0.15, d.car ? 0.028 : 0.034, 3, lx, hd + 1.5, d.car ? m.drive : m.walk)
  }
  flat(long, 0.05, 2, 0, hd + 4, m.walk)
  flat(long, 0.1, 0.15, 0, hd + 5.08, m.apron) // curb
  flat(long, 0.02, 6, 0, hd + 8.15, m.road)
  for (let x = -long / 2 + 1; x < long / 2 - 1; x += 2.4) flat(1.2, 0.025, 0.12, x, hd + 8.15, m.mark)

  for (let x = -hw - 1; x <= hw + 1; x += 3) tree(x, -hd - 2.4, 1 + 0.15 * Math.sin(x * 3))
  for (const side of [-1, 1]) {
    for (let z = -hd + 1; z < hd - 1; z += 4) tree(side * (hw + 2.6), z, 0.85 + 0.15 * Math.cos(z + side))
    for (let z = -hd + 0.4, i = 0; z < hd; z += 0.8, i++) {
      ball(0.28, side * (hw + 0.85), 0.2, z, i % 2 ? m.leaf : m.leaf2)
      if (i % 3 === 0) ball(0.09, side * (hw + 1.05), 0.34, z + 0.2, m.bloom)
    }
    const px = side * (hw + 2)
    add(new THREE.CylinderGeometry(0.05, 0.08, 3.2, 8), px, 1.6, hd + 4.6, m.pole)
    ball(0.2, px, 3.3, hd + 4.6, m.lamp)
  }
  merge(g)
  return g
}

interface Floor { idx: number; plan: Plan; group: THREE.Group; meshes: THREE.Mesh[]; mats: Set<THREE.Material>; box: THREE.Box3 }

function dimLine(g: THREE.Group, m: M, ax: number, az: number, bx: number, bz: number, text: string) {
  const ang = Math.atan2(bz - az, bx - ax), px = -Math.sin(ang) * 0.2, pz = Math.cos(ang) * 0.2, y = SL + 0.01
  const v = [ax, y, az, bx, y, bz, ax - px, y, az - pz, ax + px, y, az + pz, bx - px, y, bz - pz, bx + px, y, bz + pz]
  g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), m.dim))
  const l = flat(text, 0.3, '#fbbf24', ang); l.position.set((ax + bx) / 2, y + 0.02, (az + bz) / 2 + (Math.abs(bx - ax) > Math.abs(bz - az) ? -0.3 : 0)); g.add(l)
}

function buildFloor(p: Plan, eng: boolean, idx: number, plans: Plan[]): Floor {
  const m = mk(), g = new THREE.Group(); g.position.y = p.level * FH
  const { x0, y0, x1, y1 } = p.bounds
  const holes = stairHoles(p, plans)
  for (const a of subtract({ x0: x0 - 0.08, y0: y0 - 0.08, x1: x1 + 0.08, y1: y1 + 0.08 }, holes))
    box(g, a.x1 - a.x0, SL, a.y1 - a.y0, (a.x0 + a.x1) / 2, 0, (a.y0 + a.y1) / 2, m.slab)

  for (const r of p.rooms) {
    const k = kindOf(r), cx = r.x + r.w / 2, cz = r.y + r.d / 2
    for (const a of subtract({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.d }, holes)) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(a.x1 - a.x0, a.y1 - a.y0), m[k])
      pl.rotation.x = -PI / 2; pl.position.set((a.x0 + a.x1) / 2, SL + 0.003, (a.y0 + a.y1) / 2); pl.receiveShadow = true; g.add(pl)
    }
    if (k === 'asphalt' && /park/i.test(r.label)) for (const s of [0.05, r.w - 0.05]) box(g, 0.08, 0.004, r.d - 0.2, r.x + s, SL + 0.003, cz, m.white)
    const L = flat(tn(r.label), eng ? 0.32 : 0.28, '#f1f5f9'); L.position.set(cx, SL + 0.02, cz - (eng ? 0.22 : 0)); g.add(L)
    if (eng) { const D = flat(`${num(r.w, p.unit)} × ${num(r.d, p.unit)} ${p.unit} · ${(r.w * r.d).toFixed(1)} m²`, 0.2, '#7dd3fc'); D.position.set(cx, SL + 0.02, cz + 0.15); g.add(D) }
  }

  for (const w of p.walls) {
    const mt = w.kind === 'exterior' ? m.ext : m.part, e = w.t / 2
    for (const s of w.segs) {
      const ang = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x), cs = Math.cos(ang), sn = Math.sin(ang)
      const b = new THREE.Group(); b.position.set(s.a.x, SL, s.a.y); b.rotation.y = -ang; g.add(b)
      const wb = (u0: number, u1: number, ya: number, yb: number) => {
        if (u1 - u0 < 1e-4 || yb - ya < 1e-4) return
        const k = box(b, u1 - u0, yb - ya, w.t, (u0 + u1) / 2, ya, 0, mt)
        if (eng) k.add(new THREE.LineSegments(new THREE.EdgesGeometry(k.geometry), m.edge))
      }
      let u = -e
      for (const o of [...s.ops].sort((a, z) => a.c - z.c)) {
        const a = o.c - o.w / 2, z = o.c + o.w / 2
        wb(u, a, 0, w.h); wb(a, z, 0, o.sill); wb(a, z, o.sill + o.h, w.h); fixture(b, w, o, m); u = Math.max(u, z)
        if (eng) { const l = flat(num(o.w, p.unit), 0.17, o.kind === 'door' ? '#fb923c' : '#fbbf24', ang); l.position.set(s.a.x + cs * o.c, SL + w.h + 0.03, s.a.y + sn * o.c); g.add(l) }
      }
      wb(u, s.len + e, 0, w.h)
      if (eng) { const l = flat(fmt(s.len, p.unit), 0.2, '#e2e8f0', ang); l.position.set(s.a.x + (cs * s.len) / 2, SL + w.h + 0.02, s.a.y + (sn * s.len) / 2); g.add(l) }
    }
  }
  p.furn.filter(f => f.kind !== 'stairs').forEach(f => g.add(furn(f, m)))
  buildStairs(g, p, plans, m)

  if (eng) {
    const v: number[] = [], y = SL + 0.006
    for (let x = Math.ceil(x0); x <= x1; x++) v.push(x, y, y0, x, y, y1)
    for (let z = Math.ceil(y0); z <= y1; z++) v.push(x0, y, z, x1, y, z)
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), m.grid))
    dimLine(g, m, x0, y0 - 0.9, x1, y0 - 0.9, fmt(x1 - x0, p.unit)); dimLine(g, m, x1 + 0.9, y0, x1 + 0.9, y1, fmt(y1 - y0, p.unit))
  }

  merge(g)
  g.updateMatrixWorld(true)
  const meshes: THREE.Mesh[] = [], mats = new Set<THREE.Material>()
  g.traverse(o => {
    if (o instanceof THREE.Mesh && !o.userData.noPick) meshes.push(o)
    const mt = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    if (mt) [mt].flat().forEach(x => mats.add(x))
  })
  return { idx, plan: p, group: g, meshes, mats, box: new THREE.Box3().setFromObject(g) }
}

function fade(f: Floor, k: number) {
  f.mats.forEach(mt => {
    const base = (mt.userData.b ??= mt.opacity) as number, tr0 = (mt.userData.tr ??= mt.transparent) as boolean, t = tr0 || k < 1
    if (mt.transparent !== t) { mt.transparent = t; mt.needsUpdate = true }
    mt.opacity = base * k; mt.depthWrite = !t
  })
  f.meshes.forEach(o => { o.userData.cs ??= o.castShadow; o.castShadow = k === 1 && o.userData.cs })
}

export function createViewer(el: HTMLElement, ev: Events) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.shadowMap.autoUpdate = false // shadows are redrawn only when the model changes
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  el.appendChild(renderer.domElement)

  const bg = new THREE.Color('#0c1220'), scene = new THREE.Scene()
  scene.background = bg; scene.fog = new THREE.Fog(bg, 40, 140)
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.5
  scene.add(new THREE.HemisphereLight('#ffffff', '#33405a', 0.4))
  const sun = new THREE.DirectionalLight('#fff0dc', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), std('#2b4233', { roughness: 1 })); ground.receiveShadow = true; scene.add(ground)
  const siteMats = mkSite(), site = new THREE.Group(); scene.add(site)
  const world = new THREE.Group(); scene.add(world)

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 800)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = PI / 2 - 0.02; controls.screenSpacePanning = true

  let floors: Floor[] = [], mode: Mode = 'building', sel = 0, hover: number | null = null
  let dirty = true, lastPart = ''
  const invalidate = () => { dirty = true; renderer.shadowMap.needsUpdate = true }
  controls.addEventListener('change', () => { dirty = true })
  let goal: { pos: THREE.Vector3; tgt: THREE.Vector3 } | null = null

  const resize = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true }
  const ro = new ResizeObserver(resize); ro.observe(el); resize()

  const fit = (snap: boolean) => {
    const vis = floors.filter(f => f.group.visible); if (!vis.length) return
    const bx = new THREE.Box3(); vis.forEach(f => bx.union(f.box))
    const c = bx.getCenter(new THREE.Vector3()), r = bx.getBoundingSphere(new THREE.Sphere()).radius
    const dir = (mode === 'floor' ? new THREE.Vector3(0.25, 1.25, 0.85) : new THREE.Vector3(0.9, 0.8, 1.25)).normalize()
    const dist = (r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * (mode === 'floor' ? 0.8 : 0.9) / Math.min(1, camera.aspect)
    goal = { pos: c.clone().addScaledVector(dir, dist), tgt: c }
    controls.minDistance = r * 0.3; controls.maxDistance = r * 8
    if (snap) { camera.position.copy(goal.pos); controls.target.copy(goal.tgt); goal = null }
  }
  controls.addEventListener('start', () => { goal = null })

  const applyVis = () => { floors.forEach(f => { f.group.visible = mode === 'building' || f.idx === sel; fade(f, 1) }); site.visible = mode === 'building'; hover = null; ev.onHover?.(null); lastPart = ''; ev.onPart?.(null); invalidate() }
  const highlight = (i: number | null) => {
    hover = i; ev.onHover?.(i); invalidate()
    floors.forEach(f => fade(f, mode === 'building' && i != null && f.idx !== i ? 0.1 : 1))
    renderer.domElement.style.cursor = mode === 'building' && i != null ? 'pointer' : 'grab'
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  const pick = (e: PointerEvent) => {
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera)
    // Each floor is one solid storey-high volume: the front-most one under the pointer wins.
    // No dependence on the previous hover, windows, gaps or stairs.
    let best: number | null = null, near = Infinity
    const volume = new THREE.Box3(), hit = new THREE.Vector3()
    for (const f of floors) {
      if (!f.group.visible) continue
      const { x0, y0, x1, y1 } = f.plan.bounds, base = f.plan.level * FH
      volume.min.set(x0, base, y0); volume.max.set(x1, base + FH, y1)
      if (!ray.ray.intersectBox(volume, hit)) continue
      const d = hit.distanceTo(ray.ray.origin)
      if (d < near) { near = d; best = f.idx }
    }
    return best
  }
  const cv = renderer.domElement; let down: [number, number] | null = null
  /** Nearest room, furniture, opening or wall under the pointer on the shown floor. */
  const partAt = (e: PointerEvent): Part | null => {
    const f = floors.find(x => x.idx === sel); if (!f) return null
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera)
    const p = f.plan, u = p.unit, base = p.level * FH + SL
    const volume = new THREE.Box3(), hit = new THREE.Vector3()
    let best: Part | null = null, near = Infinity
    const test = (q: THREE.Ray, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, part: Part) => {
      volume.min.set(x0, y0, z0); volume.max.set(x1, y1, z1)
      if (!q.intersectBox(volume, hit)) return
      const d = hit.distanceTo(q.origin)
      if (d < near) { near = d; best = part }
    }
    for (const m of p.rooms) test(ray.ray, m.x, m.x + m.w, base - 0.01, base + 0.005, m.y, m.y + m.d, { type: 'room', name: m.label, info: `${num(m.w, u)} × ${num(m.d, u)} ${u} · ${(m.w * m.d).toFixed(2)} m²` })
    for (const n of p.furn) test(ray.ray, n.x, n.x + n.w, base, base + Math.max(n.h, 0.04), n.y, n.y + n.d, { type: 'furniture', room: p.rooms.find(m => n.x + n.w / 2 >= m.x && n.x + n.w / 2 <= m.x + m.w && n.y + n.d / 2 >= m.y && n.y + n.d / 2 <= m.y + m.d)?.label, name: n.label ?? n.kind.replace(/_/g, ' '), info: `${num(n.w, u)} × ${num(n.d, u)} ${u}` })
    for (const w of p.walls) for (const s of w.segs) {
      // work in the segment's own axes so angled walls are exact
      const cs = (s.b.x - s.a.x) / s.len, sn = (s.b.y - s.a.y) / s.len, o = ray.ray.origin, d = ray.ray.direction
      const ox = o.x - s.a.x, oz = o.z - s.a.y
      const q = new THREE.Ray(new THREE.Vector3(ox * cs + oz * sn, o.y, oz * cs - ox * sn), new THREE.Vector3(d.x * cs + d.z * sn, d.y, d.z * cs - d.x * sn))
      const h = w.t / 2
      test(q, 0, s.len, base, base + w.h, -h, h, { type: 'wall', name: w.id, info: `${tn(w.kind)} · ${fmt(s.len, u)}` })
      for (const a of s.ops) test(q, a.c - a.w / 2, a.c + a.w / 2, base + a.sill, base + a.sill + a.h, -h - 0.02, h + 0.02, { type: a.kind, name: a.id, info: `${num(a.w, u)} × ${num(a.h, u)} ${u}` })
    }
    return best
  }
  const showPart = (part: Part | null) => {
    const key = part ? `${part.type}|${part.room}|${part.name}|${part.info}` : ''
    if (key !== lastPart) { lastPart = key; ev.onPart?.(part) }
  }
  cv.addEventListener('pointermove', e => {
    if (e.buttons) return
    if (mode === 'floor') { showPart(partAt(e)); return }
    const i = pick(e); if (i !== hover) highlight(i)
  })
  cv.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') showPart(null) })
  cv.addEventListener('pointerup', e => { if (mode === 'floor' && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) showPart(partAt(e)) })
  cv.addEventListener('pointerleave', () => { if (hover != null) highlight(null) })
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
  cv.addEventListener('pointerup', e => {
    if (e.button === 0 && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5 && mode === 'building') { const i = pick(e); if (i != null) ev.onPick?.(i) }
    down = null
  })

  let raf = 0
  const loop = () => {
    raf = requestAnimationFrame(loop)
    if (goal) { camera.position.lerp(goal.pos, 0.1); controls.target.lerp(goal.tgt, 0.1); if (camera.position.distanceTo(goal.pos) < 0.01) goal = null }
    if (goal) dirty = true
    controls.update()
    if (dirty) { dirty = false; renderer.render(scene, camera) }
  }
  loop()

  const clear = () => {
    floors.forEach(f => { world.remove(f.group); f.group.traverse(o => { (o as THREE.Mesh).geometry?.dispose(); const t = (o as THREE.Mesh).material; if (t) [t].flat().forEach(x => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose() }) }) })
    floors = []
    site.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() })
    site.clear()
  }

  return {
    load(plans: Plan[], eng: boolean) {
      const first = !floors.length; clear()
      floors = plans.map((p, i) => buildFloor(p, eng, i, plans)); floors.forEach(f => world.add(f.group))
      if (!floors.length) { invalidate(); return }
      sel = Math.min(sel, floors.length - 1)
      const all = new THREE.Box3(); floors.forEach(f => all.union(f.box))
      const c = all.getCenter(new THREE.Vector3()), r = all.getBoundingSphere(new THREE.Sphere()).radius
      ground.position.set(c.x, all.min.y - 0.002, c.z); ground.scale.setScalar(r * 6)
      if (plans[0].level >= 0) { const yard = landscape(plans[0], siteMats); yard.position.y = all.min.y; site.add(yard) }
        ; (scene.fog as THREE.Fog).near = r * 3; (scene.fog as THREE.Fog).far = r * 7
      sun.position.set(c.x + r * 1.2, c.y + r * 2, c.z + r * 1.5); sun.target.position.copy(c)
      const sc = sun.shadow.camera; sc.left = sc.bottom = -r * 1.4; sc.right = sc.top = r * 1.4; sc.near = 0.1; sc.far = r * 8; sc.updateProjectionMatrix()
      applyVis(); fit(first)
    },
    setView(m: Mode, s: number) { mode = m; sel = s; applyVis(); fit(false) },
    highlight(i: number | null) { if (mode === 'building') highlight(i) },
    /** PNG of the current frame (same tick as render → safe w/o preserveDrawingBuffer). */
    snapshot(): string {
      renderer.render(scene, camera)
      return renderer.domElement.toDataURL('image/png')
    },

    /** glTF-binary of every currently visible floor (mode = building → all, floor → the one shown). */
    async exportGLB(): Promise<Blob> {
      // @ts-ignore — runtime path; typings ship with @types/three
      const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js')
      const exporter = new GLTFExporter()
      const tmp = new THREE.Group()
      floors.forEach(f => { if (f.group.visible) tmp.add(f.group.clone(true)) })
      return new Promise<Blob>((resolve, reject) => {
        exporter.parse(
          tmp,
          (result: ArrayBuffer | object) => {
            resolve(result instanceof ArrayBuffer
              ? new Blob([result], { type: 'model/gltf-binary' })
              : new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }))
          },
          (err: unknown) => reject(err),
          { binary: true },
        )
      })
    },
    resetView() { fit(false) },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); clear(); renderer.dispose(); cv.remove() },
  }
}