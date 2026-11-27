"use client";

import Link from "next/link";
import { Check, Undo2, X } from "lucide-react";
import { api } from "@/lib/api";
import { displayPhone, timeAgo } from "@/lib/format";
import { invalidate, useAction, useApi } from "@/lib/use-api";
import type { OwnedRequest } from "@/lib/types";
import { useConfirm, useToast } from "@/components/providers";
import { EmptyState, ErrorState, ListSkeleton, PageHeader, Pill } from "@/components/ui";

type Row = OwnedRequest & { kind: "cancel" | "refund" };

export default function RequestsPage() {
  const res = useApi<{ cancellations: OwnedRequest[]; refunds: OwnedRequest[] }>("/api/booking-requests");
  const confirm = useConfirm();
  const toast = useToast();
  const { busy, run } = useAction();

  const rows: Row[] = [
    ...(res.data?.cancellations ?? []).map((r) => ({ ...r, kind: "cancel" as const })),
    ...(res.data?.refunds ?? []).map((r) => ({ ...r, kind: "refund" as const })),
  ].sort((a, b) => (a.status === "PENDING" ? 0 : 1) - (b.status === "PENDING" ? 0 : 1) || b.createdAt.localeCompare(a.createdAt));

  async function decide(r: Row, approve: boolean) {
    let note: string | undefined;
    if (approve) {
      const ok = await confirm({
        title: "الموافقة على الإلغاء",
        message: "سيُلغى الحجز فوراً. إن وُجد دفع مؤكد يبقى الاسترداد المالي لمراجعة فريق VIBES.",
        confirmLabel: "موافقة",
      });
      if (!ok) return;
    } else {
      const v = await confirm({
        title: "رفض الطلب",
        message: "اكتب للضيف سبب الرفض — يصله في إشعار.",
        confirmLabel: "رفض",
        destructive: true,
        prompt: { label: "سبب الرفض", required: "أضف سبب الرفض" },
      });
      if (!v || v === true) return;
      note = v;
    }
    await run(r.id, async () => {
      try {
        await api(`/api/cancellations/${r.id}`, { method: "PATCH", body: { approve, ...(note ? { note } : {}) } });
        toast(approve ? "أُلغي الحجز — الاسترداد إن وُجد يراجعه الفريق" : "رُفض طلب الإلغاء");
        invalidate("/api/booking-requests", "/api/provider/");
      } catch (e) {
        toast(e instanceof Error ? e.message : "تعذر التحديث", "error");
      }
    });
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title="طلبات الإلغاء والاسترداد" kicker="طلبات ضيوفك" />
      {res.error && !res.data ? (
        <ErrorState error={res.error} onRetry={res.reload} />
      ) : !res.data ? (
        <ListSkeleton />
      ) : rows.length === 0 ? (
        <div className="card">
          <EmptyState icon={Undo2} title="لا طلبات" subtitle="ستظهر هنا طلبات إلغاء واسترداد حجوزات ممتلكاتك." />
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((r) => (
            <div key={`${r.kind}-${r.id}`} className="card p-4">
              <div className="flex flex-wrap items-start gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${r.kind === "cancel" ? "bg-danger-pale text-danger" : "bg-info-pale text-info"}`}>
                  <Undo2 className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-black">
                    {r.booking?.property?.name ?? "حجز"} · {r.kind === "cancel" ? "طلب إلغاء" : "طلب استرداد"}
                  </p>
                  <p className="text-sm text-ink-2">
                    {r.user?.name || displayPhone(r.user?.phone)} · {timeAgo(r.createdAt)}
                  </p>
                  {r.reason && <p className="mt-2 rounded-xl bg-surface-2 px-3 py-2 text-sm leading-relaxed">«{r.reason}»</p>}
                </div>
                <Pill tone={r.status === "PENDING" ? "warning" : r.status === "APPROVED" ? "success" : "danger"} dot>
                  {r.status === "PENDING" ? "معلّق" : r.status === "APPROVED" ? "مقبول" : "مرفوض"}
                </Pill>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <Link href={`/bookings/${r.bookingId}`} className="btn btn-ghost btn-sm">
                  عرض الحجز
                </Link>
                <span className="flex-1" />
                {r.status === "PENDING" && r.kind === "cancel" ? (
                  <>
                    <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => decide(r, false)}>
                      <X className="h-4 w-4" />
                      رفض
                    </button>
                    <button className="btn btn-success btn-sm" disabled={!!busy} onClick={() => decide(r, true)}>
                      <Check className="h-4 w-4" />
                      موافقة
                    </button>
                  </>
                ) : r.status === "PENDING" ? (
                  <span className="text-xs font-bold text-ink-3">الاسترداد المالي يراجعه فريق VIBES</span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
