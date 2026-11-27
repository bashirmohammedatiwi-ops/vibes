"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, ChevronLeft, MessageCircle, Phone, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import {
  EXTERNAL_COLOR,
  SHIFT_COLOR,
  SHIFT_SHORT,
  dateKey,
  dayOf,
  guestName,
  guestPhone,
  isExternal,
  longDate,
  moneyShort,
  ownerAmount,
  parseAmount,
  relativeDay,
  shiftOf,
  shortDate,
  waLink,
} from "@/lib/format";
import { invalidate, useAction } from "@/lib/use-api";
import type { Booking, Property, Shift } from "@/lib/types";
import { useConfirm, useToast } from "./providers";
import { Sheet } from "./sheet";
import { DateBlock, Field, Money, ShiftBadge, StatusPill } from "./ui";

export function refreshBookings() {
  invalidate("/api/provider/bookings", "/api/provider/overview", "/api/provider/properties/");
}

/** تأكيد / رفض حجز التطبيق، وإلغاء الحجز الخارجي. */
export function useBookingActions() {
  const confirm = useConfirm();
  const toast = useToast();
  const { busy, run } = useAction();

  async function accept(b: Booking) {
    await run(`ok-${b.id}`, async () => {
      try {
        await api(`/api/bookings/${b.id}/status`, { method: "PATCH", body: { status: "CONFIRMED" } });
        toast("تم تأكيد الحجز");
        refreshBookings();
      } catch (e) {
        toast(e instanceof Error ? e.message : "تعذر التأكيد", "error");
      }
    });
  }

  async function cancel(b: Booking) {
    const external = isExternal(b);
    const pending = b.status === "PENDING" && !external;
    const ok = await confirm({
      title: pending ? "رفض هذا الحجز؟" : external ? "إلغاء الحجز الخارجي؟" : "إلغاء هذا الحجز؟",
      message: `${guestName(b)} · ${b.property?.name ?? ""} · ${longDate(dayOf(b.startDate))}. ${
        external ? "يعود اليوم متاحاً للضيوف في التقويم." : "سيُبلَّغ الضيف ويعود اليوم متاحاً في التقويم."
      }`,
      confirmLabel: pending ? "نعم، ارفض" : "نعم، ألغِ",
      destructive: true,
    });
    if (!ok) return;
    await run(`no-${b.id}`, async () => {
      try {
        if (external) await api(`/api/provider/bookings/${b.id}/cancel`, { method: "PATCH" });
        else await api(`/api/bookings/${b.id}/status`, { method: "PATCH", body: { status: "CANCELLED" } });
        toast(pending ? "تم رفض الحجز" : "تم إلغاء الحجز");
        refreshBookings();
      } catch (e) {
        toast(e instanceof Error ? e.message : "تعذر الإلغاء", "error");
      }
    });
  }

  return { accept, cancel, busy };
}

export function canDecide(b: Booking) {
  return b.status === "PENDING" && !isExternal(b);
}
export function canCancelExternal(b: Booking) {
  return isExternal(b) && b.status !== "CANCELLED" && b.status !== "COMPLETED";
}

