import { Check, ChevronDown, Globe } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { LANGUAGES, useI18n, type LangCode } from "@/lib/i18n";

type MenuPosition = {
  left: number;
  top: number;
  width: number;
};

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition>({ left: 16, top: 64, width: 240 });
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const button = buttonRef.current;
    if (!button || typeof window === "undefined") return;

    const rect = button.getBoundingClientRect();
    const viewportPadding = 12;
    const preferredWidth = 240;
    const width = Math.min(preferredWidth, window.innerWidth - viewportPadding * 2);
    const left = Math.min(
      Math.max(viewportPadding, rect.right - width),
      window.innerWidth - width - viewportPadding,
    );
    const top = Math.min(rect.bottom + 8, window.innerHeight - viewportPadding - 320);

    setPosition({ left, top: Math.max(viewportPadding, top), width });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const closeOnOutsideClick = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("touchstart", closeOnOutsideClick, { passive: true });
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("touchstart", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, updatePosition]);

  const current = LANGUAGES.find((language) => language.code === lang) ?? LANGUAGES[0];

  const menu = open && typeof document !== "undefined" ? createPortal(
    <div
      ref={menuRef}
      role="listbox"
      aria-label="Select language"
      data-no-translate
      className="fixed z-[9999] overflow-hidden rounded-xl border border-white/10 bg-[#141414] text-white shadow-[0_28px_70px_-28px_rgba(0,0,0,0.85)]"
      style={{
        left: position.left,
        top: position.top,
        width: position.width,
        maxHeight: "min(420px, calc(100vh - 88px))",
        animation: "qxFadeSlide 160ms cubic-bezier(0.2,0.8,0.2,1)",
      }}
    >
      <div className="border-b border-white/10 px-4 py-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
          Language
        </p>
      </div>
      <ul className="max-h-[min(360px,calc(100vh-150px))] overflow-y-auto p-1.5 scrollbar-thin">
        {LANGUAGES.map((language) => {
          const active = language.code === lang;
          return (
            <li key={language.code}>
              <button
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLang(language.code as LangCode);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[13.5px] transition-colors duration-150 ${
                  active
                    ? "bg-[#014330] text-white"
                    : "text-white/78 hover:bg-[#202020] hover:text-white"
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="w-7 shrink-0 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#FBBF24]">
                    {language.short}
                  </span>
                  <span className="truncate font-medium">{language.label}</span>
                </span>
                {active ? <Check size={15} className="shrink-0 text-[#20946E]" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>,
    document.body,
  ) : null;

  return (
    <div ref={rootRef} data-no-translate className={`relative shrink-0 ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Change language"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((currentOpen) => !currentOpen)}
        className="group inline-flex h-11 min-w-[84px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-3 text-[13px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-[background-color,border-color,color,box-shadow,transform] duration-200 hover:-translate-y-px hover:border-[#FBBF24]/70 hover:bg-white/[0.1] hover:shadow-[0_12px_28px_-18px_rgba(251,191,36,0.45)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#FBBF24]/45"
      >
        <Globe size={15} className="text-[#20946E]" aria-hidden="true" />
        <span className="tracking-[0.08em]">{current.short}</span>
        <ChevronDown
          size={14}
          className={`text-[#FBBF24] transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      {menu}
    </div>
  );
}
