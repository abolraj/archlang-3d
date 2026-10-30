// Export helpers: 2D SVG plan, structured JSON, CSV of rooms.
// All geometry in Plan is in metres; we convert back to the plan's authored unit for display.
import { metrics, type Op, type Plan, type Room, type Seg, type Wall } from './archlang'

const esc = (s: string) =>
  s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]!))

const fmtNum = (m: number, u: string) => {
  if (u === 'mm') return String(Math.round(m * 1000))
  if (u === 'cm') return (m * 100).toFixed(1).replace(/\.0$/, '')
  return m.toFixed(2).replace(/\.?0+$/, '')
}
const fmtUnit = (m: number, u: string) => `${fmtNum(m, u)} ${u}`

const roomKind = (r: Room) => {
  const t = `${r.label} ${r.uses.join(' ')}`.toLowerCase()
  return /park|aisle|garage/.test(t) ? 'asphalt'
    : /bath|wc|toilet/.test(t) ? 'tile'
    : /bed|living|kitchen/.test(t) ? 'wood'
    : 'stone'
}

// Light architectural palette for print-friendly plans
const CO: Record<string, { fill: string; line: string }> = {
  asphalt: { fill: '#eef0f3', line: '#b8bcc2' },
  tile:    { fill: '#eaf1f6', line: '#a8bac8' },
  wood:    { fill: '#f7e8d4', line: '#d0b48f' },
  stone:   { fill: '#f2ede4', line: '#c8bda9' },
}
const WALL_FILL = { exterior: '#3b414b', partition: '#9097a3' } as const
const WALL_LINE = '#1e232b'
const FURN_FILL = '#e8dfcf'
const FURN_LINE = '#8a7a5f'
const DOOR_COL  = '#a87548'
const WIN_COL   = '#8cc8ea'
const TEXT      = '#0f172a'
const MUTED     = '#64748b'
const BLUE      = '#0369a1'
const GRID      = '#3b82f6'

interface Ctx { X: (v: number) => number; Y: (v: number) => number }

/** Build a wall sub-segment as a filled polygon (SVG coords already flipped). */
function wallQuad(s: Seg, t: number, u0: number, u1: number, C: Ctx): string {
  if (u1 - u0 < 1e-5) return ''
  const ang = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)
  const cs = Math.cos(ang), sn = Math.sin(ang)
  const px = -sn * t / 2, py = cs * t / 2
  const a0x = s.a.x + cs * u0, a0y = s.a.y + sn * u0
  const a1x = s.a.x + cs * u1, a1y = s.a.y + sn * u1
  const pts = [
    [a0x + px, a0y + py], [a1x + px, a1y + py],
    [a1x - px, a1y - py], [a0x - px, a0y - py],
  ]
  return pts.map(([x, y]) => `${C.X(x).toFixed(4)},${C.Y(y).toFixed(4)}`).join(' ')
}

