import { useState } from 'react';
import type { Layer } from '../core/types';
import type { QrLevel } from '../core/qr';
import type { TextOnPathOptions } from '../io/text';
import { expandVars, parseCsv, type VarState } from '../core/varText';
import { errorText, getLang, t } from '../i18n';
import { NumField } from './DesignBars';
import { Dialog } from './ToolDialogs';

/** Menu labels end in …; dialog titles do not */
const title = (s: string) => s.replace(/…$/, '');

const stored = <T,>(key: string, d: T): T => {
  try {
    return { ...d, ...JSON.parse(localStorage.getItem(key) ?? '{}') };
  } catch {
    return d;
  }
};
const store = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};

/** Round corners (fillet) of the selected shapes */
export function FilletDialog({ onOk, onClose }: { onOk: (r: number) => void; onClose: () => void }) {
  const [s, setS] = useState(() => stored('dlg.fillet', { r: 2 }));
  return (
    <Dialog title={`◜ ${title(t('fil.title'))}`} ok={t('fil.ok')} onOk={() => (store('dlg.fillet', s), onOk(s.r))} onClose={onClose}>
      <div className="grid2">
        <label>{t('fil.radius')}</label>
        <NumField value={s.r} min={0.01} step={0.5} onCommit={(r) => setS({ r })} />
      </div>
      <div className="muted small">{t('fil.hint')}</div>
    </Dialog>
  );
}

/** Select objects smaller than a size */
export function SmallerDialog({ onOk, onClose }: { onOk: (size: number) => void; onClose: () => void }) {
  const [s, setS] = useState(() => stored('dlg.smaller', { size: 2 }));
  return (
    <Dialog title={t('sel.smallerTitle')} ok={t('sel.ok')} onOk={() => (store('dlg.smaller', s), onOk(s.size))} onClose={onClose}>
      <div className="grid2">
        <label>{t('sel.smallerSize')}</label>
        <NumField value={s.size} min={0.01} step={1} onCommit={(size) => setS({ size })} />
      </div>
      <div className="muted small">{t('sel.smallerHint')}</div>
    </Dialog>
  );
}

export interface QrSpec {
  text: string;
  size: number;
  level: QrLevel;
  invert: boolean;
  layerId: string;
}