export function BookingRow({ b, actions }: { b: Booking; actions: ReturnType<typeof useBookingActions> }) {
  const start = dayOf(b.startDate);
  const shift = shiftOf(b);
  const external = isExternal(b);
  const pending = canDecide(b);
  const amount = ownerAmount(b);
  const cancelled = b.status === "CANCELLED";
  return (
    <div
      className={`card tap relative flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 sm:p-4 ${pending ? "border-brass/70 ring-1 ring-brass/40" : ""} ${
        cancelled ? "opacity-60" : ""
      }`}
    >
      <Link href={`/bookings/${b.id}`} className="absolute inset-0 rounded-[inherit]" aria-label={`تفاصيل حجز ${guestName(b)}`} />
      <DateBlock date={start} accent={external ? EXTERNAL_COLOR : SHIFT_COLOR[shift]} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-black">{guestName(b)}</p>
          {external && <span className="pill bg-brass-pale text-accent">خارجي</span>}
        </div>
        <p className="mt-0.5 truncate text-xs text-ink-2 sm:text-sm">
          {b.property?.name} · {relativeDay(start)}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <ShiftBadge shift={shift} />
          {!!b.guests && (
            <span className="pill bg-surface-2 text-ink-2">
              <Users className="h-3 w-3" />
              <span className="num">{b.guests}</span>
            </span>
          )}
          <span className="sm:hidden">
            <StatusPill status={b.status} />
          </span>
        </div>
      </div>
      <div className="hidden flex-col items-end gap-1.5 sm:flex">
        <StatusPill status={b.status} />
        {amount > 0 && <Money value={moneyShort(amount)} className="text-sm font-extrabold" />}
      </div>
      <div className="relative z-10 flex w-full items-center gap-2 sm:w-auto">
        {amount > 0 && <Money value={moneyShort(amount)} className="flex-1 text-sm font-extrabold sm:hidden" />}
        {pending ? (
          <>
            <button className="btn btn-ghost btn-sm" disabled={!!actions.busy} onClick={() => actions.cancel(b)}>
              <X className="h-4 w-4" />
              رفض
            </button>
            <button className="btn btn-success btn-sm" disabled={!!actions.busy} onClick={() => actions.accept(b)}>
              <Check className="h-4 w-4" />
              {actions.busy === `ok-${b.id}` ? "…" : "تأكيد"}
            </button>
          </>
        ) : canCancelExternal(b) ? (
          <button className="btn btn-ghost btn-sm" disabled={!!actions.busy} onClick={() => actions.cancel(b)}>
            إلغاء
          </button>
        ) : (
          <ChevronLeft className="hidden h-5 w-5 text-ink-3 sm:block" />
        )}
      </div>
    </div>
  );
}

