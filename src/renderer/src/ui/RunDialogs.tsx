import { useEffect, useState } from 'react';
import { calibrateSteps, changedLines, OVR, parseSettingsText, SETTING_INFO, settingIds, settingsText, validValue } from '../core/grblSettings';
import { DEFAULT_OPTIMIZE, userLines, type OptimizeOptions } from '../core/optimize';
import type { GrblStatus } from '../machine/useGrbl';
import { errorText, t, type Key } from '../i18n';
import { NumField } from './DesignBars';

// ---------- Live speed / power overrides ----------
/**
 * Speed and laser power override while a job runs (GRBL real-time commands, they act at once).
 * Click = ±10 %, Shift+click = ±1 %. GRBL keeps the value until a reset; every job starts at 100 %.
 */
export function OverrideBar({ ov, disabled }: { ov: GrblStatus['ov']; disabled: boolean }) {
  const rt = (b: number) => window.laser.realtime(b).catch(() => {});
  const row = (label: string, v: number | undefined, codes: { reset: number; p10: number; m10: number; p1: number; m1: number }) => (
    <span className={`ovr ${v !== undefined && v !== 100 ? 'changed' : ''}`}>
      {label} <b>{v ?? 100}%</b>
      <button className="tiny" disabled={disabled} onClick={(e) => rt(e.shiftKey ? codes.m1 : codes.m10)}>
        −
      </button>
      <button className="tiny" disabled={disabled} onClick={(e) => rt(e.shiftKey ? codes.p1 : codes.p10)}>
        +
      </button>
      <button className="tiny" disabled={disabled || v === undefined || v === 100} onClick={() => rt(codes.reset)} title={t('ovr.reset')}>
        ↺
      </button>
    </span>
  );
  return (
    <span className="ovr-bar" title={t('ovr.tip')}>
      {row(t('ovr.speed'), ov?.feed, { reset: OVR.feedReset, p10: OVR.feedPlus10, m10: OVR.feedMinus10, p1: OVR.feedPlus1, m1: OVR.feedMinus1 })}
      {row(t('ovr.power'), ov?.power, { reset: OVR.powerReset, p10: OVR.powerPlus10, m10: OVR.powerMinus10, p1: OVR.powerPlus1, m1: OVR.powerMinus1 })}
    </span>
  );
}

// ---------- Cut optimisation ----------
const OPT_KEYS: (keyof OptimizeOptions)[] = ['nearest', 'insideFirst', 'bestStart', 'bestDirection', 'byObject', 'removeOverlap'];

