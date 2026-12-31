import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FH, metrics, parseArch, type Plan } from './lib/archlang'
import SAMPLE from './lib/sample'
import { createViewer, fmt, num, type Mode, type Viewer } from './lib/viewer'
import { download, downloadURL, plansToJSON, plansToSVG, roomsToCSV, sanitize } from './lib/export'

const Seg = ({ on, off, onClick, children }: { on: boolean; off?: boolean; onClick: () => void; children: ReactNode }) => (
  <button disabled={off} onClick={onClick}
    className={`px-4 py-1.5 rounded-lg text-sm transition-colors ${on ? 'bg-sky-400 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-white/10'} ${off ? 'opacity-30 cursor-not-allowed hover:bg-transparent' : ''}`}>
    {children}
  </button>
)

const Table = ({ head, rows }: { head: string[]; rows: (string | number)[][] }) => (
  <div className="overflow-x-auto">
    <table className="mono w-full text-[11px] leading-5">
      <thead><tr>{head.map(h => <th key={h} className="text-left font-medium text-slate-400 pr-3 whitespace-nowrap">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-white/5">{r.map((c, j) => <td key={j} className="pr-3 whitespace-nowrap">{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
)

const Sec = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="px-4 py-3 border-t border-white/10"><h3 className="text-xs text-sky-300 mb-2">{title}</h3>{children}</section>
)

function Engineer({ p }: { p: Plan }) {
  const m = metrics(p), u = p.unit
  const kv: [string, string][] = [
    ['Level / elevation', `${p.level} / ${(p.level * FH).toFixed(2)} m`], ['Plan units', u],
    ['Footprint', `${fmt(m.w, u)} × ${fmt(m.d, u)}`], ['Gross area', `${m.gross.toFixed(2)} m²`], ['Net room area', `${m.net.toFixed(2)} m²`],
    ['Walls', `${m.walls} · ${m.wl.toFixed(2)} m run`], ['Doors / windows', `${m.doors} / ${m.windows}`],
    ['Glazing', `${m.glaze.toFixed(2)} m² (${(m.ratio * 100).toFixed(1)} % of exterior wall)`],
  ]
  return (
    <>
      <Sec title={`Level ${p.level} · ${p.name}`}>
        <dl className="mono text-[11px] leading-5 grid grid-cols-[auto_1fr] gap-x-3">{kv.map(([k, v]) => <div key={k} className="contents"><dt className="text-slate-400">{k}</dt><dd>{v}</dd></div>)}</dl>
      </Sec>
      <Sec title="Rooms"><Table head={['id', 'size', 'area m²']} rows={p.rooms.map(r => [r.id, `${num(r.w, u)}×${num(r.d, u)}`, (r.w * r.d).toFixed(2)])} /></Sec>
      <Sec title="Walls"><Table head={['id', 'kind', 't', 'h', 'length']} rows={p.walls.map(w => [w.id, w.kind, num(w.t, u), num(w.h, u), num(w.segs.reduce((a, s) => a + s.len, 0), u)])} /></Sec>
      <Sec title="Openings"><Table head={['id', 'style', 'wall', 'at', 'w', 'sill', 'h']} rows={p.ops.map(o => [o.id, o.style, o.wall, num(o.at, u), num(o.w, u), num(o.sill, u), num(o.h, u)])} /></Sec>
      <Sec title="Furniture"><Table head={['kind', 'x', 'y', 'w', 'd']} rows={p.furn.map(f => [f.kind, num(f.x, u), num(f.y, u), num(f.w, u), num(f.d, u)])} /></Sec>
    </>
  )
}

export default function App() {
  const [src, setSrc] = useState(SAMPLE)
  const [ds, setDs] = useState(src)
  useEffect(() => { const t = setTimeout(() => setDs(src), 300); return () => clearTimeout(t) }, [src])
  const { plans, diag } = useMemo(() => { try { return parseArch(ds) } catch (e) { return { plans: [] as Plan[], diag: [`Parse failed: ${(e as Error).message}`] } } }, [ds])
  const [mode, setMode] = useState<Mode>('building'), [sel, setSel] = useState(0), [hover, setHover] = useState<number | null>(null), [eng, setEng] = useState(false)
  const [busy, setBusy] = useState<string | null>(null), [err, setErr] = useState<string | null>(null)
  const multi = plans.length > 1, emode: Mode = multi ? mode : 'floor', cur = Math.min(sel, Math.max(plans.length - 1, 0))
  const host = useRef<HTMLDivElement>(null), v = useRef<Viewer | null>(null)

  useEffect(() => {
    const x = createViewer(host.current!, { onHover: setHover, onPick: i => { setSel(i); setMode('floor') } })
    v.current = x; return () => x.dispose()
  }, [])
  useEffect(() => { v.current?.load(plans, eng) }, [plans, eng])
  // Refit only on explicit view changes, not on every reparse or engineer toggle.
  useEffect(() => { v.current?.setView(emode, cur) }, [emode, cur])

  const active = emode === 'building' ? hover ?? cur : cur
  const levels = plans.map(p => p.level), height = multi ? (Math.max(...levels) - Math.min(...levels) + 1) * FH : FH

  const curPlan = plans[active]
  const canExport = plans.length > 0

  // ---- Export handlers ------------------------------------------------------
  const exportSVGOne = () => {
    const p = plans[active]
    if (!p) return
    const [{ name, svg }] = plansToSVG([p], { engineer: eng })
    download(name, svg, 'image/svg+xml')
  }

  const exportSVGAll = () => {
    if (!plans.length) return
    plansToSVG(plans, { engineer: eng }).forEach(({ name, svg }) => download(name, svg, 'image/svg+xml'))
  }

  const exportPNG = () => {
    const url = v.current?.snapshot()
    if (!url) return
    const base = emode === 'building' ? 'building' : sanitize(curPlan?.title ?? 'floor')
    downloadURL(`archlang-${base}.png`, url)
  }

  const exportGLB = async () => {
    if (!v.current || !canExport) return
    setBusy('glb'); setErr(null)
    try {
      const blob = await v.current.exportGLB()
      const base = emode === 'building' ? 'building' : sanitize(curPlan?.title ?? 'floor')
      download(`archlang-${base}.glb`, blob)
    } catch (e) {
      setErr(`GLB export failed: ${(e as Error).message}`)
    } finally { setBusy(null) }
  }

  const exportJSON = () => {
    if (!canExport) return
    download('archlang.json', plansToJSON(plans, diag), 'application/json')
  }

  const exportCSV = () => {
    if (!canExport) return
    download('archlang-rooms.csv', roomsToCSV(plans), 'text/csv')
  }

  return (
    <div className="h-full flex">
      <aside className="w-[380px] shrink-0 flex flex-col glass !rounded-none !border-y-0 !border-l-0 z-10">
        <header className="px-4 pt-4 pb-3">
          <h1 className="text-lg font-semibold tracking-tight">ArchLang 3D</h1>
          <p className="text-xs text-slate-400 mt-1">Paste ArchLang. Floors are read from plan titles like <span className="mono text-sky-300">"0:Parking"</span>.</p>
        </header>
        <textarea value={src} onChange={e => setSrc(e.target.value)} spellCheck={false} placeholder={'plan "0:Ground" {\n  …\n}'}
          className="mono flex-1 min-h-0 resize-none bg-black/25 mx-3 rounded-xl p-3 text-[12px] leading-5 outline-none focus:ring-1 focus:ring-sky-400/60 whitespace-pre" />
        <div className="p-3 text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className={plans.length ? 'text-emerald-300' : 'text-amber-300'}>
              {plans.length ? `${plans.length} floor${multi ? 's' : ''} · ${height.toFixed(1)} m tall` : 'No floors found'}
            </span>
            <button onClick={() => setSrc(SAMPLE)} className="text-slate-400 hover:text-sky-300">Load sample</button>
          </div>
          {diag.length > 0 && <ul className="mono max-h-28 overflow-auto text-amber-200/90 space-y-0.5">{diag.map((d, i) => <li key={i}>{d}</li>)}</ul>}
        </div>
      </aside>

      <main className="relative flex-1 min-w-0">
        <div ref={host} className="absolute inset-0" />
        {!plans.length && <div className="absolute inset-0 grid place-items-center text-slate-400 text-sm pointer-events-none">Add a <span className="mono mx-1 text-sky-300">plan "0:Name" {'{ … }'}</span> block to see the model.</div>}

        <div className="absolute left-4 top-4 flex flex-col items-start gap-2">
          <div className="glass rounded-xl p-1 flex" title={multi ? '' : 'Building view needs two or more floors'}>
            <Seg on={emode === 'building'} off={!multi} onClick={() => setMode('building')}>Building</Seg>
            <Seg on={emode === 'floor'} onClick={() => setMode('floor')}>Floor</Seg>
          </div>
          <div className="glass rounded-xl p-1 flex flex-col gap-0.5 min-w-40">
            {plans.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => {
              const on = emode === 'floor' ? i === cur : i === hover
              return (
                <button key={i} onMouseEnter={() => v.current?.highlight(i)} onMouseLeave={() => v.current?.highlight(null)}
                  onClick={() => { setSel(i); if (multi) setMode('floor') }}
                  className={`flex items-baseline gap-2 text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${on ? 'bg-white/15' : 'hover:bg-white/10'}`}>
                  <span className="mono text-sky-300 w-5">{p.level}</span><span>{p.name}</span>
                </button>
              )
            })}
          </div>
          <button onClick={() => setEng(e => !e)} className={`glass rounded-xl px-4 py-2 text-sm ${eng ? 'text-amber-300 !border-amber-300/50' : 'text-slate-300 hover:text-white'}`}>
            Engineer mode {eng ? 'on' : 'off'}
          </button>
          <button onClick={() => v.current?.resetView()} className="glass rounded-xl px-4 py-2 text-sm text-slate-300 hover:text-white">Reset view</button>

          <div className="glass rounded-xl p-1 grid grid-cols-2 gap-0.5 min-w-60 text-xs" aria-label="Export">
            <div className="col-span-2 px-3 pt-1 pb-0.5 text-[10px] uppercase tracking-wide text-slate-500">Export</div>
            <button onClick={exportSVGOne} disabled={!curPlan}
              title="Print-ready SVG of the active floor"
              className="text-left px-3 py-1 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed">
              SVG floor {curPlan?.level ?? '—'}
            </button>
            <button onClick={exportSVGAll} disabled={!canExport}
              title="One SVG per floor"
              className="text-left px-3 py-1 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed">
              SVGs all
            </button>
            <button onClick={exportPNG} disabled={!canExport}
              title="Current camera frame"
              className="text-left px-3 py-1 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed">
              PNG
            </button>
            <button onClick={exportGLB} disabled={!canExport || busy === 'glb'}
              title={emode === 'building' ? 'All visible floors' : 'Active floor only'}
              className="text-left px-3 py-1 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed">
              {busy === 'glb' ? 'GLB…' : emode === 'building' ? 'GLB all' : `GLB floor ${curPlan?.level ?? '?'}`}
            </button>
            <button onClick={exportJSON} disabled={!canExport}
              title="Structured JSON with metrics + diagnostics"
              className="text-left px-3 py-1 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed">
              JSON
            </button>
            <button onClick={exportCSV} disabled={!canExport}
              title="Rooms CSV (levels × rooms)"
              className="text-left px-3 py-1 rounded-lg text-slate-300 hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed">
              CSV
            </button>
          </div>

          {err && (
            <div className="glass rounded-xl px-3 py-2 text-xs text-rose-300 !border-rose-300/40 max-w-60">
              <div className="flex items-start justify-between gap-2">
                <span className="break-words">{err}</span>
                <button onClick={() => setErr(null)} className="text-slate-400 hover:text-white shrink-0" aria-label="Dismiss">×</button>
              </div>
            </div>
          )}
        </div>

        {eng && curPlan && <div className="glass absolute right-4 top-4 bottom-4 w-[360px] rounded-2xl overflow-auto"><Engineer p={curPlan} /></div>}
        {eng && !curPlan && plans.length === 0 && (
          <div className="glass absolute right-4 top-4 bottom-4 w-[360px] rounded-2xl p-4 text-sm text-slate-400">
            Engineer mode needs at least one floor.
          </div>
        )}

        <p className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[11px] text-slate-400 glass rounded-full px-4 py-1.5 pointer-events-none">
          Drag to orbit · right-drag to pan · scroll to zoom{emode === 'building' ? ' · hover a floor to isolate it, click to open it' : ''}
        </p>
      </main>
    </div>
  )
}