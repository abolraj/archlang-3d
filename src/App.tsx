import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Box, Braces, Building2, Code, Download, FileImage, Files, Globe, Image as ImageIcon, Layers, Loader, Maximize, Minimize, RotateCcw, Ruler, Sheet, X } from 'lucide-react'
import { Bot, Check } from 'lucide-react'
import GUIDE from './lib/agent-guide.md?raw'
import { LANGS, initialLang, setLang, t, tn, type Lang } from './lib/i18n'
import { FH, metrics, parseArch, type Plan } from './lib/archlang'
import SAMPLE from './lib/sample'
import { createViewer, fmt, num, type Mode, type Part, type Viewer } from './lib/viewer'
import { download, downloadURL, appToHTML, plansToDrawings, plansToHTML, plansToJSON, plansToSVG, roomsToCSV, sanitize } from './lib/export'
import Footer from './components/Footer'

const Btn = ({ on, off, title, onClick, children }: { on?: boolean; off?: boolean; title?: string; onClick: () => void; children: ReactNode }) => (
  <button type='button' title={title && t(title)} aria-label={title && t(title)} disabled={off} onClick={onClick} aria-pressed={on}
    className={`h-9 min-w-9 px-2.5 inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg text-sm whitespace-nowrap transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${on ? 'bg-sky-400 text-slate-950 font-semibold' : 'text-slate-300 hover:bg-white/10'}`}>
    {children}
  </button>
)

const Group = ({ children }: { children: ReactNode }) => <div className='flex items-center gap-0.5 rounded-xl bg-white/5 p-0.5 max-w-full overflow-x-auto'>{children}</div>

const Table = ({ head, rows }: { head: string[]; rows: (string | number)[][] }) => (
  <div className='overflow-x-auto'>
    <table className='mono w-full text-[11px] leading-5'>
      <thead><tr>{head.map(h => <th key={h} className='text-start font-medium text-slate-400 pe-3 whitespace-nowrap'>{t(h)}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className='border-t border-white/5 hover:bg-white/5'>{r.map((c, j) => <td key={j} dir='ltr' className='pe-3 whitespace-nowrap rtl:text-right'>{c}</td>)}</tr>)}</tbody>
    </table>
  </div>
)

const Sec = ({ title, children }: { title: string; children: ReactNode }) => (
  <details open className='px-4 py-3 border-b border-white/10'><summary className='text-xs text-sky-300 cursor-pointer select-none mb-2'>{t(title)}</summary>{children}</details>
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
      <Sec title={`${t('Level')} ${p.level} · ${tn(p.name)}`}>
        <dl className='mono text-[11px] leading-5 grid grid-cols-[auto_1fr] gap-x-3'>{kv.map(([k, v]) => <div key={k} className='contents'><dt className='text-slate-400'>{t(k)}</dt><dd dir='ltr' className='rtl:text-right'>{v}</dd></div>)}</dl>
      </Sec>
      <Sec title='Rooms'><Table head={['id', 'size', 'area m²']} rows={p.rooms.map(r => [r.id, `${num(r.w, u)}×${num(r.d, u)}`, (r.w * r.d).toFixed(2)])} /></Sec>
      <Sec title='Walls'><Table head={['id', 'kind', 't', 'h', 'length']} rows={p.walls.map(w => [w.id, tn(w.kind), num(w.t, u), num(w.h, u), num(w.segs.reduce((a, s) => a + s.len, 0), u)])} /></Sec>
      <Sec title='Openings'><Table head={['id', 'style', 'wall', 'at', 'w', 'sill', 'h']} rows={p.ops.map(o => [o.id, tn(o.style), o.wall, num(o.at, u), num(o.w, u), num(o.sill, u), num(o.h, u)])} /></Sec>
      <Sec title='Furniture'><Table head={['kind', 'x', 'y', 'w', 'd']} rows={p.furn.map(f => [tn(f.kind), num(f.x, u), num(f.y, u), num(f.w, u), num(f.d, u)])} /></Sec>
    </>
  )
}

const stripes = (a: string, b: string, c: string) => <><path fill={a} d='M0 0h24v5.34H0z' /><path fill={b} d='M0 5.33h24v5.34H0z' /><path fill={c} d='M0 10.66h24V16H0z' /></>

