"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, Tag } from "lucide-react";
import { api } from "@/lib/api";
import { addDays, dateKey, dayOf, displayPhone, longDate, money, normalizePhone, parseAmount, shortDate, timeAgo, today } from "@/lib/format";
import { invalidate, useApi } from "@/lib/use-api";
import type { Offer, Property } from "@/lib/types";
import { useToast } from "@/components/providers";
import { Sheet } from "@/components/sheet";
import { EmptyState, ErrorState, Field, ListSkeleton, Money, PageHeader, Pill } from "@/components/ui";

export default function OffersPage() {
  const offers = useApi<Offer[]>("/api/offers");
  const properties = useApi<Property[]>("/api/provider/properties");
  const [open, setOpen] = useState(false);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="العروض السعرية"
        kicker="سعر خاص لضيف وتاريخ محدد"
        subtitle="يصل العرض للضيف في التطبيق، وعند قبوله يتحول إلى حجز تلقائياً."
        actions={
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)} disabled={!properties.data?.length}>
            <Plus className="h-4 w-4" />
            عرض جديد
          </button>
        }
      />
      {offers.error && !offers.data ? (
        <ErrorState error={offers.error} onRetry={offers.reload} />
      ) : !offers.data ? (
        <ListSkeleton />
      ) : offers.data.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Tag}
            title="لا عروض مرسلة"
            subtitle="أرسل سعراً خاصاً لضيف سألك عن موعد — يقبله بضغطة من التطبيق."
            action={
              <button className="btn btn-primary" onClick={() => setOpen(true)} disabled={!properties.data?.length}>
                إنشاء عرض
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {offers.data.map((o) => {
            const pending = o.status === "PENDING";
            const accepted = o.status === "ACCEPTED";
            return (
              <article key={o.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-black">{o.property?.name ?? "عرض سعر"}</p>
                    <p className="text-sm text-ink-2">
                      {o.customer?.name || displayPhone(o.customer?.phone ?? o.customerPhone)}
                      {o.createdAt ? ` · ${timeAgo(o.createdAt)}` : ""}
                    </p>
                  </div>
                  <Pill tone={pending ? "info" : accepted ? "success" : "neutral"} dot>
                    {pending ? "بانتظار رد الضيف" : accepted ? "مقبول" : o.status === "REJECTED" ? "مرفوض" : "منتهٍ"}
                  </Pill>
                </div>
                <p className="mt-3 text-2xl font-extrabold">
                  <Money value={money(o.amount)} />
                </p>
                {o.startDate && o.endDate && (
                  <p className="mt-1 text-sm text-ink-2">
                    {shortDate(dayOf(o.startDate))} ← {shortDate(addDays(dayOf(o.endDate), -1))}
                  </p>
                )}
                {o.message && <p className="mt-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">{o.message}</p>}
                {o.bookingId && (
                  <Link href={`/bookings/${o.bookingId}`} className="btn btn-ghost btn-sm mt-3">
                    فتح الحجز
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}
      <CreateOffer open={open} onClose={() => setOpen(false)} properties={properties.data ?? []} />
    </div>
  );
}

function CreateOffer({ open, onClose, properties }: { open: boolean; onClose: () => void; properties: Property[] }) {
  const toast = useToast();
  const [pid, setPid] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPid(properties[0]?.id ?? "");
    setPhone("");
    setAmount("");
    const s = addDays(today(), 7);
    setStart(dateKey(s));
    setEnd(dateKey(s));
    setMessage("");
    setError(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!/^964\d{10}$/.test(p)) return setError("أدخل رقم هاتف الضيف العراقي، مثل 07XXXXXXXXX");
    const a = parseAmount(amount);
    if (!a || a <= 0) return setError("أدخل مبلغ العرض");
    if (!start || !end || end < start) return setError("تحقق من التواريخ");
    setSaving(true);
    setError(null);
    try {
      const s = new Date(`${start}T00:00:00Z`);
      const en = new Date(`${end}T00:00:00Z`);
      en.setUTCDate(en.getUTCDate() + 1);
      await api("/api/offers", {
        method: "POST",
        body: { propertyId: pid, customerPhone: p, startDate: s.toISOString(), endDate: en.toISOString(), amount: a, message: message.trim() },
      });
      toast("تم إرسال العرض للضيف");
      invalidate("/api/offers", "/api/provider/overview");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر الإرسال");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="عرض سعر خاص"
      subtitle="الضيف يجب أن يملك حساباً في VIBES بهذا الرقم"
      footer={
        <button form="offer-form" className="btn btn-primary btn-lg w-full" disabled={saving}>
          {saving ? "جارٍ الإرسال…" : "إرسال العرض"}
        </button>
      }
    >
      <form id="offer-form" onSubmit={submit} className="space-y-4 p-5 sm:p-6">
        {properties.length > 1 && (
          <Field label="المكان">
            <select className="field" value={pid} onChange={(e) => setPid(e.target.value)}>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="هاتف الضيف">
          <input className="field num text-left" dir="ltr" inputMode="tel" placeholder="07XX XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus />
        </Field>
        <Field label="المبلغ (د.ع)">
          <input className="field num" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="من" hint={start ? longDate(dayOf(start)) : undefined}>
            <input type="date" className="field num" value={start} min={dateKey(today())} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="إلى (شامل)" hint={end ? longDate(dayOf(end)) : undefined}>
            <input type="date" className="field num" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <Field label="رسالة (اختياري)">
          <textarea className="field" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="مثال: سعر خاص للعائلة يشمل الشواء" />
        </Field>
        {error && <p className="rounded-xl bg-danger-pale px-3 py-2 text-sm font-bold text-danger">{error}</p>}
      </form>
    </Sheet>
  );
}
