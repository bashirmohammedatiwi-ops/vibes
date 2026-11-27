"use client";

import Link from "next/link";
import { use } from "react";
import { Check, Copy, ExternalLink, StickyNote, X } from "lucide-react";
import {
  SHIFT_LABEL,
  dayOf,
  displayPhone,
  guestName,
  guestPhone,
  isExternal,
  longDate,
  money,
  num,
  ownerAmount,
  relativeDay,
  shiftOf,
  timeAgo,
} from "@/lib/format";
import { publicSite } from "@/lib/config";
import { useApi } from "@/lib/use-api";
import type { Booking } from "@/lib/types";
import { canCancelExternal, canDecide, ContactButtons, useBookingActions } from "@/components/bookings";
import { useToast } from "@/components/providers";
import { ErrorState, Money, PageHeader, Pill, ShiftBadge, Skeleton, StatusPill } from "@/components/ui";

export default function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const res = useApi<Booking>(`/api/provider/bookings/${id}`);
  const actions = useBookingActions();
  const toast = useToast();
  const b = res.data;

  if (res.error && !b) {
    return (
      <div>
        <PageHeader title="تفاصيل الحجز" back="/bookings" />
        <ErrorState error={res.error} onRetry={res.reload} />
      </div>
    );
  }
  if (!b) {
    return (
      <div className="space-y-4">
        <PageHeader title="تفاصيل الحجز" back="/bookings" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const start = dayOf(b.startDate);
  const end = dayOf(b.endDate);
  const nights = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000));
  const external = isExternal(b);
  const phone = guestPhone(b);
  const loyalty = num(b.loyaltyDiscount);
  const discount = num(b.discountAmount);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="تفاصيل الحجز"
        back="/bookings"
        kicker={external ? "حجز خارجي" : "حجز عبر تطبيق VIBES"}
        actions={<StatusPill status={b.status} />}
      />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          {/* الملخص */}
          <section className="card overflow-hidden">
            <div className="hero-glow p-5 text-white sm:p-6">
              <a
                href={`${publicSite()}/go/${b.propertyId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-white/70 hover:text-white"
              >
                {b.property?.name}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <h2 className="mt-1 text-2xl font-black sm:text-3xl">{guestName(b)}</h2>
              <p className="mt-2 text-white/75">
                {longDate(start, true)}
                {nights > 1 && ` ← ${longDate(new Date(end.getTime() - 86_400_000))}`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="pill bg-white/10 text-white">{relativeDay(start)}</span>
                <span className="pill bg-white/10 text-white">{SHIFT_LABEL[shiftOf(b)]}</span>
                {nights > 1 && <span className="pill bg-white/10 text-white">{nights} أيام</span>}
                {external && <span className="pill bg-brass text-midnight">خارجي</span>}
              </div>
            </div>
            <dl className="divide-y divide-line">
              <Row label="الحالة">
                <StatusPill status={b.status} />
              </Row>
              <Row label="الفترة">
                <ShiftBadge shift={shiftOf(b)} />
              </Row>
              {!!b.guests && (
                <Row label="الضيوف">
                  <span className="num font-extrabold">{b.guests}</span>
                </Row>
              )}
              {b.payment && (
                <Row label="الدفع">
                  <Pill tone={b.payment.status === "PAID" ? "success" : "warning"} dot>
                    {b.payment.status === "PAID" ? "مدفوع" : "بانتظار الدفع"}
                  </Pill>
                </Row>
              )}
              {b.invoice?.number && (
                <Row label="الفاتورة">
                  <span className="num font-bold">{b.invoice.number}</span>
                </Row>
              )}
              <Row label="أُنشئ">
                <span className="text-sm text-ink-2">{timeAgo(b.createdAt)}</span>
              </Row>
            </dl>
          </section>

          {b.notes && (
            <section className="card p-5">
              <p className="flex items-center gap-2 font-black">
                <StickyNote className="h-4 w-4 text-accent" />
                ملاحظات
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-2">{b.notes}</p>
            </section>
          )}
        </div>

        <div className="space-y-5">
          {/* المبلغ */}
          <section className="card p-5">
            <p className="text-sm font-bold text-ink-2">مستحقك من الحجز</p>
            <p className="mt-1 text-3xl font-extrabold">
              <Money value={money(ownerAmount(b))} />
            </p>
            {(loyalty > 0 || discount > 0) && (
              <div className="mt-4 space-y-2 rounded-2xl bg-surface-2 p-3 text-sm">
                {discount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-2">خصم كوبون</span>
                    <Money value={money(discount)} className="font-bold" />
                  </div>
                )}
                {loyalty > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-2">خصم الولاء (تتحمّله المنصة)</span>
                    <Money value={money(loyalty)} className="font-bold text-success" />
                  </div>
                )}
                <div className="flex justify-between border-t border-line pt-2">
                  <span className="text-ink-2">يدفع الزبون</span>
                  <Money value={money(b.totalPrice)} className="font-extrabold" />
                </div>
              </div>
            )}
          </section>

          {/* التواصل */}
          <section className="card p-5">
            <p className="font-black">تواصل مع الضيف</p>
            {phone && (
              <button
                className="mt-2 flex items-center gap-2 text-sm font-bold text-ink-2 hover:text-ink"
                onClick={() => {
                  navigator.clipboard?.writeText(phone).then(() => toast("تم نسخ الرقم", "info"));
                }}
              >
                <span className="num" dir="ltr">
                  {displayPhone(phone)}
                </span>
                <Copy className="h-3.5 w-3.5" />
              </button>
            )}
            <div className="mt-4">
              <ContactButtons b={b} size="md" />
            </div>
            {!phone && external && <p className="mt-2 text-sm text-ink-3">لم يُسجَّل رقم لهذا الضيف.</p>}
          </section>

          {/* الإجراءات */}
          {(canDecide(b) || canCancelExternal(b)) && (
            <section className="card p-5">
              <p className="font-black">{canDecide(b) ? "هل تقبل هذا الحجز؟" : "إدارة الحجز الخارجي"}</p>
              <p className="mt-1 text-sm text-ink-2">
                {canDecide(b) ? "عند التأكيد يُبلَّغ الضيف فوراً ويُقفل الموعد في تقويمك." : "إلغاء الحجز يعيد الموعد متاحاً لضيوف التطبيق."}
              </p>
              <div className="mt-4 flex gap-2">
                {canDecide(b) ? (
                  <>
                    <button className="btn btn-success flex-1" disabled={!!actions.busy} onClick={() => actions.accept(b).then(res.reload)}>
                      <Check className="h-4 w-4" />
                      تأكيد الحجز
                    </button>
                    <button className="btn btn-ghost flex-1" disabled={!!actions.busy} onClick={() => actions.cancel(b).then(res.reload)}>
                      <X className="h-4 w-4" />
                      رفض
                    </button>
                  </>
                ) : (
                  <button className="btn btn-danger-soft flex-1" disabled={!!actions.busy} onClick={() => actions.cancel(b).then(res.reload)}>
                    إلغاء الحجز الخارجي
                  </button>
                )}
              </div>
            </section>
          )}

          <Link href={`/calendar?property=${b.propertyId}&date=${b.startDate.slice(0, 10)}`} className="btn btn-ghost w-full">
            عرض اليوم في التقويم
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3.5">
      <dt className="text-sm font-bold text-ink-2">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
