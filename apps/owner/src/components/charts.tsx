"use client";

import { useId } from "react";
import { MONTHS, moneyShort } from "@/lib/format";

/** خط اتجاه صغير مملوء (لبطاقة الأرباح). */
export function Sparkline({ values, className = "", stroke = "#e0b568" }: { values: number[]; className?: string; stroke?: string }) {
  const id = useId();
  if (values.length < 2) return null;
  const w = 240;
  const h = 64;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 6 - ((v - min) / span) * (h - 14)] as const);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={stroke} stopOpacity="0.35" />
          <stop offset="1" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="3.5" fill={stroke} />
    </svg>
  );
}

/** أعمدة الإيراد الشهري — تفاعلية (اختيار شهر). */
export function RevenueBars({
  rows,
  selected,
  onSelect,
}: {
  rows: Array<{ month: string; revenue: number; bookings: number }>;
  selected: string | null;
  onSelect: (m: string | null) => void;
}) {
  const max = Math.max(...rows.map((r) => r.revenue), 1) * 1.15;
  const latest = rows[rows.length - 1]?.month;
  const dense = rows.length > 8;
  return (
    <div className="relative" dir="ltr">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[200px]">
        {[0.25, 0.5, 0.75].map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${(1 - f) * 100}%` }}>
            <span className="num absolute -top-2.5 left-0 bg-surface pe-1 text-[10px] text-ink-3">{moneyShort(max * f)}</span>
          </div>
        ))}
      </div>
      <div className="flex h-[200px] items-end gap-1.5 ps-9 sm:gap-3">
        {rows.map((r) => {
          const h = Math.max((r.revenue / max) * 100, r.revenue > 0 ? 3 : 0);
          const isSel = selected ? selected === r.month : r.month === latest;
          const dim = selected && selected !== r.month;
          return (
            <button
              key={r.month}
              type="button"
              onClick={() => onSelect(selected === r.month ? null : r.month)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end"
              aria-label={`${MONTHS[Number(r.month.slice(5)) - 1]}: ${moneyShort(r.revenue)} د.ع`}
            >
              <span className="absolute inset-x-0 bottom-0 top-0 mx-auto w-full max-w-[28px] rounded-lg bg-surface-2" />
              <span
                className="relative mx-auto w-full max-w-[28px] rounded-lg transition-all duration-500"
                style={{
                  height: `${h}%`,
                  opacity: dim ? 0.28 : 1,
                  background: isSel ? "linear-gradient(180deg,#e0b568,#8d6324)" : "linear-gradient(180deg,#315879,#0f2138)",
                }}
              />
              <span className="pointer-events-none absolute -top-7 z-10 hidden whitespace-nowrap rounded-lg bg-midnight px-2 py-1 text-[11px] font-bold text-white group-hover:block">
                <span className="num">{moneyShort(r.revenue)}</span> · {r.bookings}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 ps-9 sm:gap-3">
        {rows.map((r) => {
          const m = MONTHS[Number(r.month.slice(5)) - 1];
          return (
            <span key={r.month} className={`flex-1 truncate text-center text-[10px] font-bold sm:text-[11px] ${selected === r.month ? "text-accent" : "text-ink-3"}`} dir="rtl">
              {dense ? m.split(" ")[0].slice(0, 4) : m}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** حلقة نسبة (الإشغال). */
export function Ring({ value, size = 88, label }: { value: number; size?: number; label?: string }) {
  const r = 36;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
        <circle cx="44" cy="44" r={r} fill="none" stroke="var(--c-line)" strokeWidth="9" />
        <circle
          cx="44"
          cy="44"
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          style={{ transition: "stroke-dasharray .8s cubic-bezier(.2,.8,.2,1)" }}
        />
        <defs>
          <linearGradient id="ringGrad" x1="0" x2="1">
            <stop offset="0" stopColor="#e0b568" />
            <stop offset="1" stopColor="#8d6324" />
          </linearGradient>
        </defs>
      </svg>
      <span className="num absolute inset-0 flex items-center justify-center text-lg font-extrabold">{label ?? `${Math.round(v * 100)}%`}</span>
    </div>
  );
}

/** شريط مكدّس (منصة / خارجي / مغلق / متاح). */
export function StackBar({ parts }: { parts: Array<{ value: number; color: string; label: string }> }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-surface-2">
        {parts.map((p) =>
          p.value > 0 ? <span key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} className="h-full transition-all duration-700" /> : null,
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-1.5 text-xs font-bold text-ink-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
            {p.label}
            <span className="num text-ink-3">{p.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
