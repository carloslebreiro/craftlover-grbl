import { useState } from 'react';
import type { MachineProfile } from '../core/types';
import { grblFacts } from '../core/machines';
import { errorText, t } from '../i18n';
import { NumField } from './DesignBars';
import { clampFireMax, FIRE_MAX_RANGE, ScanOffsetTable } from './Panels';
import { RotarySection } from './LaserTools';

/** Machine profile: bed, controller and safety settings that rarely change. */
export function MachineDialog({
  machine: m,
  setMachine,
  onClose,
  send,
  canMove = false,
  machines = [],
  onSwitch,
  onDelete,
  onAdd,
  connected = false,
  locked = false,
}: {
  machine: MachineProfile;
  setMachine: (m: MachineProfile) => void;
  onClose: () => void;
  /** Send G-code (rotary test); only while the machine can move */
  send?: (lines: string[]) => void;
  canMove?: boolean;
  /** Every saved machine, and switching / removing / adding one */
  machines?: MachineProfile[];
  onSwitch?: (id: string) => void;
  onDelete?: (id: string) => void;
  onAdd?: () => void;
  connected?: boolean;
  /** A job runs: no switching */
  locked?: boolean;
}) {
  const set = (p: Partial<MachineProfile>) => setMachine({ ...m, ...p });
  const [readMsg, setReadMsg] = useState<{ text: string; laserOff: boolean } | null>(null);
  /** Take the work area, S max and G0 speed from the controller's own settings */
  async function readFromMachine() {
    try {
      const f = grblFacts(await window.laser.readSettings());
      if (f.empty) return setReadMsg({ text: t('mach.readNothing'), laserOff: false });
      setMachine({ ...m, ...f.patch });
      const p = f.patch;
      setReadMsg({
        text: t('mach.readDone', { w: p.bedW ?? m.bedW, h: p.bedH ?? m.bedH, s: p.sMax ?? m.sMax, v: p.travelSpeed ?? m.travelSpeed }),
        laserOff: f.laserModeOff,
      });
    } catch (e) {
      setReadMsg({ text: t('mach.readFailed', { msg: errorText(e) }), laserOff: false });
    }
  }
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal machine-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <h3>⚙ {t('ms.title')}</h3>
        {onSwitch && (
          <div className="row wrap machine-pick">
            <select value={m.id} disabled={locked} onChange={(e) => onSwitch(e.target.value)} title={t('mach.pickTip')}>
              {machines.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} · {x.laser}
                </option>
              ))}
            </select>
            <button onClick={onAdd} disabled={locked}>
              ＋ {t('mach.add')}
            </button>
            <button onClick={() => onDelete?.(m.id!)} disabled={locked || machines.length < 2} title={t('mach.deleteTip')}>
              🗑
            </button>
            <button onClick={readFromMachine} disabled={!connected || locked} title={t('mach.readTip')}>
              ⇩ {t('mach.read')}
            </button>
          </div>
        )}
        {readMsg && (
          <div className="muted small machine-read">
            {readMsg.text}
            {readMsg.laserOff && (
              <div className="warn-text">
                ⚠ {t('mach.laserModeOff')}{' '}
                <button onClick={() => (send?.(['$32=1']), setReadMsg({ ...readMsg, laserOff: false }))} disabled={!connected || locked}>
                  {t('mach.laserModeFix')}
                </button>
              </div>
            )}
          </div>
        )}
        <h4>{t('ms.machine')}</h4>
        <div className="grid2">
          <label>{t('jobp.machine')}</label>
          <input value={m.name} onChange={(e) => set({ name: e.target.value })} />
          <label>{t('jobp.laser')}</label>
          <input value={m.laser} onChange={(e) => set({ laser: e.target.value })} />
          <label>{t('jobp.bed')}</label>
          <div className="row">
            <NumField value={m.bedW} min={10} step={10} onCommit={(v) => set({ bedW: Math.max(10, v) })} />
            <NumField value={m.bedH} min={10} step={10} onCommit={(v) => set({ bedH: Math.max(10, v) })} />
          </div>
          <label title={t('ms.sMaxTip')}>{t('jobp.sMax')}</label>
          <NumField value={m.sMax} min={1} step={100} onCommit={(v) => set({ sMax: Math.max(1, Math.round(v)) })} />
          <label title={t('jobp.airAssistTip')}>{t('jobp.airAssist')}</label>
          <input type="checkbox" checked={!!m.airAssist} title={t('jobp.airAssistTip')} onChange={(e) => set({ airAssist: e.target.checked })} />
          <label title={t('ms.travelTip')}>{t('ms.travel')}</label>
          <NumField value={m.travelSpeed} min={100} step={500} title={t('ms.travelTip')} onCommit={(v) => set({ travelSpeed: Math.min(100000, Math.max(100, Math.round(v))) })} />
          <label title={t('ms.homeOnConnectTip')}>{t('ms.homeOnConnect')}</label>
          <input type="checkbox" checked={!!m.homeOnConnect} title={t('ms.homeOnConnectTip')} onChange={(e) => set({ homeOnConnect: e.target.checked })} />
        </div>
        <h4>{t('ms.frameFire')}</h4>
        <div className="grid2">
          <label>{t('jobp.frameSpeed')}</label>
          <NumField value={m.frameSpeed} min={100} step={100} onCommit={(v) => set({ frameSpeed: Math.max(100, v) })} />
          <label>{t('jobp.framePower')}</label>
          <NumField value={m.framePower} min={0} step={0.5} onCommit={(v) => set({ framePower: Math.min(5, Math.max(0, v)) })} />
          <label>{t('jobp.firePower')}</label>
          <NumField value={m.firePower ?? 3} min={1} step={1} onCommit={(v) => set({ firePower: Math.min(10, Math.max(1, Math.round(v) || 1)) })} />
          <label title={t('jobp.fireMaxTip')}>{t('jobp.fireMax')}</label>
          <NumField value={m.fireMaxS ?? 60} step={10} min={FIRE_MAX_RANGE.min} title={t('jobp.fireMaxTip')} onCommit={(v) => set({ fireMaxS: clampFireMax(v) })} />
        </div>
        <h4>{t('ms.engraving')}</h4>
        <ScanOffsetTable machine={m} setMachine={setMachine} />
        <RotarySection machine={m} setMachine={setMachine} send={send} canMove={canMove} />
        <h4 title={t('ms.gcodeTip')}>{t('ms.jobGcode')}</h4>
        <p className="muted small">{t('ms.gcodeTip')}</p>
        <div className="grid2 gcode-boxes">
          <label>{t('ms.startGcode')}</label>
          <label>{t('ms.endGcode')}</label>
          <textarea rows={3} spellCheck={false} value={m.startGcode ?? ''} onChange={(e) => set({ startGcode: e.target.value })} />
          <textarea rows={3} spellCheck={false} value={m.endGcode ?? ''} onChange={(e) => set({ endGcode: e.target.value })} />
        </div>
        <h4 title={t('ms.checklistTip')}>{t('ms.checklist')}</h4>
        <p className="muted small">{t('ms.checklistTip')}</p>
        <textarea
          rows={3}
          placeholder={t('ms.checklistPh')}
          value={(m.checklist ?? []).join('\n')}
          onChange={(e) => set({ checklist: e.target.value.split('\n').slice(0, 20) })}
        />
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** F1: every keyboard shortcut in one place. */
export function ShortcutsDialog({ groups, onClose }: { groups: { title: string; rows: [string, string][] }[]; onClose: () => void }) {
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal wide shortcuts" onMouseDown={(e) => e.stopPropagation()}>
        <h3>⌨ {t('keys.title')}</h3>
        <div className="shortcut-grid">
          {groups.map((g) => (
            <div key={g.title}>
              <h4>{g.title}</h4>
              <table>
                <tbody>
                  {g.rows.map(([k, what]) => (
                    <tr key={k + what}>
                      <td>
                        <kbd>{k}</kbd>
                      </td>
                      <td>{what}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="go" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
