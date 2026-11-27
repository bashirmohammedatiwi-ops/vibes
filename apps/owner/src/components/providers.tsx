"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { Sheet } from "./sheet";

// ═══ الإشعارات المنبثقة ═══
type ToastKind = "success" | "error" | "info";
type ToastItem = { id: number; kind: ToastKind; text: string };
const ToastCtx = createContext<(text: string, kind?: ToastKind) => void>(() => undefined);

// ═══ تأكيد الإجراء ═══
type ConfirmOpts = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  /** يطلب نصاً (مثل سبب الرفض) ويعيده بدلاً من true. */
  prompt?: { label: string; placeholder?: string; required?: string };
};
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<string | boolean>>(async () => false);

// ═══ المظهر ═══
export type ThemePref = "light" | "dark" | "system";
const ThemeCtx = createContext<{ pref: ThemePref; setPref: (p: ThemePref) => void }>({
  pref: "system",
  setPref: () => undefined,
});

function applyTheme(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b1624" : "#0f2138");
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const toast = useCallback((text: string, kind: ToastKind = "success") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, kind, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 5000 : 3200);
  }, []);

  const [confirmState, setConfirmState] = useState<(ConfirmOpts & { resolve: (v: string | boolean) => void }) | null>(null);
  const [promptValue, setPromptValue] = useState("");
  const [promptError, setPromptError] = useState<string | null>(null);
  const confirm = useCallback(
    (o: ConfirmOpts) =>
      new Promise<string | boolean>((resolve) => {
        setPromptValue("");
        setPromptError(null);
        setConfirmState({ ...o, resolve });
      }),
    [],
  );
  const closeConfirm = (v: string | boolean) => {
    confirmState?.resolve(v);
    setConfirmState(null);
  };

  const [pref, setPrefState] = useState<ThemePref>("system");
  useEffect(() => {
    let saved: ThemePref = "system";
    try {
      saved = (localStorage.getItem("vibes_owner_theme") as ThemePref) || "system";
    } catch {}
    setPrefState(saved);
    applyTheme(saved);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      let cur: ThemePref = "system";
      try {
        cur = (localStorage.getItem("vibes_owner_theme") as ThemePref) || "system";
      } catch {}
      if (cur === "system") applyTheme("system");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const setPref = useCallback((p: ThemePref) => {
    setPrefState(p);
    try {
      localStorage.setItem("vibes_owner_theme", p);
    } catch {}
    applyTheme(p);
  }, []);

  // تسجيل عامل الخدمة (تثبيت كتطبيق + صفحة دون اتصال)
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    const base = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || "";
    navigator.serviceWorker.register(`${base}/sw.js`, { scope: base || "/" }).catch(() => undefined);
  }, []);

  return (
    <ThemeCtx.Provider value={{ pref, setPref }}>
      <ToastCtx.Provider value={toast}>
        <ConfirmCtx.Provider value={confirm}>
          {children}

          <div
            className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-6"
            aria-live="polite"
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                className="pointer-events-auto flex max-w-md animate-pop-in items-center gap-2.5 rounded-2xl bg-midnight px-4 py-3 text-sm font-bold text-white shadow-pop"
              >
                {t.kind === "success" ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#4cc28c]" />
                ) : t.kind === "error" ? (
                  <XCircle className="h-5 w-5 shrink-0 text-[#ef7563]" />
                ) : (
                  <Info className="h-5 w-5 shrink-0 text-brass-light" />
                )}
                <span>{t.text}</span>
              </div>
            ))}
          </div>

          <Sheet open={!!confirmState} onClose={() => closeConfirm(false)} size="sm">
            {confirmState && (
              <form
                className="p-5 sm:p-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (confirmState.prompt) {
                    const v = promptValue.trim();
                    if (!v && confirmState.prompt.required) {
                      setPromptError(confirmState.prompt.required);
                      return;
                    }
                    closeConfirm(v);
                  } else closeConfirm(true);
                }}
              >
                <div className="flex items-start gap-3">
                  {confirmState.destructive && (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger-pale text-danger">
                      <AlertTriangle className="h-5 w-5" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-lg font-black">{confirmState.title}</h2>
                    {confirmState.message && <p className="mt-1 text-sm leading-relaxed text-ink-2">{confirmState.message}</p>}
                  </div>
                </div>
                {confirmState.prompt && (
                  <label className="mt-4 block">
                    <span className="label">{confirmState.prompt.label}</span>
                    <textarea
                      autoFocus
                      className="field"
                      placeholder={confirmState.prompt.placeholder}
                      value={promptValue}
                      onChange={(e) => {
                        setPromptValue(e.target.value);
                        setPromptError(null);
                      }}
                    />
                    {promptError && <span className="mt-1 block text-xs font-bold text-danger">{promptError}</span>}
                  </label>
                )}
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-start">
                  <button type="button" className="btn btn-ghost sm:min-w-28" onClick={() => closeConfirm(false)}>
                    {confirmState.cancelLabel ?? "تراجع"}
                  </button>
                  <button
                    type="submit"
                    autoFocus={!confirmState.prompt}
                    className={`btn sm:min-w-32 ${confirmState.destructive ? "btn-danger" : "btn-primary"}`}
                  >
                    {confirmState.confirmLabel ?? "تأكيد"}
                  </button>
                </div>
              </form>
            )}
          </Sheet>
        </ConfirmCtx.Provider>
      </ToastCtx.Provider>
    </ThemeCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
export const useConfirm = () => useContext(ConfirmCtx);
export const useTheme = () => useContext(ThemeCtx);
