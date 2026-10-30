// ArchLang parser: text -> typed plans (all lengths converted to metres).
export const FH = 3 // storey height (m): 2.8 wall + 0.2 slab
export interface Pt { x: number; y: number }
export interface Op { id: string; kind: 'door' | 'window'; style: string; wall: string; at: number; w: number; sill: number; h: number; c: number }
export interface Seg { a: Pt; b: Pt; len: number; off: number; ops: Op[] }
export interface Wall { id: string; kind: string; t: number; h: number; segs: Seg[] }
export interface Room { id: string; x: number; y: number; w: number; d: number; label: string; uses: string[] }
export interface Furn { kind: string; label?: string; x: number; y: number; w: number; d: number; h: number }
export interface Bounds { x0: number; y0: number; x1: number; y1: number }
export interface Plan { title: string; name: string; level: number; unit: string; k: number; walls: Wall[]; rooms: Room[]; ops: Op[]; furn: Furn[]; bounds: Bounds }

const U: Record<string, number> = { mm: 0.001, cm: 0.01, m: 1 }
const V = '(-?\\d*\\.?\\d+(?:mm|cm|m)?)'
const num = (s: string, k: number) => { const m = s.match(/^(-?\d*\.?\d+)(mm|cm|m)?$/); return m ? +m[1] * (m[2] ? U[m[2]] : k) : NaN }
const get = (s: string, re: string) => s.match(new RegExp(re.split('{V}').join(V)))
const decomment = (l: string) => { let q = false; for (let i = 0; i < l.length; i++) { if (l[i] === '"') q = !q; else if (l[i] === '#' && !q) return l.slice(0, i) } return l }

// default footprint [w, d, height] in metres
const FD: Record<string, [number, number, number]> = {
  fridge: [.7, .7, 1.8], stove: [.6, .6, .9], kitchen_sink: [.9, .6, .9], counter: [.6, .6, .9], table: [1.3, .9, .75],
  sofa: [2, .9, .8], bed: [1.6, 2, .5], robe: [1.8, .6, 2], shower: [.9, .9, 2], wc: [.4, .7, .4], basin: [.6, .45, .85],
  rug: [2.4, 1.6, .02], elevator: [1.4, 1.4, 2.8], stairs: [1.2, 3.4, 2.8],
}

/** Room rectangle shrunk to the inner wall faces (half the thickness of any wall on each edge). */
export function innerRect(p: Plan, r: Room): Bounds {
  const E = 1e-4
  const ins = (c: number, ax: 'x' | 'y', lo: number, hi: number) => {
    let t = 0
    for (const w of p.walls) for (const s of w.segs) {
      const vert = Math.abs(s.a.x - s.b.x) < E, hor = Math.abs(s.a.y - s.b.y) < E
      const [l, h] = ax === 'x' ? [Math.min(s.a.y, s.b.y), Math.max(s.a.y, s.b.y)] : [Math.min(s.a.x, s.b.x), Math.max(s.a.x, s.b.x)]
      const on = ax === 'x' ? vert && Math.abs(s.a.x - c) < E : hor && Math.abs(s.a.y - c) < E
      if (on && Math.min(h, hi) > Math.max(l, lo)) t = Math.max(t, w.t / 2)
    }
    return t
  }
  return {
    x0: r.x + ins(r.x, 'x', r.y, r.y + r.d), x1: r.x + r.w - ins(r.x + r.w, 'x', r.y, r.y + r.d),
    y0: r.y + ins(r.y, 'y', r.x, r.x + r.w), y1: r.y + r.d - ins(r.y + r.d, 'y', r.x, r.x + r.w),
  }
}