/** أزرار التواصل مع الضيف. */
export function ContactButtons({ b, size = "sm" }: { b: Booking; size?: "sm" | "md" }) {
  const phone = guestPhone(b);
  const toast = useToast();
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const cls = size === "sm" ? "btn btn-ghost btn-sm" : "btn btn-ghost";
  async function openChat() {
    setOpening(true);
    try {
      const res = await api<{ id: string }>("/api/conversations/booking", { method: "POST", body: { bookingId: b.id } });
      router.push(`/messages/${res.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر فتح المحادثة", "error");
      setOpening(false);
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      {phone && (
        <>
          <a className={cls} href={`tel:+${phone.replace(/\D/g, "").replace(/^0/, "964")}`}>
            <Phone className="h-4 w-4" />
            اتصال
          </a>
          <a className={cls} href={waLink(phone)} target="_blank" rel="noreferrer">
            <WhatsappIcon />
            واتساب
          </a>
        </>
      )}
      {!isExternal(b) && (
        <button className={cls} onClick={openChat} disabled={opening}>
          <MessageCircle className="h-4 w-4" />
          {opening ? "لحظة…" : "رسالة"}
        </button>
      )}
    </div>
  );
}

export function WhatsappIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.4A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3a8.2 8.2 0 1 1 7 3.9Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.7 11.7 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.5-.3Z" />
    </svg>
  );
}

/** نموذج الحجز الخارجي — يُقفل اليوم عن ضيوف التطبيق فور الحفظ. */
export function ExternalBookingSheet({
  open,
  onClose,
  properties,
  propertyId,
  date,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  properties: Property[];
  propertyId?: string | null;
  date?: Date | null;
  onSaved?: () => void;
}) {
  const toast = useToast();
  const [pid, setPid] = useState(propertyId ?? properties[0]?.id ?? "");
  const [start, setStart] = useState(dateKey(date ?? new Date()));
  const [nights, setNights] = useState("1");
  const [shift, setShift] = useState<Shift>("FULL");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guests, setGuests] = useState("");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPid(propertyId ?? properties[0]?.id ?? "");
    setStart(dateKey(date ?? new Date()));
    setNights("1");
    setShift("FULL");
    setName("");
    setPhone("");
    setGuests("");
    setAmount("");
    setNotes("");
    setError(null);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const property = properties.find((p) => p.id === pid);
  const shiftsAllowed: Shift[] = property?.bookingMode === "FULL_DAY" ? ["FULL"] : property?.bookingMode === "SHIFTS" ? ["MORNING", "EVENING"] : ["FULL", "MORNING", "EVENING"];
  useEffect(() => {
    if (!shiftsAllowed.includes(shift)) setShift(shiftsAllowed[0]);
  }, [pid]); // eslint-disable-line react-hooks/exhaustive-deps

  const dayCount = Math.max(1, Math.min(30, Number(nights) || 1));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!pid) return setError("اختر المكان");
    if (!start) return setError("اختر التاريخ");
    const price = amount.trim() ? parseAmount(amount) : null;
    if (amount.trim() && price === null) return setError("المبلغ غير صالح");
    const g = guests.trim() ? Number(guests) : null;
    if (g !== null && (!Number.isInteger(g) || g < 1)) return setError("عدد الضيوف غير صالح");
    setSaving(true);
    setError(null);
    try {
      const startDate = new Date(`${start}T00:00:00`);
      const end = new Date(startDate);
      end.setDate(end.getDate() + (shift === "FULL" ? dayCount : 1));
      await api("/api/provider/external-bookings", {
        method: "POST",
        body: {
          propertyId: pid,
          startDate: start,
          ...(shift === "FULL" && dayCount > 1 ? { endDate: dateKey(end) } : {}),
          shift,
          ...(name.trim() ? { guestName: name.trim() } : {}),
          ...(phone.trim() ? { guestPhone: phone.trim() } : {}),
          ...(g ? { guests: g } : {}),
          ...(price !== null ? { totalPrice: price } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      });
      toast("سُجّل الحجز الخارجي وأُغلق اليوم عن الضيوف");
      refreshBookings();
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="تسجيل حجز خارجي"
      subtitle="لضيف جاءك من واتساب أو مباشرة — يُقفل الموعد عن ضيوف التطبيق فور الحفظ"
      footer={
        <button form="ext-form" className="btn btn-gold btn-lg w-full" disabled={saving}>
          {saving ? "جارٍ الحفظ…" : "حفظ وإغلاق الموعد"}
        </button>
      }
    >
      <form id="ext-form" onSubmit={save} className="space-y-4 p-5 sm:p-6">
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
        <div className="grid grid-cols-2 gap-3">
          <Field label="التاريخ" hint={start ? longDate(new Date(`${start}T00:00:00`)) : undefined}>
            <input type="date" className="field num" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="عدد الأيام" hint={shift !== "FULL" ? "الشفت ليوم واحد" : dayCount > 1 ? `حتى ${shortDate(new Date(new Date(`${start}T00:00:00`).getTime() + (dayCount - 1) * 86400000))}` : undefined}>
            <input
              type="number"
              min={1}
              max={30}
              className="field num"
              value={shift === "FULL" ? nights : "1"}
              disabled={shift !== "FULL"}
              onChange={(e) => setNights(e.target.value)}
            />
          </Field>
        </div>
        <div>
          <span className="label">الفترة</span>
          <div className="flex flex-wrap gap-2">
            {shiftsAllowed.map((s) => (
              <button type="button" key={s} onClick={() => setShift(s)} className={`chip ${shift === s ? "chip-on" : ""}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: SHIFT_COLOR[s] }} />
                {SHIFT_SHORT[s]}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="اسم الضيف">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="ضيف خارجي" />
          </Field>
          <Field label="هاتف الضيف">
            <input className="field num text-left" dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07XX XXX XXXX" />
          </Field>
          <Field label="المبلغ (اختياري)">
            <input className="field num" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="د.ع" />
          </Field>
          <Field label="عدد الضيوف">
            <input className="field num" inputMode="numeric" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="1" />
          </Field>
        </div>
        <Field label="ملاحظة (اختياري)">
          <textarea className="field" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={400} />
        </Field>
        {error && <p className="rounded-xl bg-danger-pale px-3 py-2 text-sm font-bold text-danger">{error}</p>}
      </form>
    </Sheet>
  );
}