/** Door symbol: leaf line + swing arc (or two offset panels for sliding/pocket). */
function doorSymbol(o: Op, s: Seg, w: Wall, C: Ctx): string {
  const ang = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)
  const cs = Math.cos(ang), sn = Math.sin(ang)
  const j0 = o.c - o.w / 2
  const hx = s.a.x + cs * j0, hy = s.a.y + sn * j0
  const nx = -sn, ny = cs                               // perpendicular (left of travel)
  const ex = hx + nx * o.w, ey = hy + ny * o.w          // open tip
  const tx = hx + cs * o.w, ty = hy + sn * o.w          // other jamb / closed tip
  const HX = C.X(hx), HY = C.Y(hy), EX = C.X(ex), EY = C.Y(ey), TX = C.X(tx), TY = C.Y(ty)
  const sw = (w.t * 0.5).toFixed(4)

  if (o.style === 'sliding' || o.style === 'pocket') {
    const hw = o.w / 2, off = w.t * 0.2
    const ox = -sn * off, oy = cs * off
    return (
      `<line x1="${C.X(hx + ox).toFixed(4)}" y1="${C.Y(hy + oy).toFixed(4)}" x2="${C.X(hx + ox + cs * hw).toFixed(4)}" y2="${C.Y(hy + oy + sn * hw).toFixed(4)}" stroke="${DOOR_COL}" stroke-width="${sw}" stroke-linecap="round"/>` +
      `<line x1="${TX.toFixed(4)}" y1="${TY.toFixed(4)}" x2="${C.X(tx - cs * hw).toFixed(4)}" y2="${C.Y(ty - sn * hw).toFixed(4)}" stroke="${DOOR_COL}" stroke-width="${sw}" stroke-linecap="round"/>`
    )
  }
  return (
    `<line x1="${HX.toFixed(4)}" y1="${HY.toFixed(4)}" x2="${EX.toFixed(4)}" y2="${EY.toFixed(4)}" stroke="${DOOR_COL}" stroke-width="${sw}" stroke-linecap="round"/>` +
    `<path d="M ${TX.toFixed(4)} ${TY.toFixed(4)} A ${o.w.toFixed(4)} ${o.w.toFixed(4)} 0 0 1 ${EX.toFixed(4)} ${EY.toFixed(4)}" fill="none" stroke="${DOOR_COL}" stroke-width="${(w.t * 0.2).toFixed(4)}" stroke-dasharray="${(w.t * 0.5).toFixed(4)} ${(w.t * 0.4).toFixed(4)}"/>`
  )
}

/** Window symbol: three thin parallel lines across the opening. */
function windowSymbol(o: Op, s: Seg, w: Wall, C: Ctx): string {
  const ang = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)
  const cs = Math.cos(ang), sn = Math.sin(ang)
  const a = o.c - o.w / 2, b = o.c + o.w / 2
  const ax = s.a.x + cs * a, ay = s.a.y + sn * a
  const bx = s.a.x + cs * b, by = s.a.y + sn * b
  return [0.55, 0.75, 0.95].map(k => {
    const px = -sn * w.t * k, py = cs * w.t * k
    return `<line x1="${C.X(ax + px).toFixed(4)}" y1="${C.Y(ay + py).toFixed(4)}" x2="${C.X(bx + px).toFixed(4)}" y2="${C.Y(by + py).toFixed(4)}" stroke="${WIN_COL}" stroke-width="${(w.t * 0.15).toFixed(4)}"/>`
  }).join('')
}

function dimLine(ax: number, ay: number, bx: number, by: number, text: string): string {
  const ang = Math.atan2(by - ay, bx - ax)
  const tx = -Math.sin(ang) * 0.15, ty = Math.cos(ang) * 0.15
  const mx = (ax + bx) / 2, my = (ay + by) / 2
  const deg = (-ang * 180 / Math.PI).toFixed(2)
  return (
    `<line x1="${ax.toFixed(4)}" y1="${ay.toFixed(4)}" x2="${bx.toFixed(4)}" y2="${by.toFixed(4)}" stroke="${BLUE}" stroke-width="0.02"/>` +
    `<line x1="${(ax - tx).toFixed(4)}" y1="${(ay - ty).toFixed(4)}" x2="${(ax + tx).toFixed(4)}" y2="${(ay + ty).toFixed(4)}" stroke="${BLUE}" stroke-width="0.02"/>` +
    `<line x1="${(bx - tx).toFixed(4)}" y1="${(by - ty).toFixed(4)}" x2="${(bx + tx).toFixed(4)}" y2="${(by + ty).toFixed(4)}" stroke="${BLUE}" stroke-width="0.02"/>` +
    `<text x="${mx.toFixed(4)}" y="${my.toFixed(4)}" font-size="0.22" fill="${BLUE}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${deg} ${mx.toFixed(4)} ${my.toFixed(4)})">${esc(text)}</text>`
  )
}