export function OptimizeDialog({ value, onChange, onClose }: { value: OptimizeOptions; onChange: (v: OptimizeOptions) => void; onClose: () => void }) {
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h3>⇄ {t('opt.title')}</h3>
        <p className="muted small">{t('opt.help')}</p>
        {OPT_KEYS.map((k) => (
          <label key={k} className="chk opt-row" title={t(`opt.${k}Tip` as Key)}>
            <input type="checkbox" checked={value[k]} onChange={(e) => onChange({ ...value, [k]: e.target.checked })} />
            <span>
              {t(`opt.${k}` as Key)}
              <span className="muted small"> — {t(`opt.${k}Tip` as Key)}</span>
            </span>
          </label>
        ))}
        <div className="row">
          <button onClick={() => onChange({ ...DEFAULT_OPTIMIZE })}>{t('opt.reset')}</button>
          <span className="spacer" />
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Checklist before a job ----------
export function ChecklistDialog({ message, items, onOk, onCancel }: { message: string; items: string[]; onOk: () => void; onCancel: () => void }) {
  const [ticked, setTicked] = useState<boolean[]>(() => items.map(() => false));
  const all = ticked.every(Boolean);
  return (
    <div className="modal-bg">
      <div className="modal checklist" onMouseDown={(e) => e.stopPropagation()}>
        <h3>☑ {t('chk.title')}</h3>
        <div className="pre-wrap">{message}</div>
        <div className="check-items">
          {items.map((it, i) => (
            <label key={i} className="chk">
              <input type="checkbox" checked={ticked[i]} onChange={(e) => setTicked((a) => a.map((v, k) => (k === i ? e.target.checked : v)))} /> {it}
            </label>
          ))}
        </div>
        <div className="row">
          {!all && <span className="muted small">{t('chk.all')}</span>}
          <span className="spacer" />
          <button onClick={onCancel}>{t('common.cancel')}</button>
          <button className="go" disabled={!all} onClick={onOk}>
            ▶ {t('chk.start')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Macros ----------
export interface Macro {
  name: string;
  gcode: string;
}
export const MAX_MACROS = 12;

export function normalizeMacros(v: unknown): Macro[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((m) => m && typeof m === 'object')
    .slice(0, MAX_MACROS)
    .map((m) => ({ name: String((m as Macro).name ?? '').slice(0, 40), gcode: String((m as Macro).gcode ?? '').slice(0, 4000) }));
}

/** Macro buttons (Move tab). Ctrl+Shift+1…9 runs the first nine. */
export function MacroPanel({ macros, disabled, run, edit }: { macros: Macro[]; disabled: boolean; run: (m: Macro) => void; edit: () => void }) {
  return (
    <section className="panel">
      <h3>
        {t('mac.title')}
        <button className="tiny" style={{ float: 'right' }} onClick={edit} title={t('mac.edit')}>
          ✎
        </button>
      </h3>
      {macros.length === 0 ? (
        <p className="muted small">{t('mac.none')}</p>
      ) : (
        <div className="macro-grid">
          {macros.map((m, i) => (
            <button
              key={i}
              disabled={disabled || !userLines(m.gcode).length}
              onClick={() => run(m)}
              title={`${userLines(m.gcode).join(' · ') || t('mac.empty')}${i < 9 ? `\n${t('mac.shortcut', { n: i + 1 })}` : ''}`}
            >
              {m.name || t('mac.newName', { n: i + 1 })}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function MacroDialog({ macros, onChange, onClose }: { macros: Macro[]; onChange: (m: Macro[]) => void; onClose: () => void }) {
  const set = (i: number, p: Partial<Macro>) => onChange(macros.map((m, k) => (k === i ? { ...m, ...p } : m)));
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal macro-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <h3>⌘ {t('mac.title')}</h3>
        <p className="muted small">{t('mac.none')}</p>
        <div className="macro-list">
          {macros.map((m, i) => (
            <div key={i} className="macro-row">
              <div className="row">
                <span className="muted">{i < 9 ? t('mac.shortcut', { n: i + 1 }) : `#${i + 1}`}</span>
                <input value={m.name} placeholder={t('mac.newName', { n: i + 1 })} maxLength={40} onChange={(e) => set(i, { name: e.target.value })} />
                <button className="tiny" onClick={() => onChange(macros.filter((_, k) => k !== i))} title={t('mac.delete')}>
                  🗑
                </button>
              </div>
              <textarea rows={3} spellCheck={false} placeholder={t('mac.gcode')} value={m.gcode} onChange={(e) => set(i, { gcode: e.target.value })} />
            </div>
          ))}
        </div>
        <div className="row">
          <button disabled={macros.length >= MAX_MACROS} onClick={() => onChange([...macros, { name: '', gcode: '' }])}>
            + {t('mac.add')}
          </button>
          <span className="spacer" />
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- GRBL settings ($$) ----------
export function GrblSettingsDialog({
  connected,
  busy,
  send,
  onClose,
  demo,
}: {
  connected: boolean;
  busy: boolean;
  send: (lines: string[]) => Promise<void>;
  onClose: () => void;
  /** Snapshot tests: settings to show without a machine */
  demo?: Record<string, string>;
}) {
  const [cur, setCur] = useState<Record<string, string> | null>(demo ?? null);
  const [edit, setEdit] = useState<Record<string, string>>(demo ? { ...demo, $100: '81.2' } : {});
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [cal, setCal] = useState<{ axis: 'X' | 'Y'; cmd: number; meas: number }>({ axis: 'X', cmd: 100, meas: 100 });

  const read = async () => {
    if (!connected || busy) return;
    setLoading(true);
    setMsg('');
    try {
      const s = await window.laser.readSettings();
      setCur(s);
      setEdit({ ...s });
    } catch (e) {
      setMsg(t('gs.readFailed', { msg: errorText(e) }));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    read();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lines = cur ? changedLines(cur, edit) : [];
  const write = async () => {
    if (!lines.length || busy) return;
    if (!confirm(t('gs.writeConfirm', { n: lines.length, lines: lines.join('\n') }))) return;
    await send(lines);
    await read();
  };
  const backup = async () => {
    if (!cur) return;
    await window.laser.saveText('grbl-settings.txt', settingsText(cur, t('gs.backupHeader', { date: new Date().toLocaleString() })), 'settings');
  };
  const restore = async () => {
    try {
      const f = await window.laser.openText('settings');
      if (!f || !cur) return;
      const s = parseSettingsText(f.text);
      const known = Object.keys(s).filter((k) => k in cur);
      setEdit((e) => ({ ...e, ...Object.fromEntries(known.map((k) => [k, s[k]])) }));
      setMsg(t('gs.restored', { n: known.length }));
    } catch (e) {
      alert(errorText(e));
    }
  };

  const stepsId = cal.axis === 'X' ? '$100' : '$101';
  const calNew = calibrateSteps(Number(edit[stepsId] ?? cur?.[stepsId]), cal.cmd, cal.meas);
  const name = (id: string) => {
    const info = SETTING_INFO[id];
    if (!info) return t('gs.unknown');
    return t(`gs.${info.key}` as Key, { axis: info.axis ?? '' });
  };

  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal grbl-settings" onMouseDown={(e) => e.stopPropagation()}>
        <h3>⚙ {t('gs.title')}</h3>
        {!connected && <p className="muted">{t('gs.notConnected')}</p>}
        {busy && <p className="warn-text">{t('gs.busy')}</p>}
        {loading && <p className="muted">{t('gs.loading')}</p>}
        {msg && <p className="muted">{msg}</p>}
        {cur && (
          <div className="gs-table-wrap">
            <table className="gs-table">
              <thead>
                <tr>
                  <th>{t('gs.colId')}</th>
                  <th>{t('gs.colName')}</th>
                  <th>{t('gs.colValue')}</th>
                </tr>
              </thead>
              <tbody>
                {settingIds(cur).map((id) => {
                  const v = edit[id] ?? '';
                  const ok = validValue(v);
                  const changed = ok && Number(v) !== Number(cur[id]);
                  return (
                    <tr key={id} className={changed ? 'changed' : ''}>
                      <td className="mono">{id}</td>
                      <td>{name(id)}</td>
                      <td>
                        <input className={`num ${ok ? '' : 'bad'}`} value={v} title={ok ? `${id}=${cur[id]}` : t('gs.invalid')} onChange={(e) => setEdit((s) => ({ ...s, [id]: e.target.value }))} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {cur && (
          <>
            <h4>{t('gs.calTitle')}</h4>
            <p className="muted small">{t('gs.calHelp')}</p>
            <div className="gs-cal">
              <label>{t('gs.calAxis')}</label>
              <select value={cal.axis} onChange={(e) => setCal({ ...cal, axis: e.target.value as 'X' | 'Y' })}>
                <option>X</option>
                <option>Y</option>
              </select>
              <label>{t('gs.calCommanded')}</label>
              <NumField value={cal.cmd} min={0.1} step={10} onCommit={(v) => setCal({ ...cal, cmd: v })} />
              <label>{t('gs.calMeasured')}</label>
              <NumField value={cal.meas} min={0.1} step={1} onCommit={(v) => setCal({ ...cal, meas: v })} />
            </div>
            <div className="row">
              <span>{Number.isFinite(calNew) ? t('gs.calResult', { id: stepsId, v: calNew }) : '—'}</span>
              <button disabled={!Number.isFinite(calNew)} onClick={() => setEdit((s) => ({ ...s, [stepsId]: String(calNew) }))}>
                {t('gs.calUse')}
              </button>
            </div>
          </>
        )}
        <div className="row wrap">
          <button onClick={read} disabled={!connected || busy || loading}>
            ⟳ {t('gs.read')}
          </button>
          <button onClick={backup} disabled={!cur}>
            ⤓ {t('gs.backup')}
          </button>
          <button onClick={restore} disabled={!cur}>
            ⤒ {t('gs.restore')}
          </button>
          <span className="spacer" />
          <button className="warn" onClick={write} disabled={!lines.length || busy || !connected}>
            {t('gs.write', { n: lines.length })}
          </button>
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
