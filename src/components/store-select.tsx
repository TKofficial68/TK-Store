"use client";

import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, X } from "lucide-react";

type OptionProps = { value?: string | number; children?: ReactNode; disabled?: boolean };
type StoreSelectEvent = { target: { value: string }; currentTarget: { value: string } };
type SelectOption = { value: string; label: ReactNode; disabled: boolean };

interface StoreSelectProps {
  value: string | number | null | undefined;
  onChange: (event: StoreSelectEvent) => void;
  children: ReactNode;
  "aria-label"?: string;
  className?: string;
  icon?: ReactNode;
  compact?: boolean;
  disabled?: boolean;
}

const themeColors: Record<string, string> = {
  emerald: "#10b981",
  ocean: "#0ea5e9",
  royal: "#8b5cf6",
  dark: "#182a35",
};

/** A branded select: options are described with <option> children but never rendered as a native select. */
export function StoreSelect({ value, onChange, children, "aria-label": label = "Choose an option", className = "", icon, compact = false, disabled = false }: StoreSelectProps) {
  const id = useId().replace(/:/g, "");
  const trigger = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ left: number; top: number; width: number } | null>(null);
  const options = useMemo<SelectOption[]>(() => Children.toArray(children).flatMap((child) => {
    if (!isValidElement<OptionProps>(child) || child.type !== "option") return [];
    return [{ value: String(child.props.value ?? ""), label: child.props.children, disabled: Boolean(child.props.disabled) }];
  }), [children]);
  const selectedIndex = options.findIndex((option) => option.value === String(value ?? ""));
  const selected = options[selectedIndex];
  const isDisabled = disabled || options.length === 0;

  const close = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => trigger.current?.focus());
  };

  const show = () => {
    if (isDisabled) return;
    const rect = trigger.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(Math.max(rect.width, 240), Math.max(200, window.innerWidth - 24));
      const height = Math.min(390, options.length * 50 + 72);
      const left = Math.max(12, Math.min(rect.left, window.innerWidth - width - 12));
      const top = rect.bottom + height + 10 > window.innerHeight
        ? Math.max(12, rect.top - height - 8)
        : rect.bottom + 8;
      setPosition({ left, top, width });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const first = selectedIndex >= 0 && !options[selectedIndex]?.disabled
      ? selectedIndex
      : options.findIndex((option) => !option.disabled);
    const frame = requestAnimationFrame(() => optionRefs.current[first]?.focus());
    const handleEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
    };
    const handleResize = () => close(false);
    document.addEventListener("keydown", handleEscape);
    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleEscape);
      window.removeEventListener("resize", handleResize);
    };
  }, [open, options, selectedIndex]);

  const choose = (option: SelectOption) => {
    if (option.disabled) return;
    onChange({ target: { value: option.value }, currentTarget: { value: option.value } });
    close();
  };

  const onOptionKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End", "Tab"].includes(event.key)) return;
    if (event.key === "Tab") { close(false); return; }
    event.preventDefault();
    let next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : index + (event.key === "ArrowDown" ? 1 : -1);
    const direction = event.key === "ArrowUp" || event.key === "End" ? -1 : 1;
    for (let tries = 0; tries < options.length; tries++) {
      next = (next + options.length) % options.length;
      if (!options[next].disabled) { optionRefs.current[next]?.focus(); break; }
      next += direction;
    }
  };

  return (
    <div className={`store-select ${compact ? "store-select-compact" : ""} ${className}`}>
      <button
        ref={trigger}
        type="button"
        className="store-select-trigger"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? `tk-list-${id}` : undefined}
        aria-haspopup="listbox"
        disabled={isDisabled}
        onClick={() => open ? close(false) : show()}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) { event.preventDefault(); show(); }
        }}
      >
        {icon ? <span className="store-select-icon" aria-hidden="true">{icon}</span> : null}
        <span className="store-select-value">{selected?.label ?? (options.length ? "Choose…" : "No options")}</span>
        <ChevronDown className={`store-select-chevron ${open ? "open" : ""}`} size={15} aria-hidden="true" />
      </button>
      {open && typeof document !== "undefined" ? createPortal(
        <div className="store-menu-layer" onPointerDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <div className="store-select-menu" style={position ? { "--menu-left": `${position.left}px`, "--menu-top": `${position.top}px`, "--menu-width": `${position.width}px` } as React.CSSProperties : undefined}>
            <div className="store-menu-heading">
              <div><span className="store-menu-kicker">TK STORE</span><strong>{label}</strong></div>
              <button type="button" className="store-menu-close" onClick={() => close()} aria-label="Close menu"><X size={17} /></button>
            </div>
            <div className="store-menu-options" role="listbox" id={`tk-list-${id}`} aria-label={label}>
              {options.map((option, index) => (
                <button
                  key={`${option.value}-${index}`}
                  ref={(node) => { optionRefs.current[index] = node; }}
                  type="button"
                  role="option"
                  aria-selected={index === selectedIndex}
                  disabled={option.disabled}
                  data-value={option.value}
                  className={`store-menu-option ${index === selectedIndex ? "selected" : ""}`}
                  onClick={() => choose(option)}
                  onKeyDown={(event) => onOptionKey(event, index)}
                >
                  {themeColors[option.value] || /^#[\da-f]{6}$/i.test(option.value) ? <span className="store-menu-swatch" style={{ background: themeColors[option.value] || option.value }} aria-hidden="true" /> : null}
                  <span>{option.label}</span>
                  {index === selectedIndex ? <span className="store-menu-check"><Check size={15} /></span> : null}
                </button>
              ))}
            </div>
          </div>
        </div>, document.body,
      ) : null}
    </div>
  );
}
