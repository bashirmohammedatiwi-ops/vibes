"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarPlus, ChevronLeft, ChevronRight, Lock, LockOpen, MousePointerClick, Warehouse, X } from "lucide-react";
import { api } from "@/lib/api";
import {
  EXTERNAL_COLOR,
  MONTHS,
  SHIFT_COLOR,
  SHIFT_ORDER,
  SHIFT_SHORT,
  WEEKDAYS_SHORT,
  dateKey,
  dayOf,
  guestName,
  isExternal,
  longDate,
  monthKey,
  moneyShort,
  ownerAmount,
  relativeDay,
  sameDay,
  shiftOf,
  today,
} from "@/lib/format";
import { invalidate, useApi } from "@/lib/use-api";
import type { Booking, Page, PreviewDay, Property, Shift, Slot } from "@/lib/types";
import { ExternalBookingSheet } from "@/components/bookings";
import { useToast } from "@/components/providers";
import { EmptyState, Money, PageHeader, ShiftBadge, Skeleton, StatusPill } from "@/components/ui";

// الأسبوع يبدأ السبت (العراق)
const WEEK = [6, 0, 1, 2, 3, 4, 5];
const ACTIVE = new Set(["PENDING", "AWAITING_PAYMENT", "CONFIRMED", "COMPLETED"]);

export default function CalendarPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px] w-full" />}>
      <CalendarView />
    </Suspense>
  );
}

