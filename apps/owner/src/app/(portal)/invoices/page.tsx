"use client";

import Link from "next/link";
import { useState } from "react";
import { Printer, ReceiptText } from "lucide-react";
import { api } from "@/lib/api";
import { dayOf, displayPhone, money, shortDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Invoice } from "@/lib/types";
import { useToast } from "@/components/providers";
import { EmptyState, ErrorState, ListSkeleton, Money, PageHeader, Pill } from "@/components/ui";

export default function InvoicesPage() {
  const res = useApi<Invoice[]>("/api/invoices");
  const toast = useToast();
  const [printing, setPrinting] = useState<string | null>(null);

  async function print(inv: Invoice) {
    // نافذة تُفتح فوراً (قبل الطلب) حتى لا يمنعها المتصفح
    const w = window.open("", "_blank");
    setPrinting(inv.id);
    try {
      const html = await api<string>(`/api/invoices/${inv.id}/print`);
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
      }
    } catch (e) {
      w?.close();
      toast(e instanceof Error ? e.message : "تعذر الطباعة", "error");
    } finally {
      setPrinting(null);
    }
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title="الفواتير" kicker="فواتير حجوزات ممتلكاتك" />
      {res.error && !res.data ? (
        <ErrorState error={res.error} onRetry={res.reload} />
      ) : !res.data ? (
        <ListSkeleton />
      ) : res.data.length === 0 ? (
        <div className="card">
          <EmptyState icon={ReceiptText} title="لا فواتير بعد" subtitle="تُصدر الفاتورة تلقائياً مع كل حجز عبر التطبيق." />
        </div>
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {res.data.map((inv) => (
            <div key={inv.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-ink-2">
                <ReceiptText className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="num font-black">{inv.number}</p>
                <p className="truncate text-sm text-ink-2">
                  {inv.booking?.property?.name}
                  {inv.booking?.startDate ? ` · ${shortDate(dayOf(inv.booking.startDate))}` : ""}
                  {inv.booking?.user ? ` · ${inv.booking.user.name || displayPhone(inv.booking.user.phone)}` : ""}
                </p>
              </div>
              <Pill tone={inv.paidAt || inv.status === "PAID" ? "success" : "warning"} dot>
                {inv.paidAt || inv.status === "PAID" ? "مدفوعة" : "صادرة"}
              </Pill>
              <Money value={money(inv.total)} className="font-extrabold" />
              <div className="flex gap-2">
                <Link href={`/bookings/${inv.bookingId}`} className="btn btn-ghost btn-sm">
                  الحجز
                </Link>
                <button className="btn btn-ghost btn-sm" onClick={() => print(inv)} disabled={printing === inv.id}>
                  <Printer className="h-4 w-4" />
                  طباعة
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
