import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** One entry of a menu: a command, a separator, or a submenu. */
export interface MenuItem {
  label?: string;
  /** Shown on the right, e.g. "Ctrl+G" (the key itself is handled by the app's shortcut handler) */
  shortcut?: string;
  action?: () => void;
  disabled?: boolean;
  /** Shows a tick in front of the label */
  checked?: boolean;
  sep?: boolean;
  sub?: MenuItem[];
  /** Small colour swatch in front of the label (layers) */
  swatch?: string;
}

/** A floating menu at a screen position (context menus and the menu bar's drop-downs). */
export function PopupMenu({ items, x, y, onClose }: { items: MenuItem[]; x: number; y: number; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const [open, setOpen] = useState<number | null>(null);
  // Keep the menu on screen
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ x: Math.max(4, Math.min(x, window.innerWidth - r.width - 4)), y: Math.max(4, Math.min(y, window.innerHeight - r.height - 4)) });
  }, [x, y]);
  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest?.('.popup-menu')) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    // Next tick, so the click that opened the menu does not close it
    const id = setTimeout(() => {
      window.addEventListener('mousedown', down);
      window.addEventListener('keydown', key);
      window.addEventListener('blur', onClose);
    });
    return () => {
      clearTimeout(id);
      window.removeEventListener('mousedown', down);
      window.removeEventListener('keydown', key);
      window.removeEventListener('blur', onClose);
    };
  }, [onClose]);
  return (
    <div ref={ref} className="popup-menu" style={{ left: pos.x, top: pos.y }} onContextMenu={(e) => e.preventDefault()}>
      {items.map((it, i) =>
        it.sep ? (
          <div key={i} className="menu-sep" />
        ) : (
          <div
            key={i}
            className={`menu-item ${it.disabled ? 'disabled' : ''} ${open === i ? 'open' : ''}`}
            onMouseEnter={() => setOpen(it.sub ? i : null)}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              if (it.disabled || it.sub) return;
              onClose();
              it.action?.();
            }}
          >
            <span className="menu-check">{it.checked ? '✓' : it.swatch ? <span className="swatch" style={{ background: it.swatch }} /> : ''}</span>
            <span className="menu-label">{it.label}</span>
            <span className="menu-key">{it.sub ? '▸' : (it.shortcut ?? '')}</span>
            {it.sub && open === i && !it.disabled && <SubMenu items={it.sub} onClose={onClose} />}
          </div>
        ),
      )}
    </div>
  );
}

function SubMenu({ items, onClose }: { items: MenuItem[]; onClose: () => void }) {
  return (
    <div className="popup-menu sub">
      {items.map((it, i) =>
        it.sep ? (
          <div key={i} className="menu-sep" />
        ) : (
          <div
            key={i}
            className={`menu-item ${it.disabled ? 'disabled' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              if (it.disabled) return;
              onClose();
              it.action?.();
            }}
          >
            <span className="menu-check">{it.checked ? '✓' : it.swatch ? <span className="swatch" style={{ background: it.swatch }} /> : ''}</span>
            <span className="menu-label">{it.label}</span>
            <span className="menu-key">{it.shortcut ?? ''}</span>
          </div>
        ),
      )}
    </div>
  );
}

/** The window's menu bar: click a title to open it; while one is open, hovering switches. */
export function MenuBar({ menus, right }: { menus: { label: string; items: () => MenuItem[] }[]; right?: ReactNode }) {
  const [open, setOpen] = useState<number | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = open !== null ? refs.current[open]?.getBoundingClientRect() : null;
  return (
    <nav className="menubar">
      {menus.map((m, i) => (
        <button
          key={m.label}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={open === i ? 'open' : ''}
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen(open === i ? null : i);
          }}
          onMouseEnter={() => open !== null && setOpen(i)}
        >
          {m.label}
        </button>
      ))}
      <span className="spacer" />
      {right}
      {open !== null && at && <PopupMenu key={open} items={menus[open].items()} x={at.left} y={at.bottom} onClose={() => setOpen(null)} />}
    </nav>
  );
}

/** Tabs over one area of the side column; the chosen tab is remembered per area. */
export function TabArea({ id, tabs, active, onActive }: { id: string; tabs: { id: string; label: ReactNode; content: ReactNode }[]; active?: string; onActive?: (t: string) => void }) {
  const [own, setOwn] = useState(() => {
    try {
      return localStorage.getItem(`tab.${id}`) ?? tabs[0].id;
    } catch {
      return tabs[0].id;
    }
  });
  const cur = active ?? own;
  const pick = (t: string) => {
    setOwn(t);
    onActive?.(t);
    try {
      localStorage.setItem(`tab.${id}`, t);
    } catch {
      /* ignore */
    }
  };
  const shown = tabs.find((t) => t.id === cur) ?? tabs[0];
  return (
    <div className="tab-area">
      <div className="tab-bar" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" className={t.id === shown.id ? 'sel' : ''} onClick={() => pick(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="tab-body">{shown.content}</div>
    </div>
  );
}
