import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { useTheme } from '@/shared/contexts/ThemeContext';
import { translateText } from '@/shared/contexts/LanguageContext';

export default function ThemeSwitcher({ embedded = false, align = 'right' }) {
  const { mode, toggleMode, themeId, setThemeId, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState({ top: 0, left: 0, width: 288 });
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const activeTheme = useMemo(
    () => themes.find((theme) => theme.id === themeId) || themes[0],
    [themes, themeId]
  );

  useEffect(() => {
    if (embedded || !open) return undefined;

    const onPointerDown = (event) => {
      if (containerRef.current?.contains(event.target) || panelRef.current?.contains(event.target)) return;
      setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [embedded, open]);

  const updatePanelPosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const panelWidth = 288;
    const viewportPadding = 8;
    let left = align === 'left' ? rect.left : rect.right - panelWidth;
    left = Math.max(viewportPadding, Math.min(left, window.innerWidth - panelWidth - viewportPadding));

    let top = rect.bottom + 8;
    const panelHeight = panelRef.current?.offsetHeight || 0;
    if (panelHeight && top + panelHeight > window.innerHeight - viewportPadding) {
      const flippedTop = rect.top - panelHeight - 8;
      if (flippedTop >= viewportPadding) {
        top = flippedTop;
      }
    }

    setPanelPosition({ top, left, width: panelWidth });
  }, [align]);

  useEffect(() => {
    if (embedded || !open) return undefined;

    updatePanelPosition();
    const rafId = window.requestAnimationFrame(updatePanelPosition);
    window.addEventListener('resize', updatePanelPosition);
    window.addEventListener('scroll', updatePanelPosition, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePanelPosition);
      window.removeEventListener('scroll', updatePanelPosition, true);
    };
  }, [embedded, open, updatePanelPosition]);

  const renderPanel = () => (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] px-3 py-2">
        <div>
          <p className="text-sm font-semibold">{translateText("Appearance")}</p>
          <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">{translateText("Current:")} {translateText(activeTheme.label)}
          </p>
        </div>
        {themeId !== 'conoco' && (
          <button
            type="button"
            onClick={toggleMode}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors bg-[color:var(--btn-secondary-bg)] hover:bg-[color:var(--btn-secondary-hover)] dark:bg-[#1A2830] dark:hover:bg-[#243640]"
          >
            {mode === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            {mode === 'dark' ? translateText("Dark") : translateText("Light")}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2">
        {themes.map((theme) => {
          const selected = theme.id === themeId;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                setThemeId(theme.id);
                if (!embedded) setOpen(false);
              }}
              className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                selected
                  ? 'border-[color:var(--brand-teal)] bg-[color:var(--brand-mist-soft)]'
                  : 'border-transparent hover:bg-[color:var(--brand-mist-soft)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{translateText(theme.label)}</p>
                {selected && <Check className="h-4 w-4 text-[color:var(--brand-teal)]" />}
              </div>
              <p className="text-xs text-[color:var(--muted-text)] dark:text-gray-400">{translateText(theme.description)}</p>
              <div className="mt-2 flex items-center gap-1.5">
                {theme.swatches.map((color) => (
                  <span
                    key={`${theme.id}-${color}`}
                    className="h-3.5 w-3.5 rounded-full border border-black/10 dark:border-white/15"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  if (embedded) {
    return <div className="rounded-xl border border-[color:var(--panel-border-light)] dark:border-[color:var(--panel-border-dark)] p-3">{renderPanel()}</div>;
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[color:var(--btn-secondary-bg)] hover:bg-[color:var(--btn-secondary-hover)] dark:bg-[#1A2830] dark:hover:bg-[#243640] transition-colors"
      >
        <Palette className="h-3.5 w-3.5" />{translateText("Theme")}</button>

      {open && createPortal(
        <div
          ref={panelRef}
          className="fixed z-[120] card !p-3 max-h-[70vh] overflow-y-auto"
          style={{ top: panelPosition.top, left: panelPosition.left, width: panelPosition.width }}
        >
          {renderPanel()}
        </div>,
        document.body
      )}
    </div>
  );
}
