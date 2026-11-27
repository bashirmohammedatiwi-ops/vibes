"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  BellRing,
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  Clock3,
  Heart,
  Hourglass,
  MessageCircle,
  Phone,
  Sparkles,
  Tag,
  Undo2,
  Warehouse,
  Activity,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import {
  EXTERNAL_COLOR,
  SHIFT_COLOR,
  dayOf,
  greeting,
  guestName,
  guestPhone,
  isExternal,
  longDate,
  moneyShort,
  ownerAmount,
  relativeDay,
  sameDay,
  shiftOf,
  today,
} from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Booking, Offer, OwnedRequest, Overview, Property, RevenueRow } from "@/lib/types";
import { Ring, Sparkline, StackBar } from "@/components/charts";
import { DateBlock, ErrorState, Money, SectionTitle, ShiftBadge, Skeleton, StatTile, StatusPill } from "@/components/ui";
import { ExternalBookingSheet } from "@/components/bookings";

export default function Dashboard() {
  const { user } = useAuth();
  const overview = useApi<Overview>("/api/provider/overview", { refreshMs: 60_000 });
  const revenue = useApi<RevenueRow[]>("/api/provider/revenue?months=6");
  const properties = useApi<Property[]>("/api/provider/properties");
  const offers = useApi<Offer[]>("/api/offers");
  const requests = useApi<{ cancellations: OwnedRequest[]; refunds: OwnedRequest[] }>("/api/booking-requests");
  const chats = useApi<{ unread: number }>("/api/conversations/unread");
  const [extOpen, setExtOpen] = useState(false);

  const o = overview.data;
  const name = user?.name?.split(" ")[0] || user?.provider?.businessName;
  const pendingRequests = [...(requests.data?.cancellations ?? []), ...(requests.data?.refunds ?? [])].filter((r) => r.status === "PENDING").length;
  const pendingOffers = (offers.data ?? []).filter((x) => x.status === "PENDING").length;
  const actionCount = (o?.pendingBookings ?? 0) + pendingRequests + pendingOffers;

  const series = [...(revenue.data ?? [])].sort((a, b) => a.month.localeCompare(b.month));
  const last = series[series.length - 1]?.revenue ?? 0;
  const prev = series[series.length - 2]?.revenue ?? 0;
  const trend = series.length >= 2 && prev > 0 ? ((last - prev) / prev) * 100 : null;

  const t = today();
  const todayArrivals = (o?.upcoming ?? []).filter((b) => sameDay(dayOf(b.startDate), t));
  const upcoming = (o?.upcoming ?? []).filter((b) => !sameDay(dayOf(b.startDate), t)).slice(0, 5);

  return (
    <div className="animate-fade-up space-y-6 lg:space-y-8">
      {/* التحية */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink-3">{longDate(t, true)}</p>
          <h1 className="mt-0.5 text-[1.6rem] font-black leading-tight lg:text-[2rem]">{greeting(name)}</h1>
        </div>
        <div className="hidden gap-2 sm:flex">
          <button className="btn btn-ghost" onClick={() => setExtOpen(true)} disabled={!properties.data?.length}>
            <CalendarPlus className="h-4 w-4" />
            حجز خارجي
          </button>
          <Link href="/calendar" className="btn btn-primary">
            <CalendarDays className="h-4 w-4" />
            التقويم
          </Link>
        </div>
      </div>

      {overview.error && !o ? (
        <ErrorState error={overview.error} onRetry={overview.reload} />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
            {/* بطاقة الأرباح */}
            <Link href="/earnings" className="hero-glow tap relative block overflow-hidden rounded-[1.5rem] p-5 text-white shadow-pop sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white/70">أرباح هذا الشهر</p>
                  {o ? (
                    <p className="mt-1 text-[2.4rem] font-extrabold leading-none sm:text-5xl">
                      <Money value={moneyShort(o.monthRevenue)} />
                    </p>
                  ) : (
                    <Skeleton className="mt-2 h-11 w-40 opacity-30" />
                  )}
                  <p className="mt-2 text-sm text-white/70">
                    {o ? (o.monthBookings === 1 ? "حجز مؤكد واحد هذا الشهر" : `${o.monthBookings} حجوزات مؤكدة هذا الشهر`) : "…"}
                  </p>
                </div>
                {trend !== null && (
                  <span
                    className={`pill num shrink-0 ${trend >= 0 ? "bg-[#34d399]/15 text-[#6ee7b7]" : "bg-[#f87171]/15 text-[#fca5a5]"}`}
                    dir="ltr"
                  >
                    {trend >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                    {Math.abs(trend).toFixed(0)}%
                  </span>
                )}
              </div>
              <Sparkline values={series.map((r) => r.revenue)} className="mt-4 h-16 w-full" />
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-extrabold text-brass-light">
                التقارير الكاملة
                <ArrowLeft className="h-4 w-4" />
              </span>
            </Link>

            {/* مركز القرارات */}
            <div className="card flex flex-col p-5">
              <div className="flex items-center gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${actionCount ? "bg-brass text-midnight" : "bg-success-pale text-success"}`}>
                  {actionCount ? <BellRing className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
                </span>
                <div>
                  <p className="font-black">{actionCount === 0 ? "لا شيء ينتظرك" : actionCount === 1 ? "أمر واحد ينتظر قرارك" : `${actionCount} أمور تنتظر قرارك`}</p>
                  <p className="text-xs text-ink-3">{actionCount === 0 ? "كل الطلبات محسومة — عمل رائع" : "أسرع ردّ = تقييم أعلى وحجوزات أكثر"}</p>
                </div>
              </div>
              <div className="mt-4 flex-1 space-y-2">
                <ActionRow href="/bookings?status=PENDING" icon={Hourglass} label="حجوزات جديدة للتأكيد" count={o?.pendingBookings ?? 0} />
                <ActionRow href="/requests" icon={Undo2} label="طلبات إلغاء أو استرداد" count={pendingRequests} />
                <ActionRow href="/offers" icon={Tag} label="عروض سعرية بانتظار رد الضيف" count={pendingOffers} muted />
                <ActionRow href="/messages" icon={MessageCircle} label="رسائل غير مقروءة" count={chats.data?.unread ?? 0} />
              </div>
            </div>
          </div>

          {/* مؤشرات */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatTile label="بانتظار ردّك" value={o?.pendingBookings ?? "–"} icon={Hourglass} href="/bookings?status=PENDING" highlight={!!o?.pendingBookings} />
            <StatTile label="حجوزات نشطة" value={o?.activeBookings ?? "–"} icon={Activity} href="/bookings" />
            <StatTile label="أماكنك" value={o?.propertyCount ?? "–"} icon={Warehouse} href="/properties" />
            <StatTile label="متابعون" value={o?.followersCount ?? "–"} icon={Heart} />
          </div>

          {/* اختصارات الهاتف */}
          <div className="grid grid-cols-2 gap-3 sm:hidden">
            <button className="btn btn-ghost" onClick={() => setExtOpen(true)} disabled={!properties.data?.length}>
              <CalendarPlus className="h-4 w-4" />
              حجز خارجي
            </button>
            <Link href="/calendar" className="btn btn-primary">
              <CalendarDays className="h-4 w-4" />
              التقويم
            </Link>
          </div>

          {/* غداً */}
          {!!o?.tomorrowBookings.length && (
            <Link href="/calendar" className="card tap flex items-center gap-4 border-brass/50 bg-brass-pale/40 p-4 hover:border-brass">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brass text-midnight">
                <Clock3 className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-black">غداً · {o.tomorrowBookings.length} حجز</p>
                <p className="truncate text-sm text-ink-2">
                  {Array.from(new Set(o.tomorrowBookings.map((b) => b.property?.name)))
                    .slice(0, 2)
                    .join("، ")}
                </p>
              </div>
              <div className="hidden gap-1.5 sm:flex">
                {(["MORNING", "EVENING", "FULL"] as const).map((s) => {
                  const n = o.tomorrowBookings.filter((b) => shiftOf(b) === s).length;
                  return n ? (
                    <span key={s} className="flex items-center gap-1">
                      <ShiftBadge shift={s} />
                      <span className="num text-xs font-bold">×{n}</span>
                    </span>
                  ) : null;
                })}
              </div>
              <ChevronLeft className="h-5 w-5 text-ink-3" />
            </Link>
          )}

          <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
            <div className="space-y-6">
              {/* برنامج اليوم */}
              <section>
                <SectionTitle
                  title="برنامج اليوم"
                  subtitle={!todayArrivals.length ? "لا وصول مسجّل اليوم" : todayArrivals.length === 1 ? "وصول واحد اليوم" : `${todayArrivals.length} وصولات اليوم`}
                />
                {!o ? (
                  <Skeleton className="h-24 w-full" />
                ) : todayArrivals.length === 0 ? (
                  <div className="card-flat flex items-center gap-4 border-dashed p-5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink-3">
                      <Sparkles className="h-5 w-5" />
                    </span>
                    <p className="text-sm leading-relaxed text-ink-2">يوم هادئ — استغلّه لتحديث الأسعار أو تسجيل حجوزاتك الخارجية حتى لا يُحجز اليوم مرتين.</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {todayArrivals.map((b) => (
                      <ArrivalRow key={b.id} b={b} />
                    ))}
                  </div>
                )}
              </section>

              {/* القادمون */}
              <section>
                <SectionTitle
                  title="القادمون"
                  subtitle="خلال الأيام القريبة"
                  action={
                    <Link href="/bookings" className="text-sm font-extrabold text-accent hover:underline">
                      الكل
                    </Link>
                  }
                />
                {!o ? (
                  <Skeleton className="h-40 w-full" />
                ) : upcoming.length === 0 ? (
                  <div className="card-flat p-5 text-sm text-ink-2">لا حجوزات قادمة بعد.</div>
                ) : (
                  <div className="card divide-y divide-line overflow-hidden">
                    {upcoming.map((b) => (
                      <UpcomingRow key={b.id} b={b} />
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* الإشغال */}
            <section>
              <SectionTitle title="الإشغال" subtitle="الأيام الثلاثون القادمة" />
              <div className="card p-5">
                {!o ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <>
                    <div className="flex items-center gap-4">
                      <Ring value={o.coverage.totalSlots ? (o.coverage.platformDays + o.coverage.externalDays) / o.coverage.totalSlots : 0} />
                      <div>
                        <p className="font-black">نسبة الأيام المحجوزة</p>
                        <p className="mt-1 text-sm text-ink-2">
                          {o.coverage.propertyCount === 0
                            ? "اربط مكانك مع الدعم لتبدأ"
                            : o.coverage.openDays > 0
                              ? `${o.coverage.openDays} يوماً ما زال متاحاً للضيوف`
                              : "تقويمك ممتلئ بالكامل"}
                        </p>
                      </div>
                    </div>
                    <div className="mt-5">
                      <StackBar
                        parts={[
                          { label: "عبر التطبيق", value: o.coverage.platformDays, color: "#1b3857" },
                          { label: "خارجي", value: o.coverage.externalDays, color: EXTERNAL_COLOR },
                          { label: "مغلق", value: o.coverage.closedDays, color: "#8b929b" },
                          { label: "متاح", value: o.coverage.openDays, color: "var(--c-line-strong)" },
                        ]}
                      />
                    </div>
                    <div className="mt-5 flex items-center gap-3 rounded-2xl bg-surface-2 p-3 text-xs leading-relaxed text-ink-2">
                      <CalendarPlus className="h-4 w-4 shrink-0 text-accent" />
                      <span className="flex-1">سجّل حجوزاتك خارج التطبيق ليختفي اليوم عن الضيوف.</span>
                      <button className="font-extrabold text-accent hover:underline" onClick={() => setExtOpen(true)} disabled={!properties.data?.length}>
                        سجّل
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        </>
      )}

      <ExternalBookingSheet open={extOpen} onClose={() => setExtOpen(false)} properties={properties.data ?? []} />
    </div>
  );
}

function ActionRow({ href, icon: Icon, label, count, muted = false }: { href: string; icon: typeof Hourglass; label: string; count: number; muted?: boolean }) {
  return (
    <Link href={href} className="tap flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2">
      <Icon className="h-4 w-4 text-ink-3" />
      <span className="flex-1 text-sm font-bold">{label}</span>
      <span
        className={`num flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-extrabold ${
          count ? (muted ? "bg-info-pale text-info" : "bg-brass text-midnight") : "bg-surface-2 text-ink-3"
        }`}
      >
        {count}
      </span>
      <ChevronLeft className="h-4 w-4 text-ink-3" />
    </Link>
  );
}

function ArrivalRow({ b }: { b: Booking }) {
  const shift = shiftOf(b);
  const phone = guestPhone(b);
  return (
    <div className="card relative flex items-center gap-3 p-3.5">
      <Link href={`/bookings/${b.id}`} className="absolute inset-0 rounded-[inherit]" aria-label="تفاصيل الحجز" />
      <span className="h-12 w-1.5 shrink-0 rounded-full" style={{ background: isExternal(b) ? EXTERNAL_COLOR : SHIFT_COLOR[shift] }} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-black">{guestName(b)}</p>
        <p className="truncate text-xs text-ink-2">
          {b.property?.name}
          {b.guests ? ` · ${b.guests} ضيف` : ""}
        </p>
      </div>
      <ShiftBadge shift={shift} external={isExternal(b)} />
      {phone && (
        <a href={`tel:+${phone.replace(/\D/g, "")}`} className="icon-btn relative z-10 border border-line" aria-label="اتصال">
          <Phone className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}

function UpcomingRow({ b }: { b: Booking }) {
  const d = dayOf(b.startDate);
  const amount = ownerAmount(b);
  return (
    <Link href={`/bookings/${b.id}`} className="flex items-center gap-3 p-3.5 transition hover:bg-surface-2">
      <DateBlock date={d} accent={isExternal(b) ? EXTERNAL_COLOR : SHIFT_COLOR[shiftOf(b)]} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-black">{guestName(b)}</p>
        <p className="truncate text-xs text-ink-2">
          {relativeDay(d)} · {b.property?.name}
        </p>
        <div className="mt-1 flex items-center gap-1.5">
          <ShiftBadge shift={shiftOf(b)} />
          <StatusPill status={b.status} />
        </div>
      </div>
      {amount > 0 && <Money value={moneyShort(amount)} className="text-sm font-extrabold" />}
    </Link>
  );
}
