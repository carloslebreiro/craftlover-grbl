import type { UpdateState } from '../machine/useGrbl';
import { t } from '../i18n';

const mb = (b: number) => (b / 1024 / 1024).toFixed(1);

/**
 * Help → Check for updates, or the "new version" badge: what is new, download it (the app keeps
 * working meanwhile), then restart to install, never while a job runs.
 */
export function UpdateDialog({
  s,
  busy,
  auto,
  setAuto,
  onCheck,
  onDownload,
  onInstall,
  onSkip,
  onClose,
}: {
  s: UpdateState;
  /** A job runs: no restart */
  busy: boolean;
  auto: boolean;
  setAuto: (v: boolean) => void;
  onCheck: () => void;
  onDownload: () => void;
  onInstall: () => void;
  onSkip: () => void;
  onClose: () => void;
}) {
  const open = () => window.laser.openUrl(s.url);
  const date = s.date ? new Date(s.date).toLocaleDateString() : '';
  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal update-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <h3>⬆ {t('up.title')}</h3>
        <div className="muted small">{t('up.current', { v: s.current })}</div>

        {s.status === 'checking' && <p>{t('up.checking')}</p>}
        {(s.status === 'latest' || s.status === 'idle') && <p>✓ {t('up.latest', { v: s.current })}</p>}
        {s.status === 'error' && <p className="warn-text">{t('up.error', { msg: s.error ?? '?' })}</p>}

        {(s.status === 'available' || s.status === 'downloading' || s.status === 'ready') && (
          <>
            <p>
              <b>{t('up.new', { v: s.version ?? '?' })}</b> {date && <span className="muted small">· {date}</span>}
            </p>
            {s.notes && <div className="update-notes">{s.notes}</div>}
          </>
        )}

        {s.status === 'downloading' && (
          <div className="update-progress">
            <div className="bar">
              <i style={{ width: `${Math.round(s.percent ?? 0)}%` }} />
            </div>
            <span className="muted small">
              {Math.round(s.percent ?? 0)}%{s.bytesPerSecond ? ` · ${mb(s.bytesPerSecond)} MB/s` : ''} · {t('up.keepWorking')}
            </span>
          </div>
        )}
        {s.status === 'ready' && <p>{busy ? <span className="warn-text">⚠ {t('up.busy')}</span> : t('up.ready')}</p>}
        {s.status === 'available' && !s.canInstall && <p className="muted small">{t('up.devBuild')}</p>}

        <label className="chk update-auto">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> {t('up.auto')}
        </label>

        <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
          {s.status === 'available' && <button onClick={onSkip}>{t('up.skip')}</button>}
          <button onClick={onClose}>{s.status === 'available' || s.status === 'ready' ? t('up.later') : t('common.close')}</button>
          {s.status === 'available' &&
            (s.canInstall ? (
              <button className="go" onClick={onDownload}>
                ⤓ {t('up.download')}
              </button>
            ) : (
              <button className="go" onClick={open}>
                {t('up.openPage')}
              </button>
            ))}
          {s.status === 'ready' && (
            <button className="go" onClick={onInstall} disabled={busy}>
              ↻ {t('up.install')}
            </button>
          )}
          {s.status === 'error' && (
            <>
              <button onClick={open}>{t('up.openPage')}</button>
              <button className="go" onClick={onCheck}>
                {t('up.retry')}
              </button>
            </>
          )}
          {(s.status === 'latest' || s.status === 'idle') && <button onClick={onCheck}>{t('up.checkAgain')}</button>}
        </div>
      </div>
    </div>
  );
}