const FLAGS: Record<Lang, ReactNode> = {
  en: <><path fill='#012169' d='M0 0h24v16H0z' /><path stroke='#fff' strokeWidth='3.2' d='M0 0l24 16M24 0L0 16' /><path stroke='#C8102E' strokeWidth='1.4' d='M0 0l24 16M24 0L0 16' /><path stroke='#fff' strokeWidth='5.4' d='M12 0v16M0 8h24' /><path stroke='#C8102E' strokeWidth='3.2' d='M12 0v16M0 8h24' /></>,
  fa: <>{stripes('#239F40', '#fff', '#DA0000')}<path fill='none' stroke='#DA0000' strokeWidth='.55' strokeLinecap='round' d='M12 6.1v4M11.3 6.3c-1 .9-1 2.6.3 3.5M12.7 6.3c1 .9 1 2.6-.3 3.5M10.5 6.5c-1.3 1.5-.7 3.200.9 3.600M13.5 6.5c1.3 1.5.7 3.2-.9 3.6' /></>,
  ar: <>{stripes('#00732F', '#fff', '#000')}<path fill='#f00' d='M0 0h6v16H0z' /></>,
  fr: <><path fill='#002654' d='M0 0h8v16H0z' /><path fill='#fff' d='M8 0h8v16H8z' /><path fill='#CE1126' d='M16 0h8v16h-8z' /></>,
  de: stripes('#000', '#D00', '#FFCE00'),
  zh: <><path fill='#EE1C25' d='M0 0h24v16H0z' /><path fill='#FF0' d='M4 1.6l1.41 4.34-3.69-2.68h4.56L2.59 5.94zM8 1l.3 1-.9-.6h1.2l-.9.6zM9.6 2.6l.3 1-.9-.6h1.2l-.9.6zM9.6 4.9l.3 1-.9-.6h1.2l-.9.6zM8 6.5l.3 1-.9-.6h1.2l-.9.6z' /></>,
}

const Flag = ({ code }: { code: Lang }) => (
  <svg viewBox='0 0 24 16' width='24' height='16' aria-hidden='true' className='shrink-0 rounded-[3px] ring-1 ring-white/20'>{FLAGS[code]}</svg>
)

// Set only inside an exported viewer file.
const SHARED = (window as Window & { __ARCH__?: { src: string } }).__ARCH__

const EXPORT_ICONS = [<ImageIcon size={16} />, <Box size={16} />, <FileImage size={16} />, <Files size={16} />, <Braces size={16} />, <Sheet size={16} />, <Globe size={16} />, <Ruler size={16} />, <Globe size={16} />]

