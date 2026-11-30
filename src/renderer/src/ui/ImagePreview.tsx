import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import type { Item, Layer } from '../core/types';
import { rasterize, type Raster } from '../core/raster';
import { t } from '../i18n';

/** A raster as a picture: black where the laser burns (full power), white where it does not */
export function rasterImageUrl(r: Raster): string {
  const c = document.createElement('canvas');
  c.width = r.cols;
  c.height = r.rows;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(r.cols, r.rows);
  for (let j = 0, i = 0; j < r.data.length; j++, i += 4) {
    const v = Math.round(255 * (1 - r.data[j]));
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

/**
 * Live preview of an image layer: the original next to what the laser will engrave with the
 * current settings (dithering, brightness, contrast, gamma, negative, line interval). Updates
 * while the sliders move. "Actual dots" shows the engraved dots one screen pixel each.
 */
export function ImagePreview({ layer, items }: { layer: Layer; items: Item[] }) {
  const imgs = items.filter((i) => i.layerId === layer.id && i.kind === 'bitmap' && i.bitmap);
  const [pick, setPick] = useState(0);
  const [dots, setDots] = useState(false);
  const [showOrig, setShowOrig] = useState(false);
  const it = imgs[Math.min(pick, imgs.length - 1)];
  // Rasterizing a large image takes a moment: render it from a deferred copy so sliders stay smooth
  const l = useDeferredValue(layer);
  const [url, setUrl] = useState('');
  const raster = useMemo(() => {
    if (!it) return null;
    try {
      return rasterize(it, l);
    } catch {
      return null;
    }
  }, [it, l]);
  useEffect(() => setUrl(raster ? rasterImageUrl(raster) : ''), [raster]);
  if (!it) return <div className="muted small">{t('ip.none')}</div>;
  return (
    <div className="img-preview">
      <div className="row">
        <b>{t('ip.title')}</b>
        {l !== layer && <span className="muted small">…</span>}
      </div>
      {imgs.length > 1 && (
        <select value={pick} onChange={(e) => setPick(+e.target.value)}>
          {imgs.map((i, n) => (
            <option key={i.id} value={n}>
              {i.name}
            </option>
          ))}
        </select>
      )}
      <div className={`img-preview-box ${dots ? 'dots' : ''}`}>
        {showOrig ? <img src={it.bitmap!.url} alt="" /> : url && <img src={url} alt="" />}
      </div>
      <div className="row wrap">
        <label className="chk">
          <input type="checkbox" checked={showOrig} onChange={(e) => setShowOrig(e.target.checked)} /> {t('ip.original')}
        </label>
        <label className="chk" title={t('ip.dotsTip')}>
          <input type="checkbox" checked={dots} onChange={(e) => setDots(e.target.checked)} /> {t('ip.dots')}
        </label>
      </div>
      {raster && (
        <div className="muted small">
          {t('ip.info', { w: it.w.toFixed(1), h: it.h.toFixed(1), cols: raster.cols, rows: raster.rows })}
        </div>
      )}
      <div className="muted small">{t('ip.hint')}</div>
    </div>
  );
}