function finalize(p: Plan, raw: string[], diag: string[]) {
  const D = (m: string) => diag.push(`[${p.title}] ${m}`)
  const wm = new Map(p.walls.map(w => [w.id, w]))
  const rm = new Map(p.rooms.map(r => [r.id, r]))
  for (const o of p.ops) {
    const w = wm.get(o.wall)
    if (!w) { D(`${o.id}: wall "${o.wall}" not found`); continue }
    const sg = [...w.segs].reverse().find(s => o.at >= s.off - 1e-6) ?? w.segs[0]
    o.c = o.at - sg.off
    if (o.c - o.w / 2 < -1e-6 || o.c + o.w / 2 > sg.len + 1e-6) D(`${o.id}: opening exceeds wall ${w.id}`)
    sg.ops.push(o)
  }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  const grow = (x: number, y: number, t = 0) => { x0 = Math.min(x0, x - t); y0 = Math.min(y0, y - t); x1 = Math.max(x1, x + t); y1 = Math.max(y1, y + t) }
  p.walls.forEach(w => w.segs.forEach(s => { grow(s.a.x, s.a.y, w.t / 2); grow(s.b.x, s.b.y, w.t / 2) }))
  p.rooms.forEach(r => { grow(r.x, r.y); grow(r.x + r.w, r.y + r.d) })
  p.bounds = x0 > x1 ? { x0: 0, y0: 0, x1: 1, y1: 1 } : { x0, y0, x1, y1 }

  for (const l of raw) {
    const lab = l.match(/label\s+"([^"]*)"/)?.[1], s = l.replace(/label\s+"[^"]*"/, '')
    const kind = s.split(/\s+/)[1] ?? 'box', def = FD[kind] ?? [.8, .8, .8]
    const sz = get(s, 'size\\s+{V}\\s*x\\s*{V}')
    let w = sz ? num(sz[1], p.k) : def[0], d = sz ? num(sz[2], p.k) : def[1]
    const off = get(s, 'offset\\s+{V}'), ins = get(s, 'inset\\s+{V}')
    const O = off ? num(off[1], p.k) : null, I = ins ? num(ins[1], p.k) : 0
    const aw = s.match(/against\s+wall\s+(\S+)/), ar = s.match(/against\s+(\w+)\.(left|right|top|bottom)/)
    const rid = ar ? ar[1] : s.match(/\sin\s+(\w+)/)?.[1]
    const r = rid ? rm.get(rid) : undefined
    if (!r) { D(`furniture ${kind}: room "${rid}" not found`); continue }
    const R = innerRect(p, r)
    let x = 0, y = 0
    if (aw) {
      const wl = wm.get(aw[1])
      if (!wl) { D(`furniture ${kind}: wall "${aw[1]}" not found`); continue }
      const sg = wl.segs[0], vert = Math.abs(sg.a.x - sg.b.x) < 1e-6, e = wl.t / 2, o0 = O ?? 0
      const len = sz ? (vert ? d : w) : def[0], dp = sz ? (vert ? w : d) : def[1]
      if (vert) { x = r.x + r.w / 2 > sg.a.x ? sg.a.x + e : sg.a.x - e - dp; y = sg.b.y >= sg.a.y ? sg.a.y + o0 : sg.a.y - o0 - len; w = dp; d = len }
      else { y = r.y + r.d / 2 > sg.a.y ? sg.a.y + e : sg.a.y - e - dp; x = sg.b.x >= sg.a.x ? sg.a.x + o0 : sg.a.x - o0 - len; w = len; d = dp }
    } else if (ar) {
      const sd = ar[2]
      x = sd === 'left' ? R.x0 : sd === 'right' ? R.x1 - w : O != null ? R.x0 + O : (R.x0 + R.x1 - w) / 2
      y = sd === 'top' ? R.y0 : sd === 'bottom' ? R.y1 - d : O != null ? R.y0 + O : (R.y0 + R.y1 - d) / 2
    } else {
      const a = s.match(/anchor\s+([\w-]+)/)?.[1] ?? 'center'
      x = a.includes('left') ? R.x0 + I : a.includes('right') ? R.x1 - I - w : (R.x0 + R.x1 - w) / 2
      y = a.includes('top') ? R.y0 + I : a.includes('bottom') ? R.y1 - I - d : (R.y0 + R.y1 - d) / 2
    }
    p.furn.push({ kind, label: lab, x, y, w, d, h: def[2] })
  }
}