/** QR code: a fill-engraved square of modules */
export function QrDialog({ layers, onOk, onClose }: { layers: Layer[]; onOk: (s: QrSpec) => void; onClose: () => void }) {
  const vec = layers.filter((l) => l.mode !== 'image' && !l.toolLayer);
  const [s, setS] = useState<QrSpec>(() => {
    const d = stored('dlg.qr', { text: 'https://', size: 30, level: 'M' as QrLevel, invert: false, layerId: '' });
    if (!vec.some((l) => l.id === d.layerId)) d.layerId = vec.find((l) => l.mode === 'fill')?.id ?? vec[0]?.id ?? '';
    return d;
  });
  return (
    <Dialog title={`▦ ${title(t('qr.title'))}`} ok={t('common.add')} onOk={() => s.text.trim() && (store('dlg.qr', s), onOk(s))} onClose={onClose}>
      <textarea rows={3} value={s.text} onChange={(e) => setS({ ...s, text: e.target.value })} placeholder={t('qr.textPh')} autoFocus />
      <div className="grid2">
        <label>{t('qr.size')}</label>
        <NumField value={s.size} min={5} step={5} onCommit={(size) => setS({ ...s, size })} />
        <label title={t('qr.levelTip')}>{t('qr.level')}</label>
        <select value={s.level} onChange={(e) => setS({ ...s, level: e.target.value as QrLevel })} title={t('qr.levelTip')}>
          <option value="L">L · 7 %</option>
          <option value="M">M · 15 %</option>
          <option value="Q">Q · 25 %</option>
          <option value="H">H · 30 %</option>
        </select>
        <label>{t('textdlg.layer')}</label>
        <select value={s.layerId} onChange={(e) => setS({ ...s, layerId: e.target.value })}>
          {vec.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
      <label className="chk" title={t('qr.invertTip')}>
        <input type="checkbox" checked={s.invert} onChange={(e) => setS({ ...s, invert: e.target.checked })} /> {t('qr.invert')}
      </label>
      <div className="muted small">{t('qr.hint')}</div>
    </Dialog>
  );
}

/** Text on path: one text object + one shape selected */
export function TextPathDialog({ onApply, onClose }: { onApply: (o: TextOnPathOptions) => void; onClose: () => void }) {
  const [o, setO] = useState<TextOnPathOptions>(() => stored('dlg.textPath', { at: 50, shift: 1, reverse: false }));
  const set = (p: Partial<TextOnPathOptions>) => {
    const n = { ...o, ...p };
    setO(n);
    store('dlg.textPath', n);
    onApply(n);
  };
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal text-path" onMouseDown={(e) => e.stopPropagation()}>
        <h3>〰 {title(t('tp.title'))}</h3>
        <div className="muted small">{t('tp.hint')}</div>
        <div className="grid2">
          <label>{t('tp.at')}</label>
          <div className="row">
            <input type="range" min={0} max={100} step={0.5} value={o.at} onChange={(e) => set({ at: +e.target.value })} />
            <NumField value={o.at} step={1} onCommit={(at) => set({ at: Math.max(0, Math.min(100, at)) })} />
          </div>
          <label title={t('tp.shiftTip')}>{t('tp.shift')}</label>
          <NumField value={o.shift} step={0.5} title={t('tp.shiftTip')} onCommit={(shift) => set({ shift })} />
        </div>
        <label className="chk">
          <input type="checkbox" checked={o.reverse} onChange={(e) => set({ reverse: e.target.checked })} /> {t('tp.reverse')}
        </label>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Variable text: serial number, date, CSV rows */
export function VarTextDialog({ vars, setVars, onClose }: { vars: VarState; setVars: (v: VarState) => void; onClose: () => void }) {
  const set = (p: Partial<VarState>) => setVars({ ...vars, ...p });
  const csv = vars.csv;
  const loadCsv = async () => {
    try {
      const f = await window.laser.openText('csv');
      if (!f) return;
      const d = parseCsv(f.text, f.name);
      if (!d.headers.length) return alert(t('vt.csvEmpty'));
      set({ csv: d, row: 0 });
    } catch (e) {
      alert(errorText(e));
    }
  };
  const sample = expandVars('{serial}', vars);
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal var-text" onMouseDown={(e) => e.stopPropagation()}>
        <h3>{'{ }'} {title(t('vt.title'))}</h3>
        <div className="muted small pre-wrap">{t('vt.help')}</div>
        <h4>{t('vt.serial')}</h4>
        <div className="grid4">
          <label>{t('vt.current')}</label>
          <NumField value={vars.serial} step={1} onCommit={(v) => set({ serial: Math.round(v) })} />
          <label>{t('vt.step')}</label>
          <NumField value={vars.step} step={1} onCommit={(v) => set({ step: Math.round(v) })} />
          <label>{t('vt.digits')}</label>
          <NumField value={vars.digits} min={0} step={1} onCommit={(v) => set({ digits: Math.min(12, Math.max(0, Math.round(v))) })} />
          <label>{t('vt.sample')}</label>
          <span className="mono">{sample}</span>
        </div>
        <h4>{t('vt.csv')}</h4>
        <div className="row wrap">
          <button onClick={loadCsv}>⤒ {t('vt.loadCsv')}</button>
          {csv && (
            <>
              <span className="muted">{t('vt.csvInfo', { name: csv.name, rows: csv.rows.length, cols: csv.headers.length })}</span>
              <button className="tiny" onClick={() => set({ csv: undefined, row: 0 })} title={t('vt.clearCsv')}>
                ✕
              </button>
            </>
          )}
        </div>
        {csv && (
          <>
            <div className="row">
              <button disabled={vars.row <= 0} onClick={() => set({ row: vars.row - 1 })}>
                ◀
              </button>
              <span>{t('vt.row', { n: vars.row + 1, total: csv.rows.length })}</span>
              <button disabled={vars.row >= csv.rows.length - 1} onClick={() => set({ row: vars.row + 1 })}>
                ▶
              </button>
            </div>
            <div className="csv-cols">
              {csv.headers.map((h, i) => (
                <div key={i}>
                  <code>{`{csv:${h || i + 1}}`}</code> <span className="muted">= {csv.rows[vars.row]?.[i] ?? ''}</span>
                </div>
              ))}
            </div>
          </>
        )}
        <label className="chk">
          <input type="checkbox" checked={vars.advance} onChange={(e) => set({ advance: e.target.checked })} /> {t('vt.advance')}
        </label>
        <div className="row">
          <span className="muted small">{t('vt.today', { d: expandVars('{date} {time}', vars, new Date(), getLang()) })}</span>
          <span className="spacer" />
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