function CalendarView() {
  const params = useSearchParams();
  const toast = useToast();
  const properties = useApi<Property[]>("/api/provider/properties");
  const list = useMemo(() => properties.data ?? [], [properties.data]);
  const [pid, setPid] = useState<string | null>(params.get("property"));
  const initialDate = params.get("date");
  const [cursor, setCursor] = useState(() => {
    const d = initialDate ? new Date(`${initialDate}T00:00:00`) : today();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<Date[]>(() => [initialDate ? new Date(`${initialDate}T00:00:00`) : today()]);
  const [multi, setMulti] = useState(false);
  const [extOpen, setExtOpen] = useState(params.get("external") === "1");
  const [closeShifts, setCloseShifts] = useState<Shift[]>(["FULL"]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!pid && list.length) setPid(list[0].id);
  }, [list, pid]);
  const property = list.find((p) => p.id === pid);
  const mode = property?.bookingMode ?? "FULL_DAY";
  const shiftChoices: Shift[] = mode === "FULL_DAY" ? ["FULL"] : mode === "SHIFTS" ? ["MORNING", "EVENING"] : ["FULL", "MORNING", "EVENING"];
  useEffect(() => {
    setCloseShifts([shiftChoices[0]]);
  }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps

  const mKey = monthKey(cursor);
  const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  const bookings = useApi<Page<Booking>>(pid ? `/api/provider/bookings?propertyId=${pid}&pageSize=100` : null);
  const slots = useApi<Slot[]>(pid ? `/api/provider/properties/${pid}/availability?month=${mKey}` : null);
  const preview = useApi<{ days: PreviewDay[] }>(pid ? `/api/provider/properties/${pid}/pricing-preview?from=${dateKey(cursor)}&to=${dateKey(monthEnd)}` : null);

  const byDay = useMemo(() => {
    const map = new Map<string, Booking[]>();
    for (const b of bookings.data?.items ?? []) {
      if (!ACTIVE.has(b.status)) continue;
      const s = dayOf(b.startDate);
      const e = dayOf(b.endDate);
      const span = Math.min(60, Math.max(1, Math.round((e.getTime() - s.getTime()) / 86_400_000)));
      for (let i = 0; i < span; i++) {
        const k = dateKey(new Date(s.getFullYear(), s.getMonth(), s.getDate() + i));
        map.set(k, [...(map.get(k) ?? []), b]);
      }
    }
    return map;
  }, [bookings.data]);

  const closed = useMemo(() => {
    const map = new Map<string, Set<Shift>>();
    for (const s of slots.data ?? []) {
      if (s.isAvailable) continue;
      const k = s.date.slice(0, 10);
      if (!map.has(k)) map.set(k, new Set());
      map.get(k)!.add(s.shift);
    }
    return map;
  }, [slots.data]);

  const prices = useMemo(() => new Map((preview.data?.days ?? []).map((d) => [d.date, d])), [preview.data]);

  // شبكة الشهر
  const cells: Array<Date | null> = [];
  const lead = WEEK.indexOf(cursor.getDay());
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= monthEnd.getDate(); d++) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
  while (cells.length % 7) cells.push(null);

  const t = today();
  const isSel = (d: Date) => selected.some((s) => sameDay(s, d));
  function pick(d: Date) {
    if (multi) {
      setSelected((cur) => (cur.some((s) => sameDay(s, d)) ? cur.filter((s) => !sameDay(s, d)) : [...cur, d].sort((a, b) => a.getTime() - b.getTime())));
    } else setSelected([d]);
  }
  function shiftMonth(n: number) {
    setCursor((c) => new Date(c.getFullYear(), c.getMonth() + n, 1));
  }

  const selKeys = selected.map(dateKey);
  const single = selected.length === 1 ? selected[0] : null;
  const dayBookings = single ? (byDay.get(dateKey(single)) ?? []) : [];
  const anyClosed = selKeys.some((k) => closed.has(k));
  const pastSelected = selected.some((d) => d < t);

  async function applyClosure(close: boolean) {
    if (!pid || !selKeys.length) return;
    setSaving(true);
    try {
      if (close) {
        await api(`/api/provider/properties/${pid}/availability/bulk`, {
          method: "POST",
          body: { dates: selKeys, isAvailable: false, shifts: closeShifts },
        });
      } else {
        await api(`/api/provider/properties/${pid}/availability/clear`, { method: "POST", body: { dates: selKeys } });
      }
      toast(close ? (selKeys.length > 1 ? `أُغلق ${selKeys.length} أيام عن الضيوف` : "أُغلق اليوم عن الضيوف") : "عادت الأيام متاحة للضيوف");
      invalidate(`/api/provider/properties/${pid}`, "/api/provider/overview");
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر الحفظ", "error");
    } finally {
      setSaving(false);
    }
  }

  const monthBookings = (bookings.data?.items ?? [])
    .filter((b) => ACTIVE.has(b.status) && monthKey(dayOf(b.startDate)) === mKey)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  if (properties.data && !list.length) {
    return (
      <div>
        <PageHeader title="التقويم" />
        <div className="card">
          <EmptyState icon={Warehouse} title="لا أماكن مربوطة" subtitle="راسل الدعم لربط مزرعتك أو قاعتك بحسابك ثم أدر التقويم من هنا." />
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="التقويم"
        kicker="الحجوزات والإغلاق والأسعار"
        actions={
          <button className="btn btn-gold btn-sm" onClick={() => setExtOpen(true)} disabled={!list.length}>
            <CalendarPlus className="h-4 w-4" />
            حجز خارجي
          </button>
        }
      />

      {list.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:px-0">
          {list.map((p) => (
            <button key={p.id} className={`chip ${p.id === pid ? "chip-on" : ""}`} onClick={() => setPid(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        {/* الشهر */}
        <section className="card p-3 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <button className="icon-btn border border-line" onClick={() => shiftMonth(-1)} aria-label="الشهر السابق">
              <ChevronRight className="h-5 w-5" />
            </button>
            <h2 className="flex-1 text-center text-lg font-black">
              {MONTHS[cursor.getMonth()]} <span className="num">{cursor.getFullYear()}</span>
            </h2>
            <button className="icon-btn border border-line" onClick={() => shiftMonth(1)} aria-label="الشهر التالي">
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <button
              className={`chip ${multi ? "chip-on" : ""}`}
              onClick={() => {
                setMulti((m) => !m);
                if (multi) setSelected(selected.slice(0, 1));
              }}
            >
              <MousePointerClick className="h-4 w-4" />
              {multi ? `تحديد متعدد · ${selected.length}` : "تحديد عدة أيام"}
            </button>
            {(cursor.getMonth() !== t.getMonth() || cursor.getFullYear() !== t.getFullYear()) && (
              <button
                className="text-sm font-extrabold text-accent hover:underline"
                onClick={() => {
                  setCursor(new Date(t.getFullYear(), t.getMonth(), 1));
                  setSelected([t]);
                }}
              >
                اليوم
              </button>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {WEEK.map((w) => (
              <div key={w} className="pb-1 text-center text-[11px] font-extrabold text-ink-3">
                {WEEKDAYS_SHORT[w]}
              </div>
            ))}
            {cells.map((d, i) => {
              if (!d) return <div key={i} />;
              const k = dateKey(d);
              const day = byDay.get(k) ?? [];
              const shifts = new Set(day.map(shiftOf));
              const ext = day.some(isExternal);
              const cl = closed.get(k);
              const pv = prices.get(k);
              const past = d < t;
              const sel = isSel(d);
              const isToday = sameDay(d, t);
              return (
                <button
                  key={k}
                  onClick={() => pick(d)}
                  className={`tap relative flex aspect-square flex-col items-center rounded-xl border p-1 text-center sm:aspect-[1/0.92] sm:rounded-2xl sm:p-1.5 ${
                    sel
                      ? "border-brass bg-brass text-midnight shadow-[0_8px_20px_-10px_rgb(141_99_36/0.8)]"
                      : cl
                        ? "border-line bg-surface-2 text-ink-3"
                        : isToday
                          ? "border-brass/60 bg-brass-pale/50"
                          : "border-transparent hover:border-line hover:bg-surface-2"
                  } ${past && !sel ? "opacity-45" : ""}`}
                  aria-pressed={sel}
                  aria-label={longDate(d)}
                >
                  <span className={`num text-sm font-extrabold sm:text-base ${cl && !sel ? "line-through decoration-2" : ""} ${isToday && !sel ? "text-accent" : ""}`}>
                    {d.getDate()}
                  </span>
                  {pv?.prices?.full != null && !past && (
                    <span className={`num hidden text-[10px] font-bold leading-none sm:block ${sel ? "text-midnight/70" : pv.ruleId ? "text-accent" : "text-ink-3"}`}>
                      {moneyShort(pv.prices.full)}
                    </span>
                  )}
                  <span className="mt-auto flex w-full flex-col gap-[2px]">
                    {SHIFT_ORDER.filter((s) => shifts.has(s)).map((s) => (
                      <span key={s} className="h-[3px] w-full rounded-full sm:h-1" style={{ background: sel ? "#0f2138" : SHIFT_COLOR[s] }} />
                    ))}
                  </span>
                  {ext && <span className="absolute left-1 top-1 h-1.5 w-1.5 rounded-full sm:left-1.5 sm:top-1.5" style={{ background: sel ? "#0f2138" : EXTERNAL_COLOR }} />}
                  {cl && <Lock className={`absolute right-1 top-1 h-2.5 w-2.5 sm:right-1.5 sm:top-1.5 sm:h-3 sm:w-3 ${sel ? "text-midnight" : "text-ink-3"}`} />}
                </button>
              );
            })}
          </div>

          <Legend />
        </section>

        {/* اللوحة الجانبية */}
        <aside className="space-y-4">
          <section className="card p-5">
            {single ? (
              <>
                <p className="text-xs font-extrabold text-accent">{relativeDay(single)}</p>
                <h3 className="text-lg font-black">{longDate(single, true)}</h3>
                {prices.get(dateKey(single)) && (
                  <p className="mt-1 text-sm text-ink-2">
                    سعر اليوم: <Money value={moneyShort(prices.get(dateKey(single))!.prices.full)} className="font-extrabold text-ink" />
                    {prices.get(dateKey(single))!.ruleName && <span className="pill ms-2 bg-brass-pale text-accent">{prices.get(dateKey(single))!.ruleName}</span>}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-xs font-extrabold text-accent">تحديد متعدد</p>
                <h3 className="text-lg font-black">{selected.length ? `${selected.length} أيام محددة` : "اختر أياماً من التقويم"}</h3>
                {!!selected.length && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selected.slice(0, 10).map((d) => (
                      <button key={dateKey(d)} className="pill bg-surface-2 text-ink-2" onClick={() => pick(d)}>
                        <span className="num">{`${d.getDate()}/${d.getMonth() + 1}`}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                    {selected.length > 10 && <span className="pill bg-surface-2 text-ink-3">+{selected.length - 10}</span>}
                  </div>
                )}
              </>
            )}

            {single && (
              <div className="mt-4 space-y-2">
                {bookings.loading ? (
                  <Skeleton className="h-14 w-full" />
                ) : dayBookings.length === 0 ? (
                  <p className="rounded-2xl bg-surface-2 p-3 text-sm text-ink-2">{closed.has(dateKey(single)) ? "اليوم مغلق عن الضيوف." : "لا حجوزات في هذا اليوم."}</p>
                ) : (
                  dayBookings.map((b) => (
                    <Link key={b.id} href={`/bookings/${b.id}`} className="tap flex items-center gap-3 rounded-2xl border border-line p-3 hover:border-line-strong">
                      <span className="h-9 w-1.5 rounded-full" style={{ background: isExternal(b) ? EXTERNAL_COLOR : SHIFT_COLOR[shiftOf(b)] }} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-black">{guestName(b)}</span>
                        <span className="mt-0.5 flex items-center gap-1.5">
                          <ShiftBadge shift={shiftOf(b)} external={isExternal(b)} />
                        </span>
                      </span>
                      <StatusPill status={b.status} />
                    </Link>
                  ))
                )}
              </div>
            )}
          </section>

          {/* الإغلاق */}
          <section className="card p-5">
            <p className="flex items-center gap-2 font-black">
              <Lock className="h-4 w-4 text-ink-3" />
              إدارة الإغلاق
            </p>
            <p className="mt-1 text-sm text-ink-2">أغلق الأيام التي لا تستقبل فيها ضيوفاً (صيانة، استخدام خاص…). لن يراها الضيوف متاحة.</p>
            {shiftChoices.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {shiftChoices.map((s) => {
                  const on = closeShifts.includes(s);
                  return (
                    <button
                      key={s}
                      className={`chip ${on ? "chip-on" : ""}`}
                      onClick={() =>
                        setCloseShifts((cur) => (on ? (cur.length > 1 ? cur.filter((x) => x !== s) : cur) : s === "FULL" ? ["FULL"] : [...cur.filter((x) => x !== "FULL"), s]))
                      }
                    >
                      <span className="h-2 w-2 rounded-full" style={{ background: SHIFT_COLOR[s] }} />
                      {SHIFT_SHORT[s]}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button className="btn btn-primary" disabled={saving || !selected.length || pastSelected} onClick={() => applyClosure(true)}>
                <Lock className="h-4 w-4" />
                إغلاق
              </button>
              <button className="btn btn-ghost" disabled={saving || !anyClosed} onClick={() => applyClosure(false)}>
                <LockOpen className="h-4 w-4" />
                فتح
              </button>
            </div>
            {pastSelected && <p className="mt-2 text-xs font-bold text-warning">لا يمكن إغلاق أيام مضت.</p>}
          </section>

          <section className="card border-brass/40 bg-brass-pale/30 p-5">
            <p className="font-black">سجّل الحجز الخارجي</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">إذا جاءك ضيف من واتساب أو مباشرة ولم تسجّله، سيظهر اليوم متاحاً على VIBES وقد يُحجز مرتين.</p>
            <button className="btn btn-gold mt-3 w-full" onClick={() => setExtOpen(true)}>
              <CalendarPlus className="h-4 w-4" />
              حجز خارجي {single ? `ليوم ${single.getDate()}/${single.getMonth() + 1}` : ""}
            </button>
          </section>
        </aside>
      </div>

      {/* حجوزات الشهر */}
      <section className="mt-6">
        <h2 className="mb-3 text-base font-black lg:text-lg">حجوزات {MONTHS[cursor.getMonth()]}</h2>
        {bookings.loading ? (
          <Skeleton className="h-32 w-full" />
        ) : monthBookings.length === 0 ? (
          <div className="card-flat p-5 text-sm text-ink-2">لا حجوزات في هذا الشهر.</div>
        ) : (
          <div className="card divide-y divide-line overflow-hidden">
            {monthBookings.map((b) => {
              const d = dayOf(b.startDate);
              return (
                <Link key={b.id} href={`/bookings/${b.id}`} className="flex items-center gap-3 p-3.5 transition hover:bg-surface-2">
                  <span className="h-10 w-1.5 rounded-full" style={{ background: isExternal(b) ? EXTERNAL_COLOR : SHIFT_COLOR[shiftOf(b)] }} />
                  <span className="num w-10 text-center text-lg font-extrabold">{d.getDate()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-black">{guestName(b)}</span>
                    <span className="text-xs text-ink-2">
                      {relativeDay(d)}
                      {isExternal(b) ? " · خارجي" : ""}
                    </span>
                  </span>
                  <ShiftBadge shift={shiftOf(b)} />
                  {ownerAmount(b) > 0 && <Money value={moneyShort(ownerAmount(b))} className="hidden text-sm font-extrabold sm:inline" />}
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <ExternalBookingSheet open={extOpen} onClose={() => setExtOpen(false)} properties={list} propertyId={pid} date={single ?? selected[0] ?? null} />
    </div>
  );
}

function Legend() {
  return (
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3 text-[11px] font-bold text-ink-2">
      {SHIFT_ORDER.map((s) => (
        <span key={s} className="flex items-center gap-1.5">
          <span className="h-1 w-4 rounded-full" style={{ background: SHIFT_COLOR[s] }} />
          {SHIFT_SHORT[s]}
        </span>
      ))}
      <span className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full" style={{ background: EXTERNAL_COLOR }} />
        خارجي
      </span>
      <span className="flex items-center gap-1.5">
        <Lock className="h-3 w-3" />
        مغلق
      </span>
      <span className="flex items-center gap-1.5 text-accent">
        <span className="num">180K</span>
        سعر اليوم (ذهبي = قاعدة خاصة)
      </span>
    </div>
  );
}
