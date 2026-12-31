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
      `<rect x="${C.X(r.x).toFixed(4)}" y="${C.Y(r.y + r.d).toFixed(4)}" width="${r.w.toFixed(4)}" height="${r.d.toFixed(4)}" fill="${c.fill}" stroke="${c.line}" stroke-width="0.02" data-room="${esc(r.id)}"/>`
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

/** Self-contained interactive floor-plan page that works offline. */
export function plansToHTML(plans: Plan[]): string {
  const svg = (p: Plan, engineer: boolean) => planToSVG(p, { engineer }).replace(/^<\?xml[^>]*>\s*/, '')
  const tabs = plans.map((p, i) => `<button data-tab="${i}">${p.level} · ${esc(p.name)}</button>`).join('')
  const floors = plans.map((p, i) => {
    const m = metrics(p)
    const rooms = p.rooms.map(r => `<li><button data-id="${esc(r.id)}"><span>${esc(r.label)}</span><b>${(r.w * r.d).toFixed(1)} m²</b></button></li>`).join('')
    return `<section data-floor="${i}"><div class="map"><div class="sheet"><div class="plain">${svg(p, false)}</div><div class="dims">${svg(p, true)}</div></div></div>
<aside><h2>Level ${p.level} · ${esc(p.name)}</h2><p>${m.w.toFixed(1)} × ${m.d.toFixed(1)} m · ${m.gross.toFixed(1)} m²</p><p>${m.doors} doors · ${m.windows} windows</p><ul>${rooms}</ul></aside></section>`
  }).join('')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Floor plans</title>
<style>
*{box-sizing:border-box}body{margin:0;height:100dvh;display:flex;flex-direction:column;background:#0c1220;color:#dbe4f3;font:14px system-ui,sans-serif}
header{display:flex;flex-wrap:wrap;gap:6px;padding:10px;border-bottom:1px solid #ffffff1a}
button{font:inherit;color:inherit;background:#ffffff12;border:0;border-radius:8px;padding:8px 12px;cursor:pointer}button.on{background:#38bdf8;color:#04101f}
.sp{margin-left:auto}section{flex:1;min-height:0;display:none;gap:12px;padding:12px}section.on{display:flex}
.map{flex:1;min-width:0;min-height:0;overflow:hidden;background:#fff;border-radius:16px;box-shadow:0 20px 50px #0008;touch-action:none;cursor:grab}
.sheet,.plain,.dims{width:100%;height:100%}.sheet svg{width:100%;height:100%}.dims,body.eng .plain{display:none}body.eng .dims{display:block}
svg text{pointer-events:none}rect.hit{fill:#fbbf24}
aside{width:260px;overflow:auto}h2{font-size:16px;margin:0 0 6px}p{margin:2px 0;color:#94a3b8}ul{list-style:none;padding:0}li button{width:100%;display:flex;justify-content:space-between;margin-bottom:4px;text-align:left}
@media(max-width:700px){section.on{flex-direction:column}aside{width:auto;max-height:35%}}
@media print{body{height:auto;display:block;background:#fff;color:#000}header{display:none}section{display:block!important;break-after:page}.map{height:75vh;box-shadow:none}.sheet{transform:none!important}aside{width:auto}li button{border:1px solid #ddd}}
</style></head><body>
<header>${tabs}<button class="sp" id="dim">Dimensions</button><button id="out">−</button><button id="in">+</button><button id="fit">Fit</button><button id="print">Print / PDF</button></header>
${floors}
<script>
const all = s => [...document.querySelectorAll(s)], $ = id => document.getElementById(id)
let z = 1, x = 0, y = 0, drag = null
const draw = () => all('section.on .sheet').forEach(e => e.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + z + ')')
const zoom = k => { z = Math.min(8, Math.max(0.5, z * k)); draw() }
const fit = () => { z = 1; x = y = 0; draw() }
const show = i => { all('section').forEach(e => e.classList.toggle('on', e.dataset.floor === i)); all('[data-tab]').forEach(e => e.classList.toggle('on', e.dataset.tab === i)); fit() }
all('[data-tab]').forEach(b => b.onclick = () => show(b.dataset.tab))
all('.map').forEach(m => {
  m.onwheel = e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.1 : 0.9) }
  m.onpointerdown = e => { drag = [e.clientX - x, e.clientY - y]; m.setPointerCapture(e.pointerId) }
  m.onpointermove = e => { if (drag) { x = e.clientX - drag[0]; y = e.clientY - drag[1]; draw() } }
  m.onpointerup = m.onpointercancel = () => { drag = null }
})
all('[data-id]').forEach(b => b.onclick = () => {
  const on = !b.classList.contains('on'), s = b.closest('section')
  s.querySelectorAll('[data-id]').forEach(e => e.classList.remove('on'))
  b.classList.toggle('on', on)
  s.querySelectorAll('[data-room]').forEach(r => r.classList.toggle('hit', on && r.dataset.room === b.dataset.id))
})
$('in').onclick = () => zoom(1.25)
$('out').onclick = () => zoom(0.8)
$('fit').onclick = fit
$('dim').onclick = () => $('dim').classList.toggle('on', document.body.classList.toggle('eng'))
$('print').onclick = () => print()
show('0')
</script></body></html>`
}

/** Engineering drawing set: one A3 sheet per floor, true to scale when printed at 100 %. */
export function plansToDrawings(plans: Plan[]): string {
  const f = (n: number) => n.toFixed(2)
  const line = (a: number, b: number, c: number, d: number, w = 0.18, extra = '') => `<line x1='${f(a)}' y1='${f(b)}' x2='${f(c)}' y2='${f(d)}' stroke='#111' stroke-width='${w}' ${extra}/>`
  const text = (x: number, y: number, s: string, size = 2.5, extra = '') => `<text x='${f(x)}' y='${f(y)}' font-size='${size}' fill='#111' text-anchor='middle' ${extra}>${esc(s)}</text>`
  const uniq = (a: number[]) => [...new Set(a.map(v => +v.toFixed(3)))].sort((m, n) => m - n)
  const table = (y: number, title: string, head: string[], widths: number[], rows: string[][], rh: number) => {
    let out = text(290, y, title, 3.5, `font-weight='bold' style='text-anchor:start'`)
    ;[head, ...rows].forEach((r, i) => {
      const top = y + 2 + i * rh
      let x = 290
      r.forEach((c, j) => { out += text(x + 1, top + rh * 0.72, c, Math.min(2.6, rh * 0.62), `style='text-anchor:start'${i ? '' : ` font-weight='bold'`}`); x += widths[j] })
      out += line(290, top + rh, 405, top + rh, 0.12)
    })
    return out
  }
  const date = new Date().toISOString().slice(0, 10)

  const sheets = plans.map((p, n) => {
    const { x0, y0, x1, y1 } = p.bounds, W = x1 - x0, D = y1 - y0, u = p.unit
    const scale = [50, 75, 100, 150, 200, 250, 500].find(k => (W + 1.6) * 1000 / k <= 220 && (D + 1.6) * 1000 / k <= 230) ?? 1000
    const s = 1000 / scale, w = (W + 1.6) * s, h = (D + 1.6) * s
    const ox = 45 + (220 - w) / 2, oy = 30 + (230 - h) / 2
    const X = (v: number) => ox + (v - x0 + 0.8) * s, Y = (v: number) => oy + (y1 - v + 0.8) * s
    const segs = p.walls.flatMap(wl => wl.segs)
    const xs = uniq(segs.filter(g => Math.abs(g.a.x - g.b.x) < 1e-4).map(g => g.a.x))
    const ys = uniq(segs.filter(g => Math.abs(g.a.y - g.b.y) < 1e-4).map(g => g.a.y))
    const plan = planToSVG(p).replace(/^[\s\S]*?<\/desc>/, '').replace(/<\/svg>\s*$/, '')
    let o = `<g transform='translate(${f(ox)} ${f(oy)}) scale(${f(s)})'>${plan}</g>`

    // axis grid with bubbles
    const dash = `stroke-dasharray='4 1 1 1' opacity='0.45'`
    const bubble = (x: number, y: number, t: string) => `<circle cx='${f(x)}' cy='${f(y)}' r='3.5' fill='#fff' stroke='#111' stroke-width='0.25'/>` + text(x, y + 1.1, t, 3)
    xs.forEach((v, i) => { o += line(X(v), oy - 4.5, X(v), oy + h, 0.15, dash) + bubble(X(v), oy - 8, String.fromCharCode(65 + i)) })
    ys.forEach((v, i) => { o += line(ox, Y(v), ox + w + 4.5, Y(v), 0.15, dash) + bubble(ox + w + 8, Y(v), String(i + 1)) })

    // dimension chains: between axes, then overall
    const across = (pts: number[], y: number) => {
      pts.forEach((v, i) => {
        o += line(X(v) - 1, y + 1, X(v) + 1, y - 1, 0.35)
        if (i) o += line(X(pts[i - 1]), y, X(v), y) + text((X(pts[i - 1]) + X(v)) / 2, y - 1, fmtNum(v - pts[i - 1], u))
      })
    }
    const up = (pts: number[], x: number) => {
      pts.forEach((v, i) => {
        o += line(x - 1, Y(v) + 1, x + 1, Y(v) - 1, 0.35)
        if (!i) return
        const my = (Y(pts[i - 1]) + Y(v)) / 2
        o += line(x, Y(pts[i - 1]), x, Y(v)) + text(x - 1, my, fmtNum(v - pts[i - 1], u), 2.5, `transform='rotate(-90 ${f(x - 1)} ${f(my)})'`)
      })
    }
    across(xs, oy + h + 5); across([x0, x1], oy + h + 12)
    up(ys, ox - 5); up([y0, y1], ox - 13)

    // opening tags and schedule rows
    const rows: string[][] = []
    let doors = 0, windows = 0
    for (const wl of p.walls) for (const g of wl.segs) for (const op of g.ops) {
      const dx = (g.b.x - g.a.x) / g.len, dy = (g.b.y - g.a.y) / g.len
      const tag = op.kind === 'door' ? `D${++doors}` : `W${++windows}`
      const tx = X(g.a.x + dx * op.c - dy * 0.38), ty = Y(g.a.y + dy * op.c + dx * 0.38)
      o += `<rect x='${f(tx - 3.2)}' y='${f(ty - 2)}' width='6.4' height='4' rx='${op.kind === 'door' ? 2 : 0}' fill='#fff' stroke='#111' stroke-width='0.2'/>` + text(tx, ty + 0.9, tag, 2.3)
      rows.push([tag, op.style, fmtNum(op.w, u), fmtNum(op.h, u), fmtNum(op.sill, u)])
    }
    rows.sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }))
    const rooms = p.rooms.map(r => [r.label, `${fmtNum(r.w, u)} x ${fmtNum(r.d, u)}`, (r.w * r.d).toFixed(2)])
    const rh = Math.min(5, 200 / (rows.length + rooms.length + 6))
    o += table(18, `Openings (${u})`, ['Tag', 'Type', 'Width', 'Height', 'Sill'], [14, 35, 22, 22, 22], rows, rh)
    o += table(18 + (rows.length + 3) * rh + 4, 'Rooms (axis sizes)', ['Room', `Size (${u})`, 'Area m²'], [62, 33, 20], rooms, rh)

    // north arrow, scale bar, frame and title block
    o += `<path d='M22 16 L26 28 L22 25 L18 28 Z' fill='#111'/>` + text(22, 33, 'N', 4)
    for (let i = 0; i < 5; i++) o += `<rect x='${f(20 + i * s)}' y='278' width='${f(s)}' height='2' fill='${i % 2 ? '#fff' : '#111'}' stroke='#111' stroke-width='0.2'/>`
    for (let i = 0; i <= 5; i++) o += text(20 + i * s, 284, `${i}${i === 5 ? ' m' : ''}`)
    o += `<rect x='10' y='10' width='400' height='277' fill='none' stroke='#111' stroke-width='0.7'/>` + line(285, 10, 285, 287, 0.5) + line(285, 240, 410, 240, 0.5)
    o += text(347.5, 250, `Level ${p.level} floor plan: ${p.name}`, 5, `font-weight='bold'`)
    o += text(347.5, 259, `Scale 1:${scale} at A3 · Units ${u} · Date ${date}`, 3)
    o += text(347.5, 267, `Gross area ${metrics(p).gross.toFixed(2)} m²`, 3)
    o += text(347.5, 275, `Sheet A-${101 + n} (${n + 1} of ${plans.length})`, 4)
    o += text(347.5, 283, 'Generated by ArchLang 3D · not for construction', 2.5)
    return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 420 297' font-family='Arial, sans-serif'>${o}</svg>`
  }).join('')

  return `<!doctype html><html><head><meta charset='utf-8'><title>Engineering drawings</title><style>@page{size:A3 landscape;margin:0}body{margin:0;background:#555}svg{display:block;width:100%;max-width:420mm;height:auto;margin:12px auto;background:#fff}button{position:fixed;right:16px;top:16px;padding:10px 16px}@media print{body{background:#fff}button{display:none}svg{width:420mm;height:296mm;margin:0;break-after:page}}</style></head><body><button onclick='print()'>Print / Save as PDF</button>${sheets}</body></html>`
}

/** The running app plus this model, packed into one offline, read-only HTML file. */
export async function appToHTML(src: string): Promise<string> {
  const script = document.querySelector<HTMLScriptElement>('script[type="module"][src]')
  if (import.meta.env.DEV || !script) throw new Error('Run "npm run build && npm run preview", then export from there')
  const get = async (url: string) => {
    const r = await fetch(url)
    if (!r.ok) throw new Error(`Cannot read ${url}`)
    return r.text()
  }
  const links = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].filter(l => l.href.startsWith(location.origin))
  const css = (await Promise.all(links.map(l => get(l.href)))).join('\n')
  const code = await get(script.src)
  const app = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(new Blob([code], { type: 'text/javascript' }))
  })
  const data = JSON.stringify({ src }).replace(/</g, '\\u003c')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ArchLang 3D viewer</title><style>${css}</style></head><body><div id="root"></div><script>window.__ARCH__=${data}</script><script type="module" src="${app}"></script></body></html>`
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