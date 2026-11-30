import { useEffect, useState } from 'react';
import type { MachineProfile } from '../core/types';
import { BASE_MACHINE, BRANDS, grblFacts, MACHINE_PRESETS, presetProfile, type GrblFacts } from '../core/machines';
import { errorText, LANGS, setLang, t, useLang, type Lang } from '../i18n';
import { useGrbl } from '../machine/useGrbl';
import { NumField } from './DesignBars';
import { ConnectionPanel } from './Panels';

type G = ReturnType<typeof useGrbl>;
type Step = 'welcome' | 'machine' | 'connect' | 'done';

/**
 * Machine setup: the first time the app starts, and whenever another machine is added.
 * 1. language (first run only), 2. pick a known machine or enter the size by hand,
 * 3. optionally connect and read the real values from GRBL ($130/$131, $30, $32 laser mode), 4. done.
 */
export function SetupWizard({ mode, g, locked, onDone }: { mode: 'first' | 'add'; g: G; locked: boolean; onDone: (p: MachineProfile | null) => void }) {
  const lang = useLang();
  const steps: Step[] = mode === 'first' ? ['welcome', 'machine', 'connect', 'done'] : ['machine', 'connect', 'done'];
  const [step, setStep] = useState(0);
  const cur = steps[step];
  const [brand, setBrand] = useState(BRANDS[0]);
  /** Index into MACHINE_PRESETS, or -1 for a machine that is not in the list */
  const [preset, setPreset] = useState(0);
  const [draft, setDraft] = useState<MachineProfile>(() => presetProfile(MACHINE_PRESETS[0]));
  const [facts, setFacts] = useState<GrblFacts | null>(null);
  const [readErr, setReadErr] = useState('');
  const set = (p: Partial<MachineProfile>) => setDraft((d) => ({ ...d, ...p }));

  function pickPreset(i: number) {
    setPreset(i);
    setFacts(null);
    if (i < 0) setDraft((d) => ({ ...BASE_MACHINE, baud: d.baud, name: t('setup.customName'), laser: '', bedW: 400, bedH: 400 }));
    else setDraft((d) => ({ ...presetProfile(MACHINE_PRESETS[i]), baud: d.baud }));
  }
  function pickBrand(b: string) {
    setBrand(b);
    const i = MACHINE_PRESETS.findIndex((p) => p.brand === b);
    if (i >= 0) pickPreset(i);
  }

  async function read() {
    setReadErr('');
    try {
      const f = grblFacts(await window.laser.readSettings());
      if (f.empty) return setReadErr(t('mach.readNothing'));
      setFacts(f);
      setDraft((d) => ({ ...d, ...f.patch, homeOnConnect: f.homing ? d.homeOnConnect : false }));
    } catch (e) {
      setReadErr(t('mach.readFailed', { msg: errorText(e) }));
    }
  }
  // The board restarts when the port opens: read its settings once it has had time to boot
  useEffect(() => {
    if (cur !== 'connect' || !g.connected || facts) return;
    const id = setTimeout(read, 3000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, g.connected]);

  const models = MACHINE_PRESETS.map((p, i) => ({ p, i })).filter((x) => x.p.brand === brand);
  const p = preset >= 0 ? MACHINE_PRESETS[preset] : null;
  const valid = draft.name.trim() !== '' && draft.bedW >= 10 && draft.bedH >= 10 && draft.sMax >= 1;
  const next = () => setStep((s) => Math.min(steps.length - 1, s + 1));
  const back = () => setStep((s) => Math.max(0, s - 1));
  const cancel = () => onDone(null);

  return (
    <div className="modal-bg">
      <div className="modal setup-wizard" onMouseDown={(e) => e.stopPropagation()}>
        <div className="setup-steps">
          {steps.map((s, i) => (
            <span key={s} className={i === step ? 'on' : i < step ? 'past' : ''}>
              {i + 1}. {t(`setup.step.${s}` as 'setup.step.machine')}
            </span>
          ))}
        </div>

        {cur === 'welcome' && (
          <div className="setup-body">
            <h3>👋 {t('setup.welcome')}</h3>
            <p>{t('setup.welcomeText')}</p>
            <div className="grid2">
              <label>{t('lang.label')}</label>
              <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
                {LANGS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {cur === 'machine' && (
          <div className="setup-body">
            <h3>{t('setup.machineTitle')}</h3>
            <p className="muted small">{t('setup.machineText')}</p>
            <div className="grid2">
              <label>{t('setup.brand')}</label>
              <select value={preset < 0 ? '' : brand} onChange={(e) => (e.target.value ? pickBrand(e.target.value) : pickPreset(-1))}>
                {BRANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
                <option value="">{t('setup.other')}</option>
              </select>
              {p && (
                <>
                  <label>{t('setup.model')}</label>
                  <select value={preset} onChange={(e) => pickPreset(+e.target.value)}>
                    {models.map(({ p, i }) => (
                      <option key={i} value={i}>
                        {p.model}
                      </option>
                    ))}
                  </select>
                  <label>{t('jobp.laser')}</label>
                  <select value={draft.laser} onChange={(e) => set({ laser: e.target.value })}>
                    {p.lasers.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </>
              )}
              <label>{t('jobp.machine')}</label>
              <input value={draft.name} onChange={(e) => set({ name: e.target.value })} />
              {!p && (
                <>
                  <label>{t('jobp.laser')}</label>
                  <input value={draft.laser} placeholder="10W diode" onChange={(e) => set({ laser: e.target.value })} />
                </>
              )}
              <label>{t('jobp.bed')}</label>
              <div className="row">
                <NumField value={draft.bedW} min={10} step={10} onCommit={(v) => set({ bedW: Math.max(10, v) })} />
                <NumField value={draft.bedH} min={10} step={10} onCommit={(v) => set({ bedH: Math.max(10, v) })} />
              </div>
              <label title={t('ms.sMaxTip')}>{t('jobp.sMax')}</label>
              <NumField value={draft.sMax} min={1} step={100} onCommit={(v) => set({ sMax: Math.max(1, Math.round(v)) })} />
            </div>
            <p className="muted small">{t('setup.sizeNote')}</p>
          </div>
        )}

        {cur === 'connect' && (
          <div className="setup-body">
            <h3>{t('setup.connectTitle')}</h3>
            <p className="muted small">{t('setup.connectText')}</p>
            <ConnectionPanel g={g} machine={draft} setMachine={setDraft} locked={locked} />
            {g.connected && (
              <div className="setup-detect">
                {g.version && <div className="muted small">{t('setup.firmware', { v: g.version })}</div>}
                <button onClick={read} disabled={locked}>
                  ⇩ {t('mach.read')}
                </button>
                {readErr && <p className="warn-text">{readErr}</p>}
                {facts && (
                  <table className="setup-facts">
                    <tbody>
                      <tr>
                        <td>{t('jobp.bed')}</td>
                        <td>
                          {draft.bedW} × {draft.bedH} mm
                        </td>
                      </tr>
                      <tr>
                        <td>{t('jobp.sMax')}</td>
                        <td>{draft.sMax}</td>
                      </tr>
                      <tr>
                        <td>{t('ms.travel')}</td>
                        <td>{draft.travelSpeed}</td>
                      </tr>
                      <tr>
                        <td>{t('setup.laserMode')}</td>
                        <td>
                          {facts.laserModeOff ? (
                            <>
                              <span className="warn-text">⚠ {t('mach.laserModeOff')}</span>{' '}
                              <button onClick={() => (g.send(['$32=1']), setFacts({ ...facts, laserModeOff: false }))} disabled={locked}>
                                {t('mach.laserModeFix')}
                              </button>
                            </>
                          ) : (
                            '✓'
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>{t('setup.homing')}</td>
                        <td>{facts.homing ? '✓' : t('setup.noHoming')}</td>
                      </tr>
                    </tbody>
                  </table>
                )}
                {facts?.homing && (
                  <label className="chk">
                    <input type="checkbox" checked={!!draft.homeOnConnect} onChange={(e) => set({ homeOnConnect: e.target.checked })} /> {t('ms.homeOnConnect')}
                  </label>
                )}
              </div>
            )}
          </div>
        )}

        {cur === 'done' && (
          <div className="setup-body">
            <h3>✓ {t('setup.doneTitle')}</h3>
            <p>
              <b>{draft.name}</b> · {draft.laser} · {draft.bedW} × {draft.bedH} mm · S max {draft.sMax}
            </p>
            <ul className="setup-tips">
              <li>{t('setup.tip1')}</li>
              <li>{t('setup.tip2')}</li>
              <li>{t('setup.tip3')}</li>
            </ul>
          </div>
        )}

        <div className="row setup-buttons">
          {mode === 'first' ? (
            <button onClick={cancel} title={t('setup.skipTip')}>
              {t('setup.skip')}
            </button>
          ) : (
            <button onClick={cancel}>{t('common.cancel')}</button>
          )}
          <span className="spacer" />
          {step > 0 && <button onClick={back}>← {t('setup.back')}</button>}
          {cur === 'done' ? (
            <button className="go" onClick={() => onDone({ ...draft, name: draft.name.trim() })}>
              {t('setup.finish')}
            </button>
          ) : (
            <button className="go" onClick={next} disabled={cur === 'machine' && !valid}>
              {cur === 'connect' && !facts ? t('setup.skipConnect') : t('setup.next')} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