export default function App() {
  const [src, setSrc] = useState(SHARED?.src ?? SAMPLE)
  const [ds, setDs] = useState(src)
  useEffect(() => { const t = setTimeout(() => setDs(src), 300); return () => clearTimeout(t) }, [src])
  const { plans, diag } = useMemo(() => { try { return parseArch(ds) } catch (e) { return { plans: [] as Plan[], diag: [`Parse failed: ${(e as Error).message}`] } } }, [ds])
  const [mode, setMode] = useState<Mode>('building'), [sel, setSel] = useState(0), [hover, setHover] = useState<number | null>(null), [eng, setEng] = useState(false)
  const [code, setCode] = useState(() => !SHARED && window.innerWidth >= 1024), [full, setFull] = useState(false), [menu, setMenu] = useState(false)
  const [lang, setLanguage] = useState<Lang>(initialLang)
  setLang(lang)
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'fa' || lang === 'ar' ? 'rtl' : 'ltr'
    try { localStorage.setItem('lang', lang) } catch { /* storage blocked */ }
  }, [lang])
  const [langMenu, setLangMenu] = useState(false)
  const [copied, setCopied] = useState(false)
  const copyGuide = async () => {
    try { await navigator.clipboard.writeText(GUIDE); setCopied(true); setTimeout(() => setCopied(false), 2000) }
    catch { download('archlang-agent-guide.md', GUIDE, 'text/markdown') }
  }
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null)
  const multi = plans.length > 1, emode: Mode = multi ? mode : 'floor', cur = Math.min(sel, Math.max(plans.length - 1, 0))
  const host = useRef<HTMLDivElement>(null), v = useRef<Viewer | null>(null)
  const [part, setPart] = useState<Part | null>(null)

  useEffect(() => {
    const x = createViewer(host.current!, { onPart: setPart, onHover: setHover, onPick: i => { setSel(i); setMode('floor') } })
    v.current = x; return () => x.dispose()
  }, [])
  useEffect(() => { v.current?.load(plans, eng) }, [plans, eng, lang])
  useEffect(() => { v.current?.setView(emode, cur) }, [emode, cur])

  const toggleFull = () => {
    if (full) { if (document.fullscreenElement) void document.exitFullscreen() }
    else document.documentElement.requestFullscreen?.().catch(() => { })
    setFull(!full); setMenu(false)
  }
  useEffect(() => {
    const sync = () => { if (!document.fullscreenElement) setFull(false) }
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])

  const pickFloor = (i: number) => { setSel(i); if (multi) setMode('floor') }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('textarea, input, select')) return
      const k = e.key.toLowerCase()
      if (k === 'f') toggleFull()
      else if (k === 'escape') { setMenu(false); setLangMenu(false); if (full) toggleFull() }
      else if (k === 'c') { if (!full && !SHARED) setCode(x => !x) }
      else if (k === 'e') setEng(x => !x)
      else if (k === 'r') v.current?.resetView()
      else if (k === 'b' && multi) setMode('building')
      else if (k === 'arrowup' && plans.length) { e.preventDefault(); pickFloor(Math.min(cur + 1, plans.length - 1)) }
      else if (k === 'arrowdown' && plans.length) { e.preventDefault(); pickFloor(Math.max(cur - 1, 0)) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const active = emode === 'building' ? hover ?? cur : cur
  const levels = plans.map(p => p.level), height = multi ? (Math.max(...levels) - Math.min(...levels) + 1) * FH : FH
  const curPlan = plans[active]
  const baseName = () => (emode === 'building' ? 'building' : sanitize(curPlan?.title ?? 'floor'))
  const saveSVG = (list: Plan[]) => plansToSVG(list, { engineer: eng }).forEach(({ name, svg }) => download(name, svg, 'image/svg+xml'))

  const exportGLB = async () => {
    if (!v.current) return
    setBusy(true); setErr(null)
    try { download(`archlang-${baseName()}.glb`, await v.current.exportGLB()) }
    catch (e) { setErr(`GLB export failed: ${(e as Error).message}`) }
    finally { setBusy(false) }
  }

  const exports: [string, string, () => void][] = [
    ['PNG image', 'Current camera view', () => { const url = v.current?.snapshot(); if (url) downloadURL(`archlang-${baseName()}.png`, url) }],
    ['GLB 3D model', emode === 'building' ? 'All floors' : 'This floor', () => void exportGLB()],
    ['SVG plan', 'This floor', () => { if (curPlan) saveSVG([curPlan]) }],
    ['SVG plans', 'Every floor', () => saveSVG(plans)],
    ['JSON data', 'Geometry and metrics', () => download('archlang.json', plansToJSON(plans, diag), 'application/json')],
    ['CSV rooms', 'Room schedule', () => download('archlang-rooms.csv', roomsToCSV(plans), 'text/csv')],
    ['HTML 2D map', 'Interactive page, all floors', () => download('archlang-plans.html', plansToHTML(plans), 'text/html')],
    ['Engineering drawings', 'A3 sheets, print to PDF', () => download('archlang-drawings.html', plansToDrawings(plans), 'text/html')],
    ['3D viewer (HTML)', 'Read-only copy of this view', () => { setErr(null); appToHTML(src).then(html => download('archlang-viewer.html', html, 'text/html')).catch((e: Error) => setErr(e.message)) }],
  ]

  const viewSwitch = (
    <Group>
      <Btn on={emode === 'building'} off={!multi} title={multi ? 'Whole building (B)' : 'Needs two or more floors'} onClick={() => setMode('building')}><Building2 size={18} /></Btn>
      <Btn on={emode === 'floor'} title='Single floor' onClick={() => setMode('floor')}><Layers size={18} /></Btn>
    </Group>
  )
  const floorPicker = plans.length > 0 && (
    <Group>
      {plans.map((p, i) => (
        <div key={i} onMouseEnter={() => v.current?.highlight(i)} onMouseLeave={() => v.current?.highlight(null)}>
          <Btn on={emode === 'floor' ? i === cur : i === hover} title={`${t('Level')} ${p.level}: ${tn(p.name)} (↑ / ↓)`} onClick={() => pickFloor(i)}>
            <span className='mono'>{p.level}</span><span className='hidden xl:inline'>{tn(p.name)}</span>
          </Btn>
        </div>
      ))}
    </Group>
  )

  return (
    <div className='h-dvh flex flex-col overflow-hidden'>
      {!full && (
        <header className='relative z-30 flex flex-wrap items-center gap-2 px-3 py-2 bg-slate-900 border-b border-white/10'>
          <h1 dir='ltr' className='text-base font-semibold tracking-tight me-2'>ArchLang <span className='text-sky-400'>3D</span></h1>
          {!SHARED && <Btn on={code} title='Show or hide the code editor (C)' onClick={() => { if (!code && window.innerWidth < 768) setEng(false); setCode(!code) }}>
            <Code size={18} />{diag.length > 0 && <span className='ml-1.5 rounded-full bg-amber-300 text-slate-950 text-[10px] px-1.5'>{diag.length}</span>}
          </Btn>}
          {viewSwitch}
          {floorPicker}
          <div className='ms-auto flex items-center gap-1'>
            <Btn on={eng} title='Dimensions and schedules (E)' onClick={() => { if (!eng && window.innerWidth < 768) setCode(false); setEng(!eng) }}><Ruler size={18} /></Btn>
            <Btn title='Reset camera (R)' onClick={() => v.current?.resetView()}><RotateCcw size={18} /></Btn>
            <div className={SHARED ? 'hidden' : 'relative'}>
              <Btn title='Export' off={!plans.length || busy} onClick={() => setMenu(x => !x)}>{busy ? <Loader size={18} className='animate-spin' /> : <Download size={18} />}</Btn>
              {menu && (
                <>
                  <div className='fixed inset-0 z-20' onClick={() => setMenu(false)} />
                  <div className='absolute end-0 top-11 z-30 w-56 rounded-xl bg-slate-800 border border-white/10 shadow-2xl p-1'>
                    {exports.map(([label, hint, run], i) => (
                      <button key={label} type='button' onClick={() => { setMenu(false); run() }} className='w-full flex items-center gap-3 text-start px-3 py-1.5 rounded-lg hover:bg-white/10'>
                        <span className='text-sky-300'>{EXPORT_ICONS[i]}</span>
                        <span><span className='block text-sm'>{t(label)}</span><span className='block text-[11px] text-slate-400'>{t(hint)}</span></span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className='relative'>
              <Btn title='Language' onClick={() => { setMenu(false); setLangMenu(x => !x) }}><Flag code={lang} /></Btn>
              {langMenu && (
                <>
                  <div className='fixed inset-0 z-20' onClick={() => setLangMenu(false)} />
                  <div className='absolute end-0 top-11 z-30 w-44 rounded-xl bg-slate-800 border border-white/10 shadow-2xl p-1'>
                    {LANGS.map(([code, name]) => (
                      <button key={code} type='button' lang={code} aria-pressed={code === lang} onClick={() => { setLanguage(code); setLangMenu(false) }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-start hover:bg-white/10 ${code === lang ? 'bg-white/10' : ''}`}>
                        <Flag code={code} />
                        <span className='flex-1'>{name}</span>
                        {code === lang && <Check size={16} className='text-sky-300' />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <Btn title='Full screen (F)' onClick={toggleFull}><Maximize size={18} /></Btn>
          </div>
        </header>
      )}

      <div className='relative flex-1 min-h-0 flex'>
        {code && !full && (
          <aside className='absolute inset-y-0 start-0 z-20 w-[min(380px,90vw)] md:static md:shrink-0 flex flex-col bg-slate-900 border-e border-white/10'>
            <div className='flex items-center justify-between px-3 py-2 text-xs'>
              <span className={plans.length ? 'text-emerald-300' : 'text-amber-300'}>
                {plans.length ? `${t('Floors')}: ${plans.length} · ${t('Height')}: ${height.toFixed(1)} m` : t('No floors found')}
              </span>
              <span className='flex gap-3'>
                <button type='button' onClick={() => setSrc(SAMPLE)} className='text-slate-400 hover:text-sky-300'>{t('Load sample')}</button>
                <button type='button' onClick={() => setCode(false)} className='text-slate-400 hover:text-white' aria-label={t('Close editor')}><X size={14} /></button>
              </span>
            </div>
            <button type='button' onClick={() => void copyGuide()} title={t('Paste this into an AI agent, then describe your building')} className='mx-3 mb-2 flex items-center justify-center gap-2 rounded-lg border border-sky-400/40 px-3 py-2 text-sm text-sky-300 hover:bg-sky-400/10'>
              {copied ? <Check size={16} /> : <Bot size={16} />}
              <span aria-live='polite'>{t(copied ? 'Copied! Paste it into your AI agent' : 'Copy guide for AI agents')}</span>
            </button>
            <textarea value={src} onChange={e => setSrc(e.target.value)} spellCheck={false} dir='ltr' aria-label={t('ArchLang source')} placeholder={'plan "0:Ground" {\n  …\n}'}
              className='mono flex-1 min-h-0 resize-none bg-black/25 mx-3 mb-3 rounded-xl p-3 text-[12px] leading-5 outline-none focus:ring-1 focus:ring-sky-400/60 whitespace-pre' />
            {diag.length > 0 && <ul dir='ltr' className='mono text-xs max-h-32 overflow-auto px-3 pb-3 text-amber-200/90 space-y-0.5'>{diag.map((d, i) => <li key={i}>{d}</li>)}</ul>}
            <Footer />
          </aside>
        )}

        <main className='relative flex-1 min-w-0'>
          <div ref={host} className='absolute inset-0 touch-none' />
          {!plans.length && <div className='absolute inset-0 grid place-items-center p-6 text-center text-slate-400 text-sm pointer-events-none'>{t('Add a plan block in the code editor, or load the sample.')}</div>}
          {part && emode === 'floor' && (
            <div role='status' className={`absolute left-1/2 -translate-x-1/2 ${full ? 'top-16' : 'top-3'} z-10 glass rounded-full px-4 py-2 flex items-center gap-2 whitespace-nowrap max-w-[92%] overflow-hidden pointer-events-none`}>
              {part.type !== 'room' && part.type !== 'furniture' && <span className='text-xs text-sky-300'>{t(part.type === 'door' ? 'Door' : part.type === 'window' ? 'Window' : 'Wall')}</span>}
              {part.room && part.room !== part.name && (
                <>
                  <span dir='auto' className='text-sm text-slate-300 truncate'>{tn(part.room)}</span>
                  <span className='text-slate-500'>/</span>
                </>
              )}
              <span dir='auto' className='text-sm font-semibold capitalize truncate'>{tn(part.name)}</span>
              <span dir='ltr' className='mono text-[11px] text-slate-400'>{part.info}</span>
            </div>
          )}
          {full && (
            <div className='absolute top-3 left-3 right-3 flex flex-wrap items-center gap-2'>
              <div className='glass rounded-xl'>{viewSwitch}</div>
              {floorPicker && <div className='glass rounded-xl max-w-full'>{floorPicker}</div>}
              <div className='glass rounded-xl ms-auto'><Btn title='Exit full screen (Esc)' onClick={toggleFull}><Minimize size={18} /></Btn></div>
            </div>
          )}
          {err && (
            <div role='alert' className='absolute bottom-12 left-3 glass rounded-xl px-3 py-2 text-xs text-rose-300 max-w-72'>
              {err} <button type='button' onClick={() => setErr(null)} className='ml-2 text-slate-400 hover:text-white' aria-label={t('Dismiss')}><X size={14} className='inline' /></button>
            </div>
          )}
          <p className='hidden md:block absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] text-slate-400 glass rounded-full px-4 py-1.5 pointer-events-none'>
            {t('Drag to orbit · right-drag to pan · scroll to zoom · F full screen')}{emode === 'building' ? ` · ${t('click a floor to open it')}` : ''}
          </p>
        </main>

        {eng && !full && (
          <aside className='absolute inset-y-0 end-0 z-10 w-[min(360px,90vw)] lg:static lg:shrink-0 overflow-auto bg-slate-900 border-s border-white/10'>
            <button type='button' onClick={() => setEng(false)} aria-label={t('Close engineer panel')} className='sticky top-2 float-end me-2 mt-2 rounded-lg bg-slate-800 p-2 text-slate-300'><X size={16} /></button>
            {curPlan ? <Engineer p={curPlan} /> : <p className='p-4 text-sm text-slate-400'>{t('Engineer mode needs at least one floor.')}</p>}
          </aside>
        )}
      </div>
    </div>
  )
}
