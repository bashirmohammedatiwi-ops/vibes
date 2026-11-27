"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowRight, RefreshCw, type LucideIcon } from "lucide-react";
import { SHIFT_COLOR, SHIFT_SHORT, STATUS_LABEL, statusTone, type Tone } from "@/lib/format";
import type { BookingStatus, Shift } from "@/lib/types";

const TONES: Record<Tone, string> = {
  success: "bg-success-pale text-success",
  warning: "bg-warning-pale text-warning",
  danger: "bg-danger-pale text-danger",
  info: "bg-info-pale text-info",
  violet: "bg-violet-pale text-violet",
  brass: "bg-brass-pale text-accent",
  neutral: "bg-surface-2 text-ink-2 border border-line",
};

export function Pill({ tone = "neutral", children, dot = false, className = "" }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return <span className={`pill ${dot ? "pill-dot" : ""} ${TONES[tone]} ${className}`}>{children}</span>;
}

export function StatusPill({ status }: { status: BookingStatus }) {
  return (
    <Pill tone={statusTone(status)} dot>
      {STATUS_LABEL[status] ?? status}
    </Pill>
  );
}

export function ShiftBadge({ shift, external = false, compact = false }: { shift: Shift; external?: boolean; compact?: boolean }) {
  const color = SHIFT_COLOR[shift];
  return (
    <span
      className="pill border"
      style={{
        color: shift === "FULL" ? "var(--c-ink)" : color,
        borderColor: `color-mix(in srgb, ${color} 30%, transparent)`,
        background: `color-mix(in srgb, ${color} 9%, transparent)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {compact ? SHIFT_SHORT[shift] : SHIFT_SHORT[shift]}
      {external && <span className="text-accent">· خارجي</span>}
    </span>
  );
}

export function PageHeader({
  title,
  kicker,
  subtitle,
  back,
  actions,
}: {
  title: ReactNode;
  kicker?: ReactNode;
  subtitle?: ReactNode;
  back?: string | true;
  actions?: ReactNode;
}) {
  const router = useRouter();
  return (
    <header className="mb-5 flex flex-wrap items-end gap-3 lg:mb-7">
      {back && (
        <button
          type="button"
          onClick={() => (back === true ? router.back() : router.push(back))}
          className="icon-btn -ms-1 border border-line bg-surface"
          aria-label="رجوع"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      )}
      <div className="min-w-[60%] flex-1 sm:min-w-0">
        {kicker && <p className="mb-0.5 text-xs font-extrabold tracking-wide text-accent">{kicker}</p>}
        <h1 className="text-[1.45rem] font-black leading-tight lg:text-[1.9rem]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-black lg:text-lg">{title}</h2>
        {subtitle && <p className="text-xs text-ink-3 lg:text-sm">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  subtitle,
  action,
  compact = false,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "px-4 py-8" : "px-6 py-14"}`}>
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brass-pale text-accent">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="text-base font-black">{title}</h3>
      {subtitle && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">{subtitle}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error?: Error; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <p className="font-black">تعذر تحميل البيانات</p>
      <p className="mt-1 text-sm text-ink-2">{error?.message ?? "تحقق من الاتصال ثم أعد المحاولة"}</p>
      {onRetry && (
        <button className="btn btn-ghost btn-sm mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" />
          إعادة المحاولة
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton block ${className}`} />;
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="card flex items-center gap-4 p-4">
          <Skeleton className="h-14 w-14 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function StatTile({
  label,
  value,
  icon: Icon,
  href,
  highlight = false,
  hint,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  href?: string;
  highlight?: boolean;
  hint?: ReactNode;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            highlight ? "bg-brass text-midnight" : "bg-surface-2 text-ink-2"
          }`}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        {hint}
      </div>
      <p className="num mt-3 text-[1.6rem] font-extrabold leading-none">{value}</p>
      <p className="mt-1.5 text-xs font-bold text-ink-2">{label}</p>
    </>
  );
  const cls = `card tap block p-4 ${highlight ? "ring-2 ring-brass/60" : ""}`;
  return href ? (
    <Link href={href} className={`${cls} hover:border-line-strong`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

export function Money({ value, className = "", unit = true }: { value: ReactNode; className?: string; unit?: boolean }) {
  return (
    <span className={`whitespace-nowrap ${className}`}>
      <span className="num">{value}</span>
      {unit && <span className="ms-1 text-[0.72em] font-bold opacity-70">د.ع</span>}
    </span>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className = "",
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: ReactNode }>;
  className?: string;
}) {
  return (
    <div className={`segmented ${className}`} role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Avatar({ name, size = 40, className = "" }: { name?: string | null; size?: number; className?: string }) {
  const letter = (name?.trim()?.[0] ?? "V").toUpperCase();
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brass-light to-brass-deep font-black text-midnight ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {letter}
    </span>
  );
}

export function DateBlock({ date, accent }: { date: Date; accent?: string }) {
  const months = ["ك٢", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "ت١", "ت٢", "ك١"];
  return (
    <div className="relative flex h-14 w-14 shrink-0 flex-col items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface-2">
      {accent && <span className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />}
      <span className="num text-lg font-extrabold leading-none">{date.getDate()}</span>
      <span className="mt-0.5 text-[10px] font-bold text-ink-3">{months[date.getMonth()]}</span>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>}
    </label>
  );
}
