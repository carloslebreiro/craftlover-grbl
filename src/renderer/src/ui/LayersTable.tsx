import { useState } from 'react';
import type { Item, Layer, SubLayer } from '../core/types';
import { ImagePreview } from './ImagePreview';
import { kerfFromMeasurement } from '../core/kerf';
import { t, type Key } from '../i18n';
import { NumField } from './DesignBars';
import { PopupMenu, type MenuItem } from './Menus';

/** The settings of a layer that can be copied to another (not its identity, colour or switches). */
type LayerSettingsCopy = Omit<Layer, 'id' | 'name' | 'color' | 'enabled' | 'hidden'>;
const settingsOf = (l: Layer): LayerSettingsCopy => {
  const { id: _i, name: _n, color: _c, enabled: _e, hidden: _h, ...rest } = l;
  return rest;
};

/** Every cut setting of one layer (used in the Cut settings dialog). */
export function LayerSettings({ l, patch, airAssist }: { l: Layer; patch: (p: Partial<Layer>) => void; airAssist: boolean }) {
  const [kerfCalc, setKerfCalc] = useState<{ nominal: number; measured: number } | null>(null);
  return (
    <div className="grid2">
      <label>{t('lp.name')}</label>
      <input value={l.name} onChange={(e) => patch({ name: e.target.value })} />
      <label>{t('lp.mode')}</label>
      {/* Cut/score layers get air assist by default; engraving layers don't */}
      <select value={l.mode} onChange={(e) => patch({ mode: e.target.value as Layer['mode'], air: e.target.value === 'line' })}>
        <option value="line">{t('mode.line')}</option>
        <option value="fill">{t('mode.fill')}</option>
        <option value="image">{t('mode.image')}</option>
      </select>
      <label>{t('lp.speed')}</label>
      <NumField value={l.speed} min={1} step={100} onCommit={(v) => patch({ speed: Math.max(1, v) })} />
      <label>{t('lp.power')}</label>
      <NumField value={l.power} min={0} step={1} onCommit={(v) => patch({ power: Math.min(100, Math.max(0, v)) })} />
      <label>{t('lp.passes')}</label>
      <NumField value={l.passes} min={1} step={1} onCommit={(v) => patch({ passes: Math.max(1, Math.floor(v)) })} />
      <label>{t('lp.air')}</label>
      <div className="row">
        {/* Always editable; when the machine option is off the pump is not switched, so say so plainly */}
        <input type="checkbox" checked={!!l.air} onChange={(e) => patch({ air: e.target.checked })} />
        {l.air && !airAssist && <span className="air-warn">⚠ {t('lp.airOffTip')}</span>}
      </div>
      <label title={t('lt.outputTip')}>{t('lt.output')}</label>
      <input type="checkbox" checked={l.enabled} title={t('lt.outputTip')} onChange={(e) => patch({ enabled: e.target.checked })} />
      {l.toolLayer && <div className="muted small span2">{t('lt.toolLayerTip')}</div>}
      {l.mode === 'line' && (
        <>
          <label title={t('lp.tabsTip')}>{t('lp.tabs')}</label>
          <div className="row">
            <NumField value={l.tabCount ?? 0} min={0} step={1} title={t('lp.tabCount')} onCommit={(v) => patch({ tabCount: Math.max(0, Math.min(50, Math.round(v))) })} />
            <span className="muted">×</span>
            <NumField value={l.tabWidth ?? 0.5} min={0.05} step={0.1} title={t('lp.tabWidth')} onCommit={(v) => patch({ tabWidth: Math.min(10, v) })} />
            <span className="muted">mm</span>
          </div>
          <label title={t('lp.leadInTip')}>{t('lp.leadIn')}</label>
          <div className="row">
            <NumField value={l.leadIn ?? 0} min={0} step={0.5} title={t('lp.leadInTip')} onCommit={(v) => patch({ leadIn: Math.max(0, Math.min(10, v)) })} />
            <span className="muted">mm</span>
          </div>
          <label title={t('lp.overcutTip')}>{t('lp.overcut')}</label>
          <div className="row">
            <NumField value={l.overcut ?? 0} min={0} step={0.5} title={t('lp.overcutTip')} onCommit={(v) => patch({ overcut: Math.max(0, Math.min(10, v)) })} />
            <span className="muted">mm</span>
          </div>
          <label title={t('lp.perfTip')}>{t('lp.perf')}</label>
          <div className="row">
            <input type="checkbox" checked={!!l.perforate} title={t('lp.perfTip')} onChange={(e) => patch({ perforate: e.target.checked, perfOn: l.perfOn ?? 1, perfOff: l.perfOff ?? 1 })} />
            {l.perforate && (
              <>
                <NumField value={l.perfOn ?? 1} min={0.05} step={0.5} title={t('lp.perfOn')} onCommit={(v) => patch({ perfOn: Math.max(0.05, Math.min(100, v)) })} />
                <span className="muted" title={t('lp.perfOff')}>/</span>
                <NumField value={l.perfOff ?? 1} min={0.05} step={0.5} title={t('lp.perfOff')} onCommit={(v) => patch({ perfOff: Math.max(0.05, Math.min(100, v)) })} />
                <span className="muted">mm</span>
              </>
            )}
          </div>
          <label title={t('lp.kerfTip')}>{t('lp.kerf')}</label>
          <div className="row">
            <NumField value={l.kerf ?? 0} min={0} step={0.01} title={t('lp.kerfTip')} onCommit={(v) => patch({ kerf: Math.min(2, v) })} />
            <button className="tiny" title={t('lp.kerfCalc')} onClick={() => setKerfCalc(kerfCalc ? null : { nominal: 20, measured: 20 })}>
              📏
            </button>
          </div>
          {kerfCalc && (
            <div className="kerf-calc">
              <div className="muted">{t('lp.kerfHow')}</div>
              <div className="grid2">
                <label>{t('lp.kerfNominal')}</label>
                <NumField value={kerfCalc.nominal} min={1} step={1} onCommit={(v) => setKerfCalc({ ...kerfCalc, nominal: v })} />
                <label>{t('lp.kerfMeasured')}</label>
                <NumField value={kerfCalc.measured} min={0} step={0.01} onCommit={(v) => setKerfCalc({ ...kerfCalc, measured: v })} />
              </div>
              <div className="row">
                <span className="muted">{t('lp.kerfResult', { kerf: kerfFromMeasurement(kerfCalc.nominal, kerfCalc.measured).toFixed(3) })}</span>
                <button
                  className="go"
                  onClick={() => {
                    patch({ kerf: +kerfFromMeasurement(kerfCalc.nominal, kerfCalc.measured).toFixed(3) });
                    setKerfCalc(null);
                  }}
                >
                  {t('lp.kerfApply')}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      {l.mode !== 'line' && (
        <>
          <label>{t('lp.interval')}</label>
          <div className="row">
            <NumField value={l.lineInterval} min={0.03} step={0.01} onCommit={(v) => patch({ lineInterval: Math.max(0.03, v) })} />
            <span className="muted" style={{ whiteSpace: 'nowrap' }}>mm =</span>
            {/* Same setting as dots per inch */}
            <NumField value={Math.round(25.4 / l.lineInterval)} min={10} step={10} title={t('lp.dpiTip')} onCommit={(v) => v > 0 && patch({ lineInterval: Math.max(0.03, +(25.4 / v).toFixed(4)) })} />
            <span className="muted">DPI</span>
          </div>
          <label>{t('lp.overscan')}</label>
          <NumField value={l.overscan} min={0} step={0.5} onCommit={(v) => patch({ overscan: Math.max(0, v) })} />
          <label title={t('lp.bidirTip')}>{t('lp.bidir')}</label>
          <input type="checkbox" checked={l.bidirectional} title={t('lp.bidirTip')} onChange={(e) => patch({ bidirectional: e.target.checked })} />
          <label title={t('lp.fastWsTip')}>{t('lp.fastWs')}</label>
          <input type="checkbox" checked={!!l.fastWhitespace} title={t('lp.fastWsTip')} onChange={(e) => patch({ fastWhitespace: e.target.checked })} />
        </>
      )}
      {l.mode === 'fill' && (
        <>
          <label title={t('lp.outlineTip')}>{t('lp.outline')}</label>
          <input type="checkbox" checked={!!l.outline} title={t('lp.outlineTip')} onChange={(e) => patch({ outline: e.target.checked })} />
          <label title={t('lp.angleTip')}>{t('lp.angle')}</label>
          <NumField value={l.scanAngle ?? 0} step={15} title={t('lp.angleTip')} onCommit={(v) => patch({ scanAngle: ((((v % 180) + 180) % 180) || 0) })} />
          <label title={t('lp.smartTip')}>{t('lp.smart')}</label>
          <input
            type="checkbox"
            checked={l.smartScan !== false}
            disabled={!!l.crossHatch || !!l.scanAngle}
            title={t('lp.smartTip')}
            onChange={(e) => patch({ smartScan: e.target.checked ? undefined : false })}
          />
          <label title={t('lp.crossTip')}>{t('lp.cross')}</label>
          <input type="checkbox" checked={!!l.crossHatch} title={t('lp.crossTip')} onChange={(e) => patch({ crossHatch: e.target.checked })} />
          <label title={t('lp.fillAllTip')}>{t('lp.fillAll')}</label>
          <input type="checkbox" checked={!!l.fillAll} title={t('lp.fillAllTip')} onChange={(e) => patch({ fillAll: e.target.checked })} />
        </>
      )}
      {l.mode === 'image' && (
        <>
          <label>{t('lp.dither')}</label>
          <select value={l.dither} onChange={(e) => patch({ dither: e.target.value as Layer['dither'] })}>
            <option value="floyd">{t('dither.floyd')}</option>
            <option value="jarvis">{t('dither.jarvis')}</option>
            <option value="stucki">{t('dither.stucki')}</option>
            <option value="burkes">{t('dither.burkes')}</option>
            <option value="sierra">{t('dither.sierra')}</option>
            <option value="sierraLite">{t('dither.sierraLite')}</option>
            <option value="atkinson">{t('dither.atkinson')}</option>
            <option value="ordered">{t('dither.ordered')}</option>
            <option value="threshold">{t('dither.threshold')}</option>
            <option value="grayscale">{t('dither.grayscale')}</option>
            <option value="halftone">{t('dither.halftone')}</option>
            <option value="newsprint">{t('dither.newsprint')}</option>
            <option value="sketch">{t('dither.sketch')}</option>
          </select>
          {(l.dither === 'halftone' || l.dither === 'newsprint') && (
            <>
              <label title={t('lp.cellTip')}>{t('lp.cell')}</label>
              <NumField value={l.halftoneCell ?? 1} min={0.2} step={0.1} title={t('lp.cellTip')} onCommit={(v) => patch({ halftoneCell: Math.min(10, Math.max(0.2, v)) })} />
              <label>{t('lp.cellAngle')}</label>
              <NumField value={l.halftoneAngle ?? (l.dither === 'halftone' ? 45 : 0)} step={15} onCommit={(v) => patch({ halftoneAngle: ((v % 180) + 180) % 180 })} />
            </>
          )}
          <label title={t('lp.whiteCutTip')}>{t('lp.whiteCut')}</label>
          <div className="row">
            <input type="range" min={200} max={255} value={l.whiteCut ?? 245} title={t('lp.whiteCutTip')} onChange={(e) => patch({ whiteCut: +e.target.value })} />
            <span className="muted mono">{(l.whiteCut ?? 245) >= 255 ? t('lp.whiteCutOff') : l.whiteCut ?? 245}</span>
          </div>
          <label title={t('lp.negativeTip')}>{t('lp.negative')}</label>
          <input type="checkbox" checked={!!l.negative} title={t('lp.negativeTip')} onChange={(e) => patch({ negative: e.target.checked })} />
          <label>{t('lp.brightness')}</label>
          <div className="row">
            <input type="range" min={-100} max={100} value={l.brightness ?? 0} onChange={(e) => patch({ brightness: +e.target.value })} />
            <span className="muted mono">{l.brightness ?? 0}</span>
          </div>
          <label>{t('lp.contrast')}</label>
          <div className="row">
            <input type="range" min={-100} max={100} value={l.contrast ?? 0} onChange={(e) => patch({ contrast: +e.target.value })} />
            <span className="muted mono">{l.contrast ?? 0}</span>
          </div>
          <label title={t('lp.gammaTip')}>{t('lp.gamma')}</label>
          <div className="row">
            <input type="range" min={0.2} max={3} step={0.05} value={l.gamma ?? 1} title={t('lp.gammaTip')} onChange={(e) => patch({ gamma: +e.target.value })} />
            <span className="muted mono">{(l.gamma ?? 1).toFixed(2)}</span>
          </div>
          <label />
          <button className="tiny" onClick={() => patch({ negative: false, brightness: 0, contrast: 0, gamma: 1 })}>
            {t('lp.adjustReset')}
          </button>
          {(l.dither === 'threshold' || l.dither === 'sketch') && (
            <>
              <label title={l.dither === 'sketch' ? t('lp.sketchTip') : undefined}>{t(l.dither === 'sketch' ? 'lp.sketchLevel' : 'lp.threshold')}</label>
              <input type="range" min={1} max={254} value={l.threshold} onChange={(e) => patch({ threshold: +e.target.value })} />
            </>
          )}
          {l.dither === 'grayscale' && (
            <>
              <label>{t('lp.minPower')}</label>
              <NumField value={l.minPower} min={0} step={1} onCommit={(v) => patch({ minPower: Math.min(l.power, Math.max(0, v)) })} />
            </>
          )}
        </>
      )}
      <label title={t('lp.m3Tip')}>{t('lp.m3')}</label>
      <input type="checkbox" checked={!!l.constantPower} title={t('lp.m3Tip')} onChange={(e) => patch({ constantPower: e.target.checked })} />
      {!l.toolLayer && l.mode !== 'image' && <SubLayers l={l} patch={patch} />}
    </div>
  );
}

/** Sub-layers: more operations on the same objects after the layer itself (e.g. fill, then cut the outline) */
function SubLayers({ l, patch }: { l: Layer; patch: (p: Partial<Layer>) => void }) {
  const subs = l.subs ?? [];
  const set = (i: number, p: Partial<SubLayer>) => patch({ subs: subs.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const add = () =>
    patch({
      subs: [...subs, { id: Math.random().toString(36).slice(2), mode: l.mode === 'fill' ? 'line' : 'fill', speed: l.mode === 'fill' ? 1000 : 6000, power: l.mode === 'fill' ? 60 : 30, passes: 1, enabled: true }],
    });
  return (
    <div className="span2 sub-layers">
      <div className="row">
        <b title={t('sub.tip')}>{t('sub.title')}</b>
        <span className="muted small">{t('sub.tip')}</span>
      </div>
      {subs.map((s, i) => (
        <div key={s.id} className="sub-row">
          <input type="checkbox" checked={s.enabled} title={t('lt.outputTip')} onChange={(e) => set(i, { enabled: e.target.checked })} />
          <select value={s.mode} onChange={(e) => set(i, { mode: e.target.value as SubLayer['mode'] })}>
            <option value="line">{t('mode.line')}</option>
            <option value="fill">{t('mode.fill')}</option>
          </select>
          <NumField value={s.speed} min={1} step={100} title={t('lp.speed')} onCommit={(v) => set(i, { speed: Math.max(1, v) })} />
          <NumField value={s.power} min={0} step={1} title={t('lp.power')} onCommit={(v) => set(i, { power: Math.min(100, Math.max(0, v)) })} />
          <NumField value={s.passes} min={1} step={1} title={t('lp.passes')} onCommit={(v) => set(i, { passes: Math.max(1, Math.floor(v)) })} />
          {s.mode === 'fill' ? (
            <NumField value={s.lineInterval ?? l.lineInterval} min={0.03} step={0.01} title={t('lp.interval')} onCommit={(v) => set(i, { lineInterval: Math.max(0.03, v) })} />
          ) : (
            <span />
          )}
          <button className="tiny" title={t('sub.delete')} onClick={() => patch({ subs: subs.filter((_, k) => k !== i) })}>
            ✕
          </button>
        </div>
      ))}
      {subs.length > 0 && <div className="muted small">{t('sub.cols')}</div>}
      <button onClick={add} disabled={subs.length >= 4}>
        + {t('sub.add')}
      </button>
    </div>
  );
}

/** Cut settings of every layer, one at a time (double-click a layer to open it). */
export function CutSettingsDialog(p: {
  layers: Layer[];
  initial: string;
  patch: (id: string, patch: Partial<Layer>) => void;
  airAssist: boolean;
  fromLib: (l: Layer) => void;
  toLib: (l: Layer) => void;
  /** Save this layer's settings as the default for new layers of its colour */
  saveColorDefault: (l: Layer) => void;
  hasColorDefault: (color: string) => boolean;
  /** All objects (image layers show a live preview of their pictures) */
  items?: Item[];
  onClose: () => void;
}) {
  const [id, setId] = useState(p.initial);
  const l = p.layers.find((x) => x.id === id) ?? p.layers[0];
  if (!l) return null;
  return (
    <div className="modal-bg" onMouseDown={p.onClose}>
      <div className={`modal cut-settings ${l.mode === 'image' && p.items ? 'with-preview' : ''}`} onMouseDown={(e) => e.stopPropagation()}>
        <h3>{t('lt.dialogTitle')}</h3>
        <div className="cut-settings-body">
          <div className="cut-settings-list">
            {p.layers.map((x) => (
              <button key={x.id} className={x.id === l.id ? 'sel' : ''} onClick={() => setId(x.id)}>
                <span className="swatch" style={{ background: x.color }} /> {x.name}
              </button>
            ))}
          </div>
          <div className="cut-settings-form">
            <LayerSettings key={l.id} l={l} patch={(x) => p.patch(l.id, x)} airAssist={p.airAssist} />
            <div className="row wrap">
              <button onClick={() => p.fromLib(l)}>📚 {t('layers.fromLib')}</button>
              <button onClick={() => p.toLib(l)}>⤴ {t('layers.toLib')}</button>
              <button onClick={() => p.saveColorDefault(l)} title={t('cd.tip')}>
                <span className="swatch" style={{ background: l.color }} /> {t('cd.save')}
              </button>
              {p.hasColorDefault(l.color) && <span className="muted small">✓ {t('cd.has')}</span>}
            </div>
          </div>
          {l.mode === 'image' && p.items && (
            <div className="cut-settings-preview">
              <ImagePreview layer={l} items={p.items} />
            </div>
          )}
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="go" onClick={p.onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The layers as a table (runs top to bottom): mode, speed/power and the Output / Show / Air
 * switches on every row; a click makes a layer current, a double-click opens its cut settings,
 * a right-click opens its menu. The current layer's main values are editable under the table.
 */
export function LayersTable(p: {
  layers: Layer[];
  counts: Record<string, number>;
  activeId: string;
  setActive: (id: string) => void;
  patch: (id: string, patch: Partial<Layer>) => void;
  setAll: (fn: (l: Layer) => Partial<Layer>) => void;
  reset: () => void;
  add: () => void;
  remove: (id: string) => void;
  move: (from: number, to: number) => void;
  openSettings: (id: string) => void;
  selectObjects: (id: string) => void;
  airAssist: boolean;
}) {
  const { layers, patch } = p;
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [copied, setCopied] = useState<LayerSettingsCopy | null>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string } | null>(null);
  const cur = layers.find((l) => l.id === p.activeId) ?? layers[0];
  const idx = cur ? layers.indexOf(cur) : -1;

  const rowMenu = (l: Layer): MenuItem[] => {
    const i = layers.indexOf(l);
    return [
      { label: t('lt.settings'), action: () => p.openSettings(l.id) },
      { label: t('lt.selectObjects', { n: p.counts[l.id] ?? 0 }), action: () => p.selectObjects(l.id), disabled: !p.counts[l.id] },
      { sep: true },
      { label: t('lt.onlyThis'), action: () => p.setAll((x) => ({ enabled: x.id === l.id })) },
      { label: t('lt.enableAll'), action: () => p.setAll(() => ({ enabled: true })) },
      { label: l.hidden ? t('lt.show') : t('lt.hide'), action: () => patch(l.id, { hidden: !l.hidden }) },
      { label: t('lt.hideOthers'), action: () => p.setAll((x) => ({ hidden: x.id !== l.id })) },
      { label: t('lt.showAll'), action: () => p.setAll(() => ({ hidden: false })) },
      { sep: true },
      { label: t('lt.copy'), action: () => setCopied(settingsOf(l)) },
      { label: t('lt.paste'), action: () => copied && patch(l.id, copied), disabled: !copied },
      { sep: true },
      { label: t('layers.up'), action: () => p.move(i, i - 1), disabled: i === 0 },
      { label: t('layers.down'), action: () => p.move(i, i + 1), disabled: i === layers.length - 1 },
      { label: t('layers.delete'), action: () => p.remove(l.id) },
    ];
  };

  return (
    <div className="layers-table">
      <div className="row layers-tools">
        <button title={t('layers.add')} onClick={p.add}>
          ＋
        </button>
        <button title={t('lt.copy')} disabled={!cur} onClick={() => cur && setCopied(settingsOf(cur))}>
          ⧉
        </button>
        <button title={t('lt.paste')} disabled={!cur || !copied} onClick={() => cur && copied && patch(cur.id, copied)}>
          📋
        </button>
        <button title={t('layers.up')} disabled={idx <= 0} onClick={() => p.move(idx, idx - 1)}>
          ▲
        </button>
        <button title={t('layers.down')} disabled={idx < 0 || idx >= layers.length - 1} onClick={() => p.move(idx, idx + 1)}>
          ▼
        </button>
        <button title={t('layers.delete')} disabled={!cur} onClick={() => cur && p.remove(cur.id)}>
          🗑
        </button>
        <span className="spacer" />
        <button title={t('layers.resetTip')} onClick={p.reset}>
          {t('layers.reset')}
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>{t('lt.layer')}</th>
            <th>{t('lt.mode')}</th>
            <th>{t('lt.speedPower')}</th>
            <th title={t('lt.outputTip')}>{t('lt.output')}</th>
            <th title={t('lt.showTip')}>{t('lt.showCol')}</th>
            <th title={t('lp.air')}>{t('lt.air')}</th>
          </tr>
        </thead>
        <tbody>
          {layers.map((l, i) => (
            <tr
              key={l.id}
              className={`${l.id === cur?.id ? 'cur' : ''} ${dragOver === i && dragFrom !== i ? 'drop' : ''} ${l.enabled ? '' : 'off'}`}
              draggable
              title={t('lt.rowTip')}
              onClick={() => p.setActive(l.id)}
              onDoubleClick={() => p.openSettings(l.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                p.setActive(l.id);
                setMenu({ x: e.clientX, y: e.clientY, id: l.id });
              }}
              onDragStart={(e) => {
                setDragFrom(i);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(i);
              }}
              onDragEnd={() => {
                setDragFrom(null);
                setDragOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null && dragFrom !== i) p.move(dragFrom, i);
                setDragFrom(null);
                setDragOver(null);
              }}
            >
              <td className="order">{i + 1}</td>
              <td className="name">
                <span className="swatch" style={{ background: l.color }} /> <span className="nm">{l.name}</span>
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <select
                  className="mode"
                  title={t(`mode.${l.mode}` as Key)}
                  value={l.mode}
                  onChange={(e) => {
                    p.setActive(l.id);
                    patch(l.id, { mode: e.target.value as Layer['mode'], air: e.target.value === 'line' });
                  }}
                >
                  <option value="line">{t('mode.short.line')}</option>
                  <option value="fill">{t('mode.short.fill')}</option>
                  <option value="image">{t('mode.short.image')}</option>
                </select>
              </td>
              <td className="sp">
                {l.toolLayer ? <span className="muted">{t('lt.toolLayer')}</span> : `${l.speed} · ${l.power}%${l.passes > 1 ? ` ×${l.passes}` : ''}`}
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={l.enabled && !l.toolLayer}
                  disabled={l.toolLayer}
                  title={l.toolLayer ? t('lt.toolLayerTip') : t('lt.outputTip')}
                  onChange={(e) => patch(l.id, { enabled: e.target.checked })}
                />
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <button className={`eye ${l.hidden ? 'off' : ''}`} title={t('lt.showTip')} onClick={() => patch(l.id, { hidden: !l.hidden })}>
                  {l.hidden ? '◌' : '👁'}
                </button>
              </td>
              <td onClick={(e) => e.stopPropagation()}>
                <input type="checkbox" checked={!!l.air} title={l.air && !p.airAssist ? t('lp.airOffTip') : t('lp.air')} onChange={(e) => patch(l.id, { air: e.target.checked })} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {cur && (
        <div className="layer-quick">
          <div className="row">
            <span className="swatch" style={{ background: cur.color }} />
            <b className="nm">{cur.name}</b>
            <span className="spacer" />
            <button onClick={() => p.openSettings(cur.id)}>⚙ {t('lt.settings')}</button>
          </div>
          <div className="grid4">
            <label>{t('lp.speed')}</label>
            <NumField value={cur.speed} min={1} step={100} onCommit={(v) => patch(cur.id, { speed: Math.max(1, v) })} />
            <label>{t('lp.power')}</label>
            <NumField value={cur.power} min={0} step={1} onCommit={(v) => patch(cur.id, { power: Math.min(100, Math.max(0, v)) })} />
            <label>{t('lp.passes')}</label>
            <NumField value={cur.passes} min={1} step={1} onCommit={(v) => patch(cur.id, { passes: Math.max(1, Math.floor(v)) })} />
            {cur.mode !== 'line' ? (
              <>
                <label>{t('lt.interval')}</label>
                <NumField value={cur.lineInterval} min={0.03} step={0.01} onCommit={(v) => patch(cur.id, { lineInterval: Math.max(0.03, v) })} />
              </>
            ) : (
              <>
                <label>{t('lp.kerf')}</label>
                <NumField value={cur.kerf ?? 0} min={0} step={0.01} onCommit={(v) => patch(cur.id, { kerf: Math.min(2, Math.max(0, v)) })} />
              </>
            )}
          </div>
        </div>
      )}
      <div className="muted">{t('lt.hint')}</div>
      {menu && (() => {
        const l = layers.find((x) => x.id === menu.id);
        return l ? <PopupMenu items={rowMenu(l)} x={menu.x} y={menu.y} onClose={() => setMenu(null)} /> : null;
      })()}
    </div>
  );
}
