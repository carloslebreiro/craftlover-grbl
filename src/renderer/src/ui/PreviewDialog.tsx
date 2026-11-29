import { useEffect, useMemo, useRef, useState } from 'react';
import type { Pt } from '../core/types';
import { lineAtTime, simulate, type Sim } from '../core/gcodeSim';
import { t } from '../i18n';

const clock = (s: number) => {
  const v = Math.max(0, Math.round(s));
  const h = Math.floor(v / 3600);
  const m = String(Math.floor((v % 3600) / 60)).padStart(h ? 2 : 1, '0');
  return `${h ? `${h}:` : ''}${m}:${String(v % 60).padStart(2, '0')}`;
};

const SPEEDS = [1, 5, 20, 100, 500];

/**
 * Job preview: the toolpath drawn up to a point in time, a time line, play at several speeds,
 * totals, and "Start from here" (runs the rest of the job from the shown point).
 */
export function PreviewDialog(p: {
  lines: string[];
  start: Pt;
  travelSpeed: number;
  sMax: number;
  bedW: number;
  bedH: number;
  /** Open at this line (e.g. where a stopped job got to) */
  initialLine?: number;
  /** Connected and idle: "Start from here" can run */
  canRun: boolean;
  onRunFrom: (line: number, sim: Sim) => void;
  /** A G-code file opened to run: its name, and "Run file" */
  file?: string;
  onRunFile?: () => void;
  onClose: () => void;
}) {
  const sim = useMemo(() => simulate(p.lines, p.travelSpeed, p.sMax, p.start), [p.lines, p.travelSpeed, p.sMax, p.start]);
  const [time, setTime] = useState(() => (p.initialLine !== undefined ? sim.cum[Math.min(p.initialLine, sim.cum.length - 1)] : sim.total));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(20);
  const [showTravel, setShowTravel] = useState(true);
  const [wholeBed, setWholeBed] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });

  useEffect(() => {
    const el = wrap.current!;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: Math.max(200, r.width), h: Math.max(200, r.height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Play: advance the time line
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const dt = ((now - last) / 1000) * speed;
      last = now;
      setTime((v) => {
        const n = Math.min(sim.total, v + dt);
        if (n >= sim.total) setPlaying(false);
        return n;
      });
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, speed, sim.total]);

  // Lines done at this time, and how far into the current line the head is
  const done = lineAtTime(sim.cum, time);
  const cur = Math.max(0, done - 1);
  const lineT0 = sim.cum[cur] ?? 0;
  const lineT1 = sim.cum[cur + 1] ?? lineT0;
  const frac = done === 0 ? 0 : lineT1 > lineT0 ? Math.min(1, Math.max(0, (time - lineT0) / (lineT1 - lineT0))) : 1;
  /** Line the job would be started from ("Start from here") */
  const fromLine = time >= sim.total ? sim.lines.length : frac >= 1 ? done : cur;

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = size.w * dpr;
    c.height = size.h * dpr;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#16181c';
    ctx.fillRect(0, 0, size.w, size.h);
    const b = sim.bounds;
    const view = wholeBed || !Number.isFinite(b.minX) ? { minX: 0, minY: 0, maxX: p.bedW, maxY: p.bedH } : b;
    const w = Math.max(1, view.maxX - view.minX);
    const h = Math.max(1, view.maxY - view.minY);
    const s = Math.min((size.w - 30) / w, (size.h - 30) / h);
    const ox = (size.w - w * s) / 2 - view.minX * s;
    const oy = (size.h + h * s) / 2 + view.minY * s;
    const X = (x: number) => ox + x * s;
    const Y = (y: number) => oy - y * s;
    // Bed
    ctx.fillStyle = '#202329';
    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 1;
    ctx.fillRect(X(0), Y(p.bedH), p.bedW * s, p.bedH * s);
    ctx.strokeRect(X(0), Y(p.bedH), p.bedW * s, p.bedH * s);
    // Segments done so far: travel dashed, burns darker with more power
    const n = sim.segs.length;
    const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    const travel = new Path2D();
    /** The part of the job still to come, drawn faintly */
    const rest = new Path2D();
    let head: Pt = p.start;
    let i = 0;
    for (; i < n; i++) {
      const sg = sim.segs[i];
      if (sg.line > cur || (sg.line === cur && done === 0)) break;
      const k = sg.line === cur ? frac : 1;
      const x1 = sg.x0 + (sg.x1 - sg.x0) * k;
      const y1 = sg.y0 + (sg.y1 - sg.y0) * k;
      const path = sg.power > 0 ? buckets[Math.min(4, Math.floor(sg.power * 5))] : travel;
      path.moveTo(X(sg.x0), Y(sg.y0));
      path.lineTo(X(x1), Y(y1));
      if (k < 1 && sg.power > 0) {
        rest.moveTo(X(x1), Y(y1));
        rest.lineTo(X(sg.x1), Y(sg.y1));
      }
      head = { x: x1, y: y1 };
    }
    for (; i < n; i++) {
      const sg = sim.segs[i];
      if (sg.power <= 0) continue;
      rest.moveTo(X(sg.x0), Y(sg.y0));
      rest.lineTo(X(sg.x1), Y(sg.y1));
    }
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,.13)';
    ctx.stroke(rest);
    if (showTravel) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(110,160,255,.28)';
      ctx.stroke(travel);
      ctx.setLineDash([]);
    }
    ctx.lineWidth = Math.max(1, Math.min(2, s * 0.12));
    buckets.forEach((path, i) => {
      ctx.strokeStyle = `rgba(255,${150 - i * 25},${90 - i * 15},${0.35 + i * 0.16})`;
      ctx.stroke(path);
    });
    // Head
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(X(head.x), Y(head.y), 6, 0, Math.PI * 2);
    ctx.moveTo(X(head.x) - 10, Y(head.y));
    ctx.lineTo(X(head.x) + 10, Y(head.y));
    ctx.moveTo(X(head.x), Y(head.y) - 10);
    ctx.lineTo(X(head.x), Y(head.y) + 10);
    ctx.stroke();
  }, [sim, size, cur, frac, done, showTravel, wholeBed, p.bedW, p.bedH, p.start]);

  const step = Math.max(sim.total / 4000, 0.01);
  const pct = sim.total > 0 ? Math.round((time / sim.total) * 100) : 100;

  return (
    <div className="modal-bg" onMouseDown={p.onClose}>
      <div className="modal preview-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="row">
          <h3>👁 {p.file ? t('rf.title', { name: p.file }) : t('pv.title')}</h3>
          <span className="spacer" />
          <label className="chk">
            <input type="checkbox" checked={showTravel} onChange={(e) => setShowTravel(e.target.checked)} /> {t('pv.showTravel')}
          </label>
          <label className="chk">
            <input type="checkbox" checked={wholeBed} onChange={(e) => setWholeBed(e.target.checked)} /> {t('pv.wholeBed')}
          </label>
        </div>
        <div className="pv-canvas" ref={wrap}>
          <canvas ref={cv} style={{ width: size.w, height: size.h }} />
        </div>
        <div className="row pv-time">
          <button
            className="go"
            onClick={() => {
              if (!playing && time >= sim.total) setTime(0);
              setPlaying(!playing);
            }}
            title={t('pv.playTip')}
          >
            {playing ? `⏸ ${t('pv.pause')}` : `▶ ${t('pv.play')}`}
          </button>
          <select value={speed} onChange={(e) => setSpeed(+e.target.value)} title={t('pv.speedTip')}>
            {SPEEDS.map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
          <input
            className="pv-slider"
            type="range"
            min={0}
            max={sim.total || 1}
            step={step}
            value={time}
            onChange={(e) => {
              setPlaying(false);
              setTime(+e.target.value);
            }}
          />
          <span className="mono">
            {clock(time)} / {clock(sim.total)} · {pct}%
          </span>
        </div>
        <div className="row wrap pv-stats">
          <span>{t('pv.statTime', { t: clock(sim.total) })}</span>
          <span>{t('pv.statCut', { m: (sim.cutLen / 1000).toFixed(2) })}</span>
          <span>{t('pv.statTravel', { m: (sim.travelLen / 1000).toFixed(2) })}</span>
          <span>{t('pv.statLine', { n: Math.min(fromLine + 1, sim.lines.length), total: sim.lines.length })}</span>
          <span className="muted">{t('pv.estimateNote')}</span>
        </div>
        <div className="row">
          <button
            className="warn"
            disabled={!p.canRun || fromLine >= sim.lines.length}
            onClick={() => p.onRunFrom(fromLine, sim)}
            title={p.canRun ? t('pv.runFromTip') : t('pv.runFromOff')}
          >
            ▶ {t('pv.runFrom')}
          </button>
          {p.onRunFile && (
            <button className="go" disabled={!p.canRun} onClick={p.onRunFile} title={p.canRun ? t('rf.runTip') : t('pv.runFromOff')}>
              ▶ {t('rf.run')}
            </button>
          )}
          <span className="spacer" />
          <button onClick={p.onClose}>{t('common.close')}</button>
        </div>
      </div>
    </div>
  );
}
