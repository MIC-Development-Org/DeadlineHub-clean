import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { THEMES } from '../context/themes';

export default function ThemeSelector({ compact = false, iconOnly = false }) {
  const { theme, setTheme } = useTheme();
  const selectedTheme = THEMES.find(({ id }) => id === theme) ?? THEMES[0];
  const selectedIndex = THEMES.findIndex(({ id }) => id === selectedTheme.id);
  const menuId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const optionRefs = useRef([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const [menuPosition, setMenuPosition] = useState(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    optionRefs.current[activeIndex]?.focus();
    return undefined;
  }, [activeIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (
        !rootRef.current?.contains(event.target) &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [isOpen]);

  const updateMenuPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;

    const triggerRect = trigger.getBoundingClientRect();
    const viewportPadding = 12;
    const gap = 8;
    const width = Math.min(288, window.innerWidth - viewportPadding * 2);
    const fullHeight = Math.min(
      menu.scrollHeight,
      window.innerHeight - viewportPadding * 2
    );
    let top;
    let left;
    let maxHeight;

    if (iconOnly) {
      maxHeight = fullHeight;
      top = Math.min(
        Math.max(triggerRect.bottom - maxHeight, viewportPadding),
        window.innerHeight - maxHeight - viewportPadding
      );
      left =
        triggerRect.right + gap + width <= window.innerWidth - viewportPadding
          ? triggerRect.right + gap
          : triggerRect.left - width - gap;
      left = Math.min(
        Math.max(left, viewportPadding),
        window.innerWidth - width - viewportPadding
      );
    } else {
      const availableAbove = Math.max(
        0,
        triggerRect.top - gap - viewportPadding
      );
      const availableBelow = Math.max(
        0,
        window.innerHeight - triggerRect.bottom - gap - viewportPadding
      );
      const opensAbove = compact
        ? availableBelow < fullHeight && availableAbove > availableBelow
        : availableAbove >= fullHeight || availableAbove >= availableBelow;
      const availableSpace = opensAbove ? availableAbove : availableBelow;

      maxHeight = Math.max(
        48,
        Math.min(fullHeight, availableSpace, window.innerHeight - viewportPadding * 2)
      );
      top = opensAbove
        ? triggerRect.top - gap - maxHeight
        : triggerRect.bottom + gap;
      top = Math.min(
        Math.max(top, viewportPadding),
        window.innerHeight - maxHeight - viewportPadding
      );
      left = compact ? triggerRect.right - width : triggerRect.left;
      left = Math.min(
        Math.max(left, viewportPadding),
        window.innerWidth - width - viewportPadding
      );
    }

    setMenuPosition({ top, left, width, maxHeight });
  }, [compact, iconOnly]);

  useLayoutEffect(() => {
    if (!isOpen) return undefined;

    updateMenuPosition();
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);
    return () => {
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const focusOption = (index) => {
    const nextIndex = (index + THEMES.length) % THEMES.length;
    setActiveIndex(nextIndex);
    optionRefs.current[nextIndex]?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    event.preventDefault();
    setActiveIndex(selectedIndex);
    setIsOpen(true);
  };

  const handleOptionKeyDown = (event, index) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusOption(index + 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusOption(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusOption(THEMES.length - 1);
    }
  };

  const chooseTheme = (nextTheme) => {
    setTheme(nextTheme);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const rootClassName = compact
    ? 'relative inline-flex shrink-0'
    : 'relative flex w-full flex-col gap-1';
  const triggerClassName = `flex min-h-11 items-center gap-2 rounded-control border border-line-strong bg-surface px-2 text-sm text-ink-primary transition-colors hover:bg-subtle motion-reduce:transition-none ${
    iconOnly
      ? 'w-full justify-center border-transparent bg-transparent px-0'
      : compact
        ? 'max-w-[10rem] justify-between'
        : 'w-full justify-between'
  }`;
  return (
    <div ref={rootRef} className={rootClassName}>
      {!compact && !iconOnly && (
        <span className="font-mono text-[10px] text-ink-secondary">Theme</span>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Color theme: ${selectedTheme.label}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        title={`Theme: ${selectedTheme.label}`}
        onClick={() => {
          if (!isOpen) setActiveIndex(selectedIndex);
          setIsOpen(!isOpen);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={triggerClassName}
      >
        {iconOnly ? (
          <Palette aria-hidden="true" className="h-5 w-5" />
        ) : (
          <>
            <span className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className="flex shrink-0 items-center gap-0.5">
                {selectedTheme.swatches.map((color) => (
                  <span
                    key={color}
                    className="h-2.5 w-2.5 rounded-full border border-line-strong"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </span>
              <span className="truncate">{selectedTheme.label}</span>
            </span>
            <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0" />
          </>
        )}
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label="Color themes"
            className="fixed z-50 w-[min(18rem,calc(100vw-1.5rem))] overflow-x-hidden overflow-y-auto overscroll-contain rounded-control border border-line-strong bg-elevated p-1 shadow-[var(--shadow-popover)]"
            style={{
              top: menuPosition?.top ?? 0,
              left: menuPosition?.left ?? 0,
              width: menuPosition?.width,
              maxHeight: menuPosition?.maxHeight,
              visibility: menuPosition ? 'visible' : 'hidden',
            }}
          >
            {THEMES.map(({ id, label, swatches }, index) => {
              const isSelected = id === theme;

              return (
                <button
                  key={id}
                  ref={(element) => {
                    optionRefs.current[index] = element;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  tabIndex={activeIndex === index ? 0 : -1}
                  onClick={() => chooseTheme(id)}
                  onKeyDown={(event) => handleOptionKeyDown(event, index)}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-sm px-2 text-left text-sm transition-colors motion-reduce:transition-none ${
                    isSelected
                      ? 'bg-subtle font-semibold text-ink-primary'
                      : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
                  }`}
                >
                  <span>{label}</span>
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="flex items-center gap-1">
                      {swatches.map((color) => (
                        <span
                          key={color}
                          className="h-3 w-3 rounded-full border border-line-strong"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    {isSelected && (
                      <Check
                        aria-hidden="true"
                        className="h-4 w-4 text-accent-text"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