/** One floor plan as a standalone, printable SVG (viewBox in metres). */
export function planToSVG(p: Plan, opts: { engineer?: boolean } = {}): string {
  const { engineer = false } = opts
  const { x0, y0, x1, y1 } = p.bounds
  const u = p.unit
  const PAD = 0.8
  const W = x1 - x0 + PAD * 2
  const H = y1 - y0 + PAD * 2
  const C: Ctx = { X: v => v - x0 + PAD, Y: v => y1 - v + PAD }
  const parts: string[] = []

  parts.push(`<rect x="0" y="0" width="${W.toFixed(4)}" height="${H.toFixed(4)}" fill="#ffffff"/>`)

  // Room fills
  for (const r of p.rooms) {
    const c = CO[roomKind(r)]
    parts.push(
      `<rect x="${C.X(r.x).toFixed(4)}" y="${C.Y(r.y + r.d).toFixed(4)}" width="${r.w.toFixed(4)}" height="${r.d.toFixed(4)}" fill="${c.fill}" stroke="${c.line}" stroke-width="0.02"/>`
    )
  }

  // Engineer grid (1 m)
  if (engineer) {
    const g: string[] = []
    for (let x = Math.ceil(x0); x <= x1; x++)
      g.push(`<line x1="${C.X(x).toFixed(4)}" y1="${C.Y(y0).toFixed(4)}" x2="${C.X(x).toFixed(4)}" y2="${C.Y(y1).toFixed(4)}"/>`)
    for (let y = Math.ceil(y0); y <= y1; y++)
      g.push(`<line x1="${C.X(x0).toFixed(4)}" y1="${C.Y(y).toFixed(4)}" x2="${C.X(x1).toFixed(4)}" y2="${C.Y(y).toFixed(4)}"/>`)
    parts.push(`<g stroke="${GRID}" stroke-width="0.012" stroke-opacity="0.3">${g.join('')}</g>`)
  }

  // Walls broken at openings + opening symbols
  for (const w of p.walls) {
    const fill = WALL_FILL[w.kind as keyof typeof WALL_FILL] ?? WALL_FILL.partition
    for (const s of w.segs) {
      const ops = [...s.ops].sort((a, b) => a.c - b.c)
      let u0 = 0
      for (const o of ops) {
        const a = o.c - o.w / 2, z = o.c + o.w / 2
        if (a > u0 + 1e-5)
          parts.push(`<polygon points="${wallQuad(s, w.t, u0, a, C)}" fill="${fill}" stroke="${WALL_LINE}" stroke-width="0.01"/>`)
        parts.push(o.kind === 'window' ? windowSymbol(o, s, w, C) : doorSymbol(o, s, w, C))
        u0 = Math.max(u0, z)
      }
      if (s.len > u0 + 1e-5)
        parts.push(`<polygon points="${wallQuad(s, w.t, u0, s.len, C)}" fill="${fill}" stroke="${WALL_LINE}" stroke-width="0.01"/>`)

      if (engineer) {
        const ang = Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x)
        const mx = s.a.x + Math.cos(ang) * s.len / 2
        const my = s.a.y + Math.sin(ang) * s.len / 2
        const tx = C.X(mx), ty = C.Y(my) - 0.35
        parts.push(
          `<text x="${tx.toFixed(4)}" y="${ty.toFixed(4)}" font-size="0.2" fill="${MUTED}" text-anchor="middle" transform="rotate(${(-ang * 180 / Math.PI).toFixed(2)} ${tx.toFixed(4)} ${ty.toFixed(4)})">${esc(fmtUnit(s.len, u))}</text>`
        )
      }
    }
  }

  // Furniture
  for (const f of p.furn) {
    const r = Math.min(f.w, f.d) * 0.05
    parts.push(
      `<rect x="${C.X(f.x).toFixed(4)}" y="${C.Y(f.y + f.d).toFixed(4)}" width="${f.w.toFixed(4)}" height="${f.d.toFixed(4)}" rx="${r.toFixed(4)}" fill="${FURN_FILL}" stroke="${FURN_LINE}" stroke-width="0.025"/>`
    )
    if (f.label)
      parts.push(
        `<text x="${C.X(f.x + f.w / 2).toFixed(4)}" y="${C.Y(f.y + f.d / 2).toFixed(4)}" font-size="0.18" fill="#4b4034" text-anchor="middle" dominant-baseline="middle">${esc(f.label)}</text>`
      )
  }

  // Room labels
  for (const r of p.rooms) {
    const tx = C.X(r.x + r.w / 2), ty = C.Y(r.y + r.d / 2)
    parts.push(
      `<text x="${tx.toFixed(4)}" y="${ty.toFixed(4)}" font-size="0.32" font-weight="600" fill="${TEXT}" text-anchor="middle" dominant-baseline="middle">${esc(r.label)}</text>`
    )
    if (engineer)
      parts.push(
        `<text x="${tx.toFixed(4)}" y="${(ty + 0.34).toFixed(4)}" font-size="0.2" fill="${BLUE}" text-anchor="middle">${esc(fmtNum(r.w, u) + ' × ' + fmtNum(r.d, u) + ' ' + u)} · ${(r.w * r.d).toFixed(2)} m²</text>`
      )
  }

  // Engineer overall dimensions
  if (engineer) {
    parts.push(dimLine(C.X(x0), C.Y(y0) + 0.6, C.X(x1), C.Y(y0) + 0.6, fmtUnit(x1 - x0, u)))
    parts.push(dimLine(C.X(x1) + 0.6, C.Y(y0), C.X(x1) + 0.6, C.Y(y1), fmtUnit(y1 - y0, u)))
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W.toFixed(4)} ${H.toFixed(4)}" width="${(W * 10).toFixed(2)}mm" height="${(H * 10).toFixed(2)}mm" font-family="'IBM Plex Sans', system-ui, sans-serif">
<title>${esc(p.title)}</title>
<desc>ArchLang export · level ${p.level} · ${esc(p.name)} · units ${u}${engineer ? ' · engineer mode' : ''}</desc>
${parts.join('\n')}
</svg>`
}

export function plansToSVG(plans: Plan[], opts: { engineer?: boolean } = {}): { name: string; svg: string }[] {
  return plans.map(p => ({ name: sanitize(p.title) + '.svg', svg: planToSVG(p, opts) }))
}

export function plansToJSON(plans: Plan[], diag: string[] = []): string {
  return JSON.stringify(
    {
      generator: 'ArchLang 3D',
      generated: new Date().toISOString(),
      diagnostics: diag,
      plans: plans.map(p => ({
        title: p.title, name: p.name, level: p.level, unit: p.unit, bounds: p.bounds,
        metrics: metrics(p),
        rooms: p.rooms, walls: p.walls, openings: p.ops, furniture: p.furn,
      })),
    },
    null, 2,
  )
}

export function roomsToCSV(plans: Plan[]): string {
  const rows: string[][] = [['level', 'plan', 'id', 'label', 'uses', 'x', 'y', 'w', 'd', 'area_m2', 'unit']]
  for (const p of plans)
    for (const r of p.rooms)
      rows.push([
        String(p.level), p.name, r.id, r.label, r.uses.join(' '),
        fmtNum(r.x, p.unit), fmtNum(r.y, p.unit), fmtNum(r.w, p.unit), fmtNum(r.d, p.unit),
        (r.w * r.d).toFixed(2), p.unit,
      ])
  return rows.map(r => r.map(v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v).join(',')).join('\n')
}

export function sanitize(s: string): string {
  return s.replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '') || 'plan'
}

export function download(filename: string, content: string | Blob, mime = 'application/octet-stream'): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadURL(filename: string, url: string): void {
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
}