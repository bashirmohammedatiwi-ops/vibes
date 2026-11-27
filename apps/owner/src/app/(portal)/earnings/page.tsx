"use client";

import { useState } from "react";
import { Printer, Share2, TrendingUp } from "lucide-react";
import { SHIFT_COLOR, SHIFT_ORDER, SHIFT_SHORT, money, moneyShort, monthLabel } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Overview, RevenueRow } from "@/lib/types";
import { RevenueBars, Sparkline } from "@/components/charts";
import { useToast } from "@/components/providers";
import { EmptyState, ErrorState, Money, PageHeader, Segmented, ShiftBadge, Skeleton } from "@/components/ui";

export default function EarningsPage() {
  const [months, setMonths] = useState<"6" | "12">("6");
  const [selected, setSelected] = useState<string | null>(null);
  const overview = useApi<Overview>("/api/provider/overview");
  const revenue = useApi<RevenueRow[]>(`/api/provider/revenue?months=${months}`);
  const toast = useToast();

  const rows = [...(revenue.data ?? [])].sort((a, b) => a.month.localeCompare(b.month));
  const total = rows.reduce((s, r) => s + r.revenue, 0);
  const count = rows.reduce((s, r) => s + r.bookings, 0);
  const best = rows.reduce<RevenueRow | null>((b, r) => (!b || r.revenue > b.revenue ? r : b), null);
  const sel = rows.find((r) => r.month === selected);
  const o = overview.data;
  const shiftTotal = o ? SHIFT_ORDER.reduce((s, k) => s + o.monthByShift[k].revenue, 0) : 0;

  async function share() {
    const text = [
      `تقرير أرباح VIBES — آخر ${months} أشهر`,
      ...[...rows].reverse().map((r) => `${monthLabel(r.month)}: ${money(r.revenue)} د.ع (${r.bookings} حجز)`),
      `الإجمالي: ${money(total)} د.ع · ${count} حجز`,
    ].join("\n");
    try {
      if (navigator.share) await navigator.share({ title: "تقرير الأرباح", text });
      else {
        await navigator.clipboard.writeText(text);
        toast("نُسخ التقرير", "info");
      }
    } catch {}
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الأرباح والتقارير"
        kicker="الحجوزات المؤكدة والمدفوعة"
        actions={
          <>
            <Segmented
              value={months}
              onChange={(v) => {
                setMonths(v);
                setSelected(null);
              }}
              options={[
                { value: "6", label: "6 أشهر" },
                { value: "12", label: "12 شهراً" },
              ]}
            />
            <button className="icon-btn border border-line no-print" onClick={share} aria-label="مشاركة التقرير">
              <Share2 className="h-4 w-4" />
            </button>
            <button className="icon-btn hidden border border-line sm:inline-flex no-print" onClick={() => window.print()} aria-label="طباعة">
              <Printer className="h-4 w-4" />
            </button>
          </>
        }
      />

      {revenue.error && !revenue.data ? (
        <ErrorState error={revenue.error} onRetry={revenue.reload} />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div className="hero-glow rounded-[1.5rem] p-5 text-white shadow-pop lg:row-span-1">
              <p className="text-sm font-bold text-white/70">أرباح هذا الشهر</p>
              <p className="mt-1 text-4xl font-extrabold">{o ? <Money value={moneyShort(o.monthRevenue)} /> : "…"}</p>
              <p className="mt-1 text-sm text-white/70">{o ? `${o.monthBookings} حجز مؤكد` : ""}</p>
              <Sparkline values={rows.map((r) => r.revenue)} className="mt-3 h-12 w-full" />
            </div>
            <Tile label={`إجمالي ${months} أشهر`} value={revenue.data ? <Money value={moneyShort(total)} /> : null} sub={`${count} حجز`} />
            <Tile label="متوسط الحجز" value={revenue.data ? count ? <Money value={moneyShort(total / count)} /> : "—" : null} />
            <Tile
              label="أفضل شهر"
              value={revenue.data ? best && best.revenue > 0 ? <Money value={moneyShort(best.revenue)} /> : "—" : null}
              sub={best && best.revenue > 0 ? monthLabel(best.month) : undefined}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <section className="card p-5">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-black">الإيراد الشهري</h2>
                  <p className="text-xs text-ink-3">
                    {sel ? `${monthLabel(sel.month)} · ${money(sel.revenue)} د.ع · ${sel.bookings} حجز` : "اضغط على شهر لعرض تفاصيله"}
                  </p>
                </div>
              </div>
              {!revenue.data ? (
                <Skeleton className="h-56 w-full" />
              ) : total === 0 ? (
                <EmptyState compact icon={TrendingUp} title="لا أرباح بعد" subtitle="ستظهر هنا مع أول حجز مؤكد ومدفوع." />
              ) : (
                <RevenueBars rows={rows} selected={selected} onSelect={setSelected} />
              )}
            </section>

            <section className="card p-5">
              <h2 className="font-black">هذا الشهر حسب الفترة</h2>
              <p className="text-xs text-ink-3">الحجوزات المؤكدة التي موعدها هذا الشهر</p>
              {!o ? (
                <Skeleton className="mt-4 h-40 w-full" />
              ) : shiftTotal === 0 ? (
                <p className="mt-4 rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-ink-2">لا إيرادات مؤكدة هذا الشهر بعد — تظهر هنا حسب الفترة (صباح / مساء / يوم كامل).</p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {SHIFT_ORDER.map((s) => {
                    const row = o.monthByShift[s];
                    const pct = shiftTotal ? row.revenue / shiftTotal : 0;
                    return (
                      <li key={s}>
                        <div className="flex items-center gap-2">
                          <ShiftBadge shift={s} />
                          <span className="text-xs text-ink-3">{row.bookings} حجز</span>
                          <Money value={moneyShort(row.revenue)} className="ms-auto text-sm font-extrabold" />
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
                          <span className="block h-full rounded-full transition-all duration-700" style={{ width: `${pct * 100}%`, background: SHIFT_COLOR[s] }} />
                        </div>
                        <span className="sr-only">{SHIFT_SHORT[s]}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <section className="card overflow-hidden">
            <div className="px-5 pt-5">
              <h2 className="font-black">التفاصيل</h2>
            </div>
            {!revenue.data ? (
              <Skeleton className="m-5 h-40" />
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead>
                  <tr className="border-y border-line bg-surface-2 text-xs text-ink-3">
                    <th className="px-5 py-2.5 text-right font-extrabold">الشهر</th>
                    <th className="px-3 py-2.5 text-right font-extrabold">الحجوزات</th>
                    <th className="hidden px-3 py-2.5 sm:table-cell" />
                    <th className="px-5 py-2.5 text-left font-extrabold">الإيراد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {[...rows].reverse().map((r) => (
                    <tr key={r.month} className={`cursor-pointer transition hover:bg-surface-2 ${selected === r.month ? "bg-brass-pale/40" : ""}`} onClick={() => setSelected(selected === r.month ? null : r.month)}>
                      <td className="px-5 py-3 font-bold">{monthLabel(r.month)}</td>
                      <td className="num px-3 py-3 text-ink-2">{r.bookings}</td>
                      <td className="hidden w-1/3 px-3 py-3 sm:table-cell">
                        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                          <span className="block h-full rounded-full bg-gradient-to-l from-brass-light to-brass-deep" style={{ width: `${best?.revenue ? (r.revenue / best.revenue) * 100 : 0}%` }} />
                        </div>
                      </td>
                      <td className="px-5 py-3 text-left">
                        <Money value={money(r.revenue)} className="font-extrabold" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-line">
                    <td className="px-5 py-3 font-black">الإجمالي</td>
                    <td className="num px-3 py-3 font-bold">{count}</td>
                    <td className="hidden sm:table-cell" />
                    <td className="px-5 py-3 text-left">
                      <Money value={money(total)} className="font-black" />
                    </td>
                  </tr>
                </tfoot>
              </table>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-bold text-ink-3">{label}</p>
      <p className="mt-2 text-2xl font-extrabold">{value ?? <Skeleton className="h-8 w-24" />}</p>
      {sub && <p className="mt-1 text-xs text-ink-2">{sub}</p>}
    </div>
  );
}
