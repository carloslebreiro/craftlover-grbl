import { useEffect, useState } from 'react';
import type { Layer } from '../core/types';
import type { TextAlign } from '../io/text';
import { t } from '../i18n';
import { HERSHEY_FONTS, isHershey } from '../core/hershey';

export interface TextSpec {
  text: string;
  font: string;
  size: number;
  align: TextAlign;
  layerId: string;
  weld?: boolean;
}

export function TextDialog({
  layers,
  defaultLayerId,
  initial,
  onClose,
  onOk,
}: {
  layers: Layer[];
  defaultLayerId?: string;
  /** Editing an existing text object: start from its settings */
  initial?: TextSpec;
  onClose: () => void;
  onOk: (t: TextSpec) => Promise<void> | void;
}) {
  const [fonts, setFonts] = useState<{ name: string; file: string }[]>([]);
  const [font, setFont] = useState(() => initial?.font ?? localStorage.getItem('font') ?? '');
  const [text, setText] = useState(() => initial?.text ?? t('textdlg.default'));
  const [size, setSize] = useState(initial?.size ?? 20);
  const [align, setAlign] = useState<TextAlign>(initial?.align ?? 'center');
  const vec = layers.filter((l) => l.mode !== 'image');
  const [layerId, setLayerId] = useState(initial?.layerId ?? defaultLayerId ?? vec.find((l) => l.mode === 'fill')?.id ?? vec[0]?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [weld, setWeld] = useState(!!initial?.weld);
  /** Single-line fonts are strokes: they belong on a line layer, not a fill */
  const pickFont = (f: string) => {
    setFont(f);
    if (isHershey(f) && layers.find((l) => l.id === layerId)?.mode === 'fill') {
      const line = vec.find((l) => l.mode === 'line');
      if (line) setLayerId(line.id);
    }
  };

  useEffect(() => {
    window.laser.listFonts().then((l) => {
      setFonts(l);
      // Keep the object's own font even when it is no longer installed (it is shown as missing)
      setFont((cur) => (l.some((f) => f.file === cur) || isHershey(cur) || (initial && cur === initial.font) ? cur : (l.find((f) => f.name === 'Arial')?.file ?? l[0]?.file ?? '')));
    });
  }, []);

  return (
    <div className="modal-bg" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h3>{t(initial ? 'textdlg.editTitle' : 'textdlg.title')}</h3>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        <div className="grid2">
          <label>{t('textdlg.font')}</label>
          <select value={font} onChange={(e) => pickFont(e.target.value)}>
            {fonts.length === 0 && <option value="">{t('textdlg.loading')}</option>}
            {fonts.length > 0 && font && !isHershey(font) && !fonts.some((f) => f.file === font) && <option value={font}>{t('textdlg.missingFont', { file: font.split(/[\/]/).pop() ?? font })}</option>}
            <optgroup label={t('textdlg.singleLine')}>
              {HERSHEY_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </optgroup>
            <optgroup label={t('textdlg.systemFonts')}>
              {fonts.map((f) => (
                <option key={f.file} value={f.file}>
                  {f.name}
                </option>
              ))}
            </optgroup>
          </select>
          <label>{t('textdlg.size')}</label>
          <input type="number" min={1} step={0.5} value={size} onChange={(e) => setSize(Math.max(1, +e.target.value))} />
          <label>{t('textdlg.align')}</label>
          <select value={align} onChange={(e) => setAlign(e.target.value as TextAlign)}>
            <option value="left">{t('textdlg.left')}</option>
            <option value="center">{t('textdlg.center')}</option>
            <option value="right">{t('textdlg.right')}</option>
          </select>
          <label>{t('textdlg.layer')}</label>
          <select value={layerId} onChange={(e) => setLayerId(e.target.value)}>
            {vec.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <label className="chk" title={t('textdlg.weldTip')}>
          <input type="checkbox" checked={weld && !isHershey(font)} disabled={isHershey(font)} onChange={(e) => setWeld(e.target.checked)} /> {t('textdlg.weld')}
        </label>
        <div className="muted small">{isHershey(font) ? t('textdlg.singleLineTip') : t('textdlg.varTip')}</div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button onClick={onClose}>{t('common.cancel')}</button>
          <button
            className="go"
            disabled={!text.trim() || !font || busy}
            onClick={async () => {
              setBusy(true);
              localStorage.setItem('font', font);
              try {
                await onOk({ text, font, size, align, layerId, weld: weld && !isHershey(font) });
              } finally {
                setBusy(false);
              }
            }}
          >
            {t(initial ? 'common.apply' : 'common.add')}
          </button>
        </div>
      </div>
    </div>
  );
}
