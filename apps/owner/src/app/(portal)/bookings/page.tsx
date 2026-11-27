"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarPlus, ClipboardList, Download, Search, SearchX } from "lucide-react";
import { SHIFT_LABEL, dayOf, guestName, guestPhone, ownerAmount, shiftOf, STATUS_LABEL } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Booking, Page, Property, Shift } from "@/lib/types";
import { BookingRow, ExternalBookingSheet, useBookingActions } from "@/components/bookings";
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/ui";

const STATUS = [
  { v: "", l: "الكل" },
  { v: "PENDING", l: "بانتظار التأكيد" },
  { v: "CONFIRMED", l: "مؤكدة" },
  { v: "COMPLETED", l: "مكتملة" },
  { v: "CANCELLED", l: "ملغاة" },
];
const ORIGIN = [
  { v: "", l: "كل المصادر" },
  { v: "PLATFORM", l: "تطبيق VIBES" },
  { v: "EXTERNAL", l: "خارجي" },
];
const SHIFTS: Array<{ v: Shift | ""; l: string }> = [
  { v: "", l: "كل الفترات" },
  { v: "MORNING", l: "صباح" },
  { v: "EVENING", l: "مساء" },
  { v: "FULL", l: "يوم كامل" },
];

export default function BookingsPage() {
  return (
    <Suspense fallback={<ListSkeleton rows={5} />}>
      <Bookings />
    </Suspense>
  );
}

function Bookings() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") ?? "";
  const origin = params.get("origin") ?? "";
  const propertyId = params.get("propertyId") ?? "";
  const [shift, setShift] = useState<Shift | "">("");
  const [q, setQ] = useState("");
  const [extOpen, setExtOpen] = useState(false);
  const [limit, setLimit] = useState(50);

  const qs = new URLSearchParams({ pageSize: String(limit) });
  if (status) qs.set("status", status);
  if (origin) qs.set("origin", origin);
  if (propertyId) qs.set("propertyId", propertyId);
  const list = useApi<Page<Booking>>(`/api/provider/bookings?${qs}`);
  const properties = useApi<Property[]>("/api/provider/properties");
  const actions = useBookingActions();

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/bookings${next.toString() ? `?${next}` : ""}`, { scroll: false });
  }

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (list.data?.items ?? []).filter((b) => {
      if (shift && shiftOf(b) !== shift) return false;
      if (!term) return true;
      return [b.property?.name, b.user?.name, b.user?.phone, b.guestName, b.guestPhone, SHIFT_LABEL[shiftOf(b)]]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term));
    });
  }, [list.data, q, shift]);

  function exportCsv() {
    const rows = [
      ["التاريخ", "المكان", "الضيف", "الهاتف", "الفترة", "الضيوف", "الحالة", "المصدر", "المبلغ"],
      ...items.map((b) => [
        b.startDate.slice(0, 10),
        b.property?.name ?? "",
        guestName(b),
        guestPhone(b) ?? "",
        SHIFT_LABEL[shiftOf(b)],
        String(b.guests ?? ""),
        STATUS_LABEL[b.status] ?? b.status,
        b.origin === "EXTERNAL" ? "خارجي" : "التطبيق",
        String(ownerAmount(b)),
      ]),
    ];
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `vibes-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const total = list.data?.total ?? 0;
  const sorted = [...items].sort((a, b) => {
    // المعلّقة أولاً ثم الأقرب موعداً
    const pa = a.status === "PENDING" ? 0 : 1;
    const pb = b.status === "PENDING" ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return dayOf(b.startDate).getTime() - dayOf(a.startDate).getTime();
  });

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الحجوزات"
        kicker="حجوزات ممتلكاتي"
        subtitle={list.data ? `${total} حجز${propertyId ? ` · ${properties.data?.find((p) => p.id === propertyId)?.name ?? ""}` : ""}` : undefined}
        actions={
          <>
            <button className="btn btn-ghost btn-sm" onClick={exportCsv} disabled={!items.length}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">تصدير</span>
            </button>
            <button className="btn btn-gold btn-sm" onClick={() => setExtOpen(true)} disabled={!properties.data?.length}>
              <CalendarPlus className="h-4 w-4" />
              حجز خارجي
            </button>
          </>
        }
      />

      <div className="sticky top-14 z-20 -mx-4 mb-4 space-y-3 bg-canvas/90 px-4 pb-3 pt-1 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-16 lg:-mx-8 lg:px-8">
        <div className="flex flex-col gap-2 lg:flex-row">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
            <input className="field pr-10" placeholder="بحث باسم الضيف أو المكان أو الهاتف" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div className="flex gap-2">
            {(properties.data?.length ?? 0) > 1 && (
              <select className="field lg:w-52" value={propertyId} onChange={(e) => setParam("propertyId", e.target.value)} aria-label="المكان">
                <option value="">كل الأماكن</option>
                {properties.data!.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )}
            <select className="field lg:w-40" value={shift} onChange={(e) => setShift(e.target.value as Shift | "")} aria-label="الفترة">
              {SHIFTS.map((s) => (
                <option key={s.v} value={s.v}>
                  {s.l}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {STATUS.map((s) => (
            <button key={s.v} className={`chip ${status === s.v ? "chip-on" : ""}`} onClick={() => setParam("status", s.v)}>
              {s.l}
            </button>
          ))}
          <span className="mx-1 w-px shrink-0 bg-line" />
          {ORIGIN.map((s) => (
            <button key={s.v} className={`chip ${origin === s.v ? "chip-on" : ""}`} onClick={() => setParam("origin", s.v)}>
              {s.l}
            </button>
          ))}
        </div>
      </div>

      {list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <ListSkeleton rows={5} />
      ) : list.data.items.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={ClipboardList}
            title="لا حجوزات"
            subtitle="حجوزات التطبيق والخارجية تظهر هنا. سجّل الخارجي ليُغلق اليوم عن الضيوف."
            action={
              <button className="btn btn-gold" onClick={() => setExtOpen(true)} disabled={!properties.data?.length}>
                <CalendarPlus className="h-4 w-4" />
                حجز خارجي
              </button>
            }
          />
        </div>
      ) : sorted.length === 0 ? (
        <div className="card">
          <EmptyState icon={SearchX} title="لا نتائج" subtitle="جرّب كلمات أخرى أو غيّر الفلتر." />
        </div>
      ) : (
        <div className="space-y-2.5">
          {sorted.map((b) => (
            <BookingRow key={b.id} b={b} actions={actions} />
          ))}
          {total > list.data.items.length && (
            <button className="btn btn-ghost mx-auto mt-4 flex" onClick={() => setLimit((l) => l + 50)} disabled={list.validating}>
              {list.validating ? "جارٍ التحميل…" : `عرض المزيد (${total - list.data.items.length})`}
            </button>
          )}
        </div>
      )}

      <ExternalBookingSheet open={extOpen} onClose={() => setExtOpen(false)} properties={properties.data ?? []} propertyId={propertyId || undefined} />
    </div>
  );
}