export function parseArch(src: string): { plans: Plan[]; diag: string[] } {
  const plans: Plan[] = [], diag: string[] = [], rawF = new Map<Plan, string[]>()
  let cur: Plan | null = null
  let strip: { dir: string; x: number; y: number; gap: number; w: number; cur: number } | null = null
  const lines = src.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const l = decomment(lines[i]).trim()
    if (!l) continue
    const pm = l.match(/^plan\s+"([^"]*)"\s*\{/)
    if (pm) {
      const t = pm[1], m = t.match(/^\s*(?:level\s*)?(-?\d+)\s*[:.\-–]?\s*(.*)$/i) // "0:parking" -> level 0
      cur = { title: t, name: (m ? m[2] : t) || t, level: m ? +m[1] : plans.length, unit: 'mm', k: 0.001, walls: [], rooms: [], ops: [], furn: [], bounds: { x0: 0, y0: 0, x1: 1, y1: 1 } }
      plans.push(cur); rawF.set(cur, []); strip = null
      continue
    }
    if (!cur) continue
    const p = cur, n = (s: string) => num(s, p.k), at = `line ${i + 1}`
    if (l === '}') { if (strip) strip = null; else cur = null; continue }
    const kw = l.split(/\s+/)[0]
    if (kw === 'units') {
      const u = l.split(/\s+/)[1]
      if (U[u]) { p.unit = u; p.k = U[u] } else diag.push(`${at}: unknown unit "${u}"`)
    } else if (kw === 'wall') {
      const [head, body = ''] = l.split('{')
      const id = head.match(/id=(\S+)/)?.[1] ?? `wall${p.walls.length}`
      const kind = head.trim().split(/\s+/).slice(1).find(t => /^[a-z]+$/.test(t) && t !== 'thickness' && t !== 'height') ?? 'partition'
      const th = get(head, 'thickness\\s+{V}'), ht = get(head, 'height\\s+{V}')
      const pts = [...body.matchAll(new RegExp(`\\(\\s*${V}\\s*,\\s*${V}\\s*\\)`, 'g'))].map(m => ({ x: n(m[1]), y: n(m[2]) }))
      if (pts.length < 2) { diag.push(`${at}: wall ${id} needs 2+ points`); continue }
      const segs: Seg[] = []; let off = 0
      for (let j = 1; j < pts.length; j++) { const len = Math.hypot(pts[j].x - pts[j - 1].x, pts[j].y - pts[j - 1].y); segs.push({ a: pts[j - 1], b: pts[j], len, off, ops: [] }); off += len }
      p.walls.push({ id, kind, t: th ? n(th[1]) : kind === 'exterior' ? .2 : .1, h: ht ? n(ht[1]) : 2.8, segs })
    } else if (kw === 'strip') {
      const m = get(l, '^strip\\s+(\\w+)\\s+at\\s*\\(\\s*{V}\\s*,\\s*{V}\\s*\\)(?:\\s+gap\\s+{V})?\\s+width\\s+{V}')
      if (m) strip = { dir: m[1], x: n(m[2]), y: n(m[3]), gap: m[4] ? n(m[4]) : 0, w: n(m[5]), cur: 0 }
      else diag.push(`${at}: cannot read strip`)
    } else if (kw === 'room') {
      const lab = l.match(/label\s+"([^"]*)"/)?.[1], s = l.replace(/label\s+"[^"]*"/, '')
      const id = s.match(/id=(\S+)/)?.[1] ?? `room${p.rooms.length}`
      const uses = (s.match(/uses\s+(.+)$/)?.[1] ?? '').trim().split(/\s+/).filter(Boolean)
      const s2 = get(s, 'size\\s+{V}\\s*x\\s*{V}'), s1 = get(s, 'size\\s+{V}'), a = get(s, 'at\\s*\\(\\s*{V}\\s*,\\s*{V}\\s*\\)')
      let r: { x: number; y: number; w: number; d: number } | null = null
      if (strip && s1 && !s2) {
        const z = n(s1[1]), sd = strip
        r = sd.dir === 'down' ? { x: sd.x, y: sd.y + sd.cur, w: sd.w, d: z }
          : sd.dir === 'up' ? { x: sd.x, y: sd.y - sd.cur - z, w: sd.w, d: z }
          : sd.dir === 'right' ? { x: sd.x + sd.cur, y: sd.y, w: z, d: sd.w }
          : { x: sd.x - sd.cur - z, y: sd.y, w: z, d: sd.w }
        sd.cur += z + sd.gap
      } else if (a && s2) r = { x: n(a[1]), y: n(a[2]), w: n(s2[1]), d: n(s2[2]) }
      if (r) p.rooms.push({ id, label: lab ?? id, uses, ...r }); else diag.push(`${at}: cannot place room ${id}`)
    } else if (kw === 'door' || kw === 'window') {
      const id = l.match(/id=(\S+)/)?.[1] ?? `${kw}${p.ops.length}`
      const style = kw === 'window' ? 'window' : /\bsliding\b/.test(l) ? 'sliding' : /\bpocket\b/.test(l) ? 'pocket' : 'hinged'
      const w = l.match(/\bon\s+(\S+)/)?.[1], a = get(l, '\\bat\\s+{V}'), wd = get(l, 'width\\s+{V}')
      if (!w || !a || !wd) { diag.push(`${at}: ${kw} needs on / at / width`); continue }
      const sl = get(l, '\\bsill\\s+{V}'), h = get(l, '\\bheight\\s+{V}'), W = n(wd[1]), big = kw === 'window' && W >= 2
      p.ops.push({ id, kind: kw, style, wall: w, at: n(a[1]), w: W, sill: sl ? n(sl[1]) : kw === 'door' ? 0 : big ? .3 : .9, h: h ? n(h[1]) : kw === 'door' ? 2.1 : big ? 2.2 : 1.2, c: 0 })
    } else if (kw === 'furniture') rawF.get(p)!.push(l)
    else if (!['dims', 'grid', 'north', 'site', 'title'].includes(kw)) diag.push(`${at}: unknown statement "${kw}"`)
  }
  if (!plans.length) diag.push('No `plan "<level>:<name>" { … }` found')
  plans.forEach(p => finalize(p, rawF.get(p)!, diag))
  plans.sort((a, b) => a.level - b.level)
  plans.forEach((p, i) => { if (i && plans[i - 1].level === p.level) diag.push(`Duplicate level ${p.level}: "${p.title}"`) })
  return { plans, diag }
}

export function metrics(p: Plan) {
  const len = (w: Wall) => w.segs.reduce((a, g) => a + g.len, 0)
  const glaze = p.ops.filter(o => o.kind === 'window').reduce((s, o) => s + o.w * o.h, 0)
  const extA = p.walls.filter(w => w.kind === 'exterior').reduce((s, w) => s + len(w) * w.h, 0)
  const b = p.bounds
  return {
    w: b.x1 - b.x0, d: b.y1 - b.y0, gross: (b.x1 - b.x0) * (b.y1 - b.y0), net: p.rooms.reduce((s, r) => s + r.w * r.d, 0),
    wl: p.walls.reduce((s, w) => s + len(w), 0), walls: p.walls.length,
    doors: p.ops.filter(o => o.kind === 'door').length, windows: p.ops.filter(o => o.kind === 'window').length,
    glaze, ratio: extA ? glaze / extA : 0,
  }
}