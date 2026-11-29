import { useState } from 'react';
import type { OffsetDir, OffsetJoin } from '../core/designTools';
import { t } from '../i18n';
import { NumField } from './DesignBars';

export interface OffsetSpec {
  dist: number;
  dir: OffsetDir;
  join: OffsetJoin;
  deleteOriginal: boolean;
}
export interface GridSpec {
  cols: number;
  rows: number;
  gapX: number;
  gapY: number;
}
export interface CircularSpec {
  count: number;
  sweep: number;
  /** Centre: the bed position, or relative to the selection centre */
  cx: number;
  cy: number;
  rotate: boolean;
}

export function Dialog({ title, children, ok, onOk, onClose }: { title: string; children: React.ReactNode; ok: string; onOk: () => void; onClose: () => void }) {
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div
        className="modal"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <h3>{title}</h3>
        {children}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onClose}>{t('common.cancel')}</button>
          <button className="go" onClick={onOk}>
            {ok}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Offset shapes: a new outline at a distance outside / inside the selected shapes. */
export function OffsetDialog({ onOk, onClose }: { onOk: (s: OffsetSpec) => void; onClose: () => void }) {
  const [s, setS] = useState<OffsetSpec>(() => {
    try {
      return { dist: 2, dir: 'outward', join: 'round', deleteOriginal: false, ...JSON.parse(localStorage.getItem('dlg.offset') ?? '{}') };
    } catch {
      return { dist: 2, dir: 'outward', join: 'round', deleteOriginal: false };
    }
  });
  const ok = () => {
    localStorage.setItem('dlg.offset', JSON.stringify(s));
    onOk(s);
  };
  return (
    <Dialog title={`⊚ ${t('ofs.title')}`} ok={t('ofs.ok')} onOk={ok} onClose={onClose}>
      <div className="grid2">
        <label>{t('ofs.dist')}</label>
        <NumField value={s.dist} min={0.01} step={0.5} onCommit={(v) => setS({ ...s, dist: v })} />
        <label>{t('ofs.dir')}</label>
        <select value={s.dir} onChange={(e) => setS({ ...s, dir: e.target.value as OffsetDir })}>
          <option value="outward">{t('ofs.outward')}</option>
          <option value="inward">{t('ofs.inward')}</option>
          <option value="both">{t('ofs.both')}</option>
        </select>
        <label>{t('ofs.corner')}</label>
        <select value={s.join} onChange={(e) => setS({ ...s, join: e.target.value as OffsetJoin })}>
          <option value="round">{t('ofs.round')}</option>
          <option value="miter">{t('ofs.miter')}</option>
          <option value="square">{t('ofs.square')}</option>
        </select>
        <label>{t('ofs.deleteOriginal')}</label>
        <input type="checkbox" checked={s.deleteOriginal} onChange={(e) => setS({ ...s, deleteOriginal: e.target.checked })} />
      </div>
      <div className="muted small">{t('ofs.hint')}</div>
    </Dialog>
  );
}

/** Grid array: real copies in rows and columns. */
export function GridArrayDialog({ size, onOk, onClose }: { size: { w: number; h: number }; onOk: (s: GridSpec) => void; onClose: () => void }) {
  const [s, setS] = useState<GridSpec>({ cols: 3, rows: 2, gapX: 5, gapY: 5 });
  const W = s.cols * size.w + (s.cols - 1) * s.gapX;
  const H = s.rows * size.h + (s.rows - 1) * s.gapY;
  return (
    <Dialog title={`▦ ${t('arr.gridTitle')}`} ok={t('arr.ok', { n: s.cols * s.rows - 1 })} onOk={() => onOk(s)} onClose={onClose}>
      <div className="grid4">
        <label>{t('item.cols')}</label>
        <NumField value={s.cols} min={1} step={1} onCommit={(v) => setS({ ...s, cols: Math.max(1, Math.round(v)) })} />
        <label>{t('item.rows')}</label>
        <NumField value={s.rows} min={1} step={1} onCommit={(v) => setS({ ...s, rows: Math.max(1, Math.round(v)) })} />
        <label>{t('item.gapX')}</label>
        <NumField value={s.gapX} step={0.5} onCommit={(v) => setS({ ...s, gapX: v })} />
        <label>{t('item.gapY')}</label>
        <NumField value={s.gapY} step={0.5} onCommit={(v) => setS({ ...s, gapY: v })} />
      </div>
      <div className="muted small">{t('arr.gridHint', { w: W.toFixed(1), h: H.toFixed(1) })}</div>
    </Dialog>
  );
}

/** Circular array: copies around a centre point. */
export function CircularArrayDialog({ center, onOk, onClose }: { center: { x: number; y: number }; onOk: (s: CircularSpec) => void; onClose: () => void }) {
  const [s, setS] = useState<CircularSpec>({ count: 6, sweep: 360, cx: +(center.x + 30).toFixed(2), cy: +center.y.toFixed(2), rotate: true });
  return (
    <Dialog title={`✺ ${t('arr.circTitle')}`} ok={t('arr.ok', { n: s.count - 1 })} onOk={() => onOk(s)} onClose={onClose}>
      <div className="grid2">
        <label>{t('arr.count')}</label>
        <NumField value={s.count} min={2} step={1} onCommit={(v) => setS({ ...s, count: Math.max(2, Math.round(v)) })} />
        <label>{t('arr.sweep')}</label>
        <NumField value={s.sweep} step={15} onCommit={(v) => setS({ ...s, sweep: Math.max(-360, Math.min(360, v)) })} />
        <label>{t('arr.center')}</label>
        <div className="row">
          <NumField value={s.cx} step={1} onCommit={(v) => setS({ ...s, cx: v })} />
          <NumField value={s.cy} step={1} onCommit={(v) => setS({ ...s, cy: v })} />
        </div>
        <label>{t('arr.rotate')}</label>
        <input type="checkbox" checked={s.rotate} onChange={(e) => setS({ ...s, rotate: e.target.checked })} />
      </div>
      <div className="muted small">{t('arr.circHint')}</div>
    </Dialog>
  );
}

/** Close open paths: join loose ends that are closer than a tolerance. */
export function ClosePathsDialog({ onOk, onClose }: { onOk: (tol: number) => void; onClose: () => void }) {
  const [tol, setTol] = useState(0.1);
  return (
    <Dialog title={`⊂⊃ ${t('cp.title')}`} ok={t('cp.ok')} onOk={() => onOk(tol)} onClose={onClose}>
      <div className="grid2">
        <label>{t('cp.tol')}</label>
        <NumField value={tol} min={0.001} step={0.05} onCommit={setTol} />
      </div>
      <div className="muted small">{t('cp.hint')}</div>
    </Dialog>
  );
}
