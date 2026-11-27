"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/** ورقة متجاوبة: سفلية على الهاتف، نافذة وسطية على الحاسوب. */
export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = "md",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  footer?: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => {
      if (panel.current && !panel.current.contains(document.activeElement)) {
        (panel.current.querySelector<HTMLElement>("[autofocus]") ?? panel.current).focus();
      }
    }, 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;
  const width = size === "sm" ? "sm:max-w-md" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg";

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="إغلاق"
        className="absolute inset-0 animate-fade-in bg-[rgb(8_16_28/0.55)] backdrop-blur-[2px]"
        onClick={onClose}
        tabIndex={-1}
      />
      <div
        ref={panel}
        tabIndex={-1}
        className={`relative flex max-h-[92dvh] w-full ${width} animate-sheet-up flex-col overflow-hidden rounded-t-[1.75rem] bg-surface shadow-pop outline-none sm:animate-pop-in sm:rounded-[1.5rem]`}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-line-strong sm:hidden" />
        {title && (
          <div className="flex shrink-0 items-start gap-3 border-b border-line px-5 pb-4 pt-3 sm:px-6 sm:pt-5">
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-black leading-tight">{title}</h2>
              {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
            </div>
            <button type="button" className="icon-btn -me-2 -mt-1" onClick={onClose} aria-label="إغلاق">
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-surface px-5 py-4 safe-bottom sm:px-6">{footer}</div>}
        {!footer && <div className="safe-bottom sm:hidden" />}
      </div>
    </div>,
    document.body,
  );
}
