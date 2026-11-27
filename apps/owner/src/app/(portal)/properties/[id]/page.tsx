"use client";

import Link from "next/link";
import { Suspense, use, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, CalendarOff, ExternalLink, ImageIcon, LockOpen, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import {
  PROPERTY_STATUS,
  SHIFT_SHORT,
  TYPE_LABEL,
  WEEKDAYS,
  WEEKDAYS_SHORT,
  addDays,
  dateKey,
  dayOf,
  longDate,
  money,
  moneyShort,
  num,
  parseAmount,
  shortDate,
  today,
} from "@/lib/format";
import { mediaUrl, publicSite } from "@/lib/config";
import { invalidate, useApi } from "@/lib/use-api";
import type { PreviewDay, PriceRule, Property, Slot } from "@/lib/types";
import { useConfirm, useToast } from "@/components/providers";
import { Sheet } from "@/components/sheet";
import { EmptyState, ErrorState, Field, Money, PageHeader, Pill, Segmented, Skeleton } from "@/components/ui";

type Tab = "pricing" | "closed" | "media";

export default function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <PropertyHub id={id} />
    </Suspense>
  );
}

function PropertyHub({ id }: { id: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const tab = (sp.get("tab") as Tab) || "pricing";
  const owned = useApi<Property[]>("/api/provider/properties");
  const p = owned.data?.find((x) => x.id === id);

  if (owned.error && !owned.data) return <ErrorState error={owned.error} onRetry={owned.reload} />;
  if (!owned.data) return <Skeleton className="h-96 w-full" />;
  if (!p) {
    return (
      <div>
        <PageHeader title="المكان غير موجود" back="/properties" />
      </div>
    );
  }
  const st = PROPERTY_STATUS[p.status] ?? { label: "مسودة", tone: "danger" as const };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={p.name}
        back="/properties"
        kicker={`${TYPE_LABEL[p.type] ?? ""}${p.city?.nameAr ? ` · ${p.city.nameAr}` : ""}`}
        actions={
          <>
            <Pill tone={st.tone} dot>
              {st.label}
            </Pill>
            <Link href={`/calendar?property=${p.id}`} className="btn btn-ghost btn-sm">
              <CalendarDays className="h-4 w-4" />
              التقويم
            </Link>
            <a href={`${publicSite()}/go/${p.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              <ExternalLink className="h-4 w-4" />
              معاينة
            </a>
          </>
        }
      />
      <Segmented
        className="mb-5"
        value={tab}
        onChange={(v) => router.replace(`/properties/${id}?tab=${v}`, { scroll: false })}
        options={[
          { value: "pricing", label: "الأسعار" },
          { value: "closed", label: "الأيام المغلقة" },
          { value: "media", label: "الصور" },
        ]}
      />
      {tab === "pricing" && <Pricing p={p} />}
      {tab === "closed" && <Closed p={p} />}
      {tab === "media" && <Media id={p.id} />}
    </div>
  );
}

// ═══ الأسعار ═══
function Pricing({ p }: { p: Property }) {
  const confirm = useConfirm();
  const toast = useToast();
  const rules = useApi<PriceRule[]>(`/api/provider/properties/${p.id}/pricing-rules`);
  const from = today();
  const preview = useApi<{ days: PreviewDay[] }>(`/api/provider/properties/${p.id}/pricing-preview?from=${dateKey(from)}&to=${dateKey(addDays(from, 20))}`);
  const [editing, setEditing] = useState<PriceRule | "new" | null>(null);
  const shifts = p.bookingMode !== "FULL_DAY";

  function refresh() {
    invalidate(`/api/provider/properties/${p.id}/pricing`);
  }

  async function remove(r: PriceRule) {
    const ok = await confirm({ title: "حذف القاعدة؟", message: `«${r.name || "قاعدة أسعار"}» — تعود الأيام المطابقة للسعر الأساسي.`, confirmLabel: "حذف", destructive: true });
    if (!ok) return;
    try {
      await api(`/api/provider/properties/${p.id}/pricing-rules/${r.id}`, { method: "DELETE" });
      toast("تم حذف القاعدة");
      refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر الحذف", "error");
    }
  }

  async function toggle(r: PriceRule) {
    try {
      await api(`/api/provider/properties/${p.id}/pricing-rules/${r.id}`, { method: "PATCH", body: { isActive: !r.isActive } });
      toast(r.isActive ? "أُوقفت القاعدة" : "فُعّلت القاعدة");
      refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر التحديث", "error");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-5">
        <section className="card p-5">
          <p className="text-sm font-bold text-ink-2">السعر الأساسي</p>
          <div className="mt-2 flex flex-wrap gap-6">
            <PriceStat label="يوم كامل" value={p.pricePerDay} />
            {shifts && <PriceStat label="الشفت الصباحي" value={p.priceMorningShift} />}
            {shifts && <PriceStat label="الشفت المسائي" value={p.priceEveningShift} />}
          </div>
          <p className="mt-3 text-xs text-ink-3">لتغيير السعر الأساسي راسل الدعم. لأسعار الأيام الخاصة والمواسم استخدم القواعد أدناه.</p>
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-black">قواعد الأسعار</h2>
              <p className="text-xs text-ink-3">تُطبَّق تلقائياً على الأيام المطابقة (الفترات تتفوق على الأسبوعية)</p>
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" />
              قاعدة جديدة
            </button>
          </div>
          {!rules.data ? (
            <Skeleton className="h-24 w-full" />
          ) : rules.data.length === 0 ? (
            <EmptyState compact icon={Tags} title="لا قواعد بعد" subtitle="مثال: سعر أعلى للخميس والجمعة، أو سعر خاص للعيد والعطل." />
          ) : (
            <ul className="space-y-2">
              {rules.data.map((r) => (
                <li key={r.id} className={`flex items-center gap-3 rounded-2xl border border-line p-3 ${r.isActive ? "" : "opacity-55"}`}>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${r.ruleType === "WEEKDAY" ? "bg-info-pale text-info" : "bg-violet-pale text-violet"}`}>
                    {r.ruleType === "WEEKDAY" ? <CalendarDays className="h-5 w-5" /> : <Tags className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-black">{r.name || "قاعدة أسعار"}</p>
                    <p className="truncate text-xs text-ink-2">
                      {r.ruleType === "WEEKDAY"
                        ? (r.daysOfWeek ?? []).map((d) => WEEKDAYS[d]).join("، ")
                        : r.startDate && r.endDate
                          ? `${shortDate(dayOf(r.startDate))} ← ${shortDate(dayOf(r.endDate))}`
                          : "فترة"}
                      {" · "}
                      {r.fullDayPrice != null ? `${money(r.fullDayPrice)} د.ع` : "أسعار شفتات مخصّصة"}
                    </p>
                  </div>
                  <button role="switch" aria-checked={r.isActive} className="toggle" onClick={() => toggle(r)} aria-label="تفعيل القاعدة" />
                  <button className="icon-btn" onClick={() => setEditing(r)} aria-label="تعديل">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button className="icon-btn hover:!text-danger" onClick={() => remove(r)} aria-label="حذف القاعدة">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card p-5">
        <h2 className="font-black">معاينة 21 يوماً</h2>
        <p className="text-xs text-ink-3">كما يراها الضيف في التطبيق</p>
        {!preview.data ? (
          <Skeleton className="mt-4 h-80 w-full" />
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {preview.data.days.map((d) => {
              const date = dayOf(d.date);
              const blocked = d.blockedShifts?.length > 0;
              const booked = d.bookedShifts?.length > 0;
              return (
                <li key={d.date} className="flex items-center gap-3 py-2.5">
                  <span className="w-28 shrink-0 text-sm font-bold">
                    {WEEKDAYS_SHORT[date.getDay()]} <span className="num">{`${date.getDate()}/${date.getMonth() + 1}`}</span>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-wrap gap-1">
                    {d.ruleName && <span className="pill border border-brass/50 bg-brass-pale text-accent">{d.ruleName}</span>}
                    {booked && <span className="pill bg-info-pale text-info">محجوز: {d.bookedShifts.map((s) => SHIFT_SHORT[s]).join("، ")}</span>}
                    {blocked && <span className="pill bg-surface-2 text-ink-3">مغلق</span>}
                  </span>
                  <span className="text-left">
                    <Money value={moneyShort(d.prices.full)} className={`text-sm font-extrabold ${d.ruleId ? "text-accent" : ""}`} />
                    {shifts && d.prices.morning != null && (
                      <span className="num block text-[10px] text-ink-3">
                        {moneyShort(d.prices.morning)} / {moneyShort(d.prices.evening)}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <RuleEditor
        open={!!editing}
        rule={editing === "new" ? null : editing}
        propertyId={p.id}
        shifts={shifts}
        onClose={() => setEditing(null)}
        onSaved={refresh}
      />
    </div>
  );
}

function PriceStat({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <p className="text-xs font-bold text-ink-3">{label}</p>
      <p className="text-xl font-extrabold">{num(value) > 0 ? <Money value={money(value)} /> : <span className="text-ink-3">—</span>}</p>
    </div>
  );
}

function RuleEditor({
  open,
  rule,
  propertyId,
  shifts,
  onClose,
  onSaved,
}: {
  open: boolean;
  rule: PriceRule | null;
  propertyId: string;
  shifts: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [type, setType] = useState<"WEEKDAY" | "DATE_RANGE">("WEEKDAY");
  const [name, setName] = useState("");
  const [days, setDays] = useState<number[]>([]);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [full, setFull] = useState("");
  const [morning, setMorning] = useState("");
  const [evening, setEvening] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(rule?.ruleType ?? "WEEKDAY");
    setName(rule?.name ?? "");
    setDays(rule?.daysOfWeek ?? [4, 5]);
    setStart(rule?.startDate?.slice(0, 10) ?? dateKey(today()));
    setEnd(rule?.endDate?.slice(0, 10) ?? dateKey(addDays(today(), 3)));
    setFull(rule?.fullDayPrice != null ? String(num(rule.fullDayPrice)) : "");
    setMorning(rule?.morningPrice != null ? String(num(rule.morningPrice)) : "");
    setEvening(rule?.eveningPrice != null ? String(num(rule.eveningPrice)) : "");
    setError(null);
  }, [open, rule]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const f = full.trim() ? parseAmount(full) : null;
    const m = morning.trim() ? parseAmount(morning) : null;
    const ev = evening.trim() ? parseAmount(evening) : null;
    if ([full, morning, evening].some((v, i) => v.trim() && [f, m, ev][i] === null)) return setError("أحد الأسعار غير صالح");
    if (f === null && m === null && ev === null) return setError("أدخل سعراً واحداً على الأقل");
    if (type === "WEEKDAY" && !days.length) return setError("اختر يوم أسبوع واحداً على الأقل");
    if (type === "DATE_RANGE") {
      if (!start || !end) return setError("حدد تاريخ البداية والنهاية");
      if (end < start) return setError("تاريخ النهاية قبل البداية");
    }
    setSaving(true);
    setError(null);
    const body = {
      name: name.trim(),
      ruleType: type,
      ...(type === "WEEKDAY" ? { daysOfWeek: [...days].sort() } : { startDate: start, endDate: end }),
      fullDayPrice: f,
      morningPrice: m,
      eveningPrice: ev,
      isActive: rule?.isActive ?? true,
    };
    try {
      if (rule) await api(`/api/provider/properties/${propertyId}/pricing-rules/${rule.id}`, { method: "PATCH", body });
      else await api(`/api/provider/properties/${propertyId}/pricing-rules`, { method: "POST", body });
      toast(rule ? "حُفظت القاعدة" : "تمت إضافة القاعدة");
      onSaved();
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
      title={rule ? "تعديل القاعدة" : "قاعدة أسعار جديدة"}
      subtitle="تحدد سعر أيام معينة بدل السعر الأساسي"
      footer={
        <button form="rule-form" className="btn btn-primary btn-lg w-full" disabled={saving}>
          {saving ? "جارٍ الحفظ…" : rule ? "حفظ التعديل" : "إضافة القاعدة"}
        </button>
      }
    >
      <form id="rule-form" onSubmit={save} className="space-y-4 p-5 sm:p-6">
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: "WEEKDAY", label: "أيام الأسبوع" },
            { value: "DATE_RANGE", label: "فترة / موسم" },
          ]}
        />
        <Field label="اسم القاعدة (اختياري)">
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder={type === "WEEKDAY" ? "نهاية الأسبوع" : "عيد الأضحى"} />
        </Field>
        {type === "WEEKDAY" ? (
          <div>
            <span className="label">الأيام</span>
            <div className="grid grid-cols-7 gap-1.5">
              {[6, 0, 1, 2, 3, 4, 5].map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    type="button"
                    key={d}
                    onClick={() => setDays((cur) => (on ? cur.filter((x) => x !== d) : [...cur, d]))}
                    className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${on ? "border-midnight bg-midnight text-white dark:border-brass dark:bg-brass dark:text-midnight" : "border-line bg-surface text-ink-2"}`}
                  >
                    {WEEKDAYS_SHORT[d]}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label="من" hint={start ? longDate(dayOf(start)) : undefined}>
              <input type="date" className="field num" value={start} onChange={(e) => setStart(e.target.value)} />
            </Field>
            <Field label="إلى (شامل)" hint={end ? longDate(dayOf(end)) : undefined}>
              <input type="date" className="field num" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
            </Field>
          </div>
        )}
        <div className={`grid gap-3 ${shifts ? "sm:grid-cols-3" : ""}`}>
          <Field label="سعر اليوم الكامل">
            <input className="field num" inputMode="numeric" value={full} onChange={(e) => setFull(e.target.value)} placeholder="د.ع" />
          </Field>
          {shifts && (
            <>
              <Field label="الشفت الصباحي">
                <input className="field num" inputMode="numeric" value={morning} onChange={(e) => setMorning(e.target.value)} placeholder="د.ع" />
              </Field>
              <Field label="الشفت المسائي">
                <input className="field num" inputMode="numeric" value={evening} onChange={(e) => setEvening(e.target.value)} placeholder="د.ع" />
              </Field>
            </>
          )}
        </div>
        {error && <p className="rounded-xl bg-danger-pale px-3 py-2 text-sm font-bold text-danger">{error}</p>}
      </form>
    </Sheet>
  );
}

// ═══ الأيام المغلقة ═══
function Closed({ p }: { p: Property }) {
  const toast = useToast();
  const month = dateKey(today()).slice(0, 7);
  const now = useApi<Slot[]>(`/api/provider/properties/${p.id}/availability?month=${month}`);
  const nextKey = (() => {
    const d = today();
    return dateKey(new Date(d.getFullYear(), d.getMonth() + 2, 1)).slice(0, 7);
  })();
  const later = useApi<Slot[]>(`/api/provider/properties/${p.id}/availability?month=${nextKey}`);
  const t = dateKey(today());
  const seen = new Set<string>();
  const slots = [...(now.data ?? []), ...(later.data ?? [])].filter((s) => {
    const k = `${s.date.slice(0, 10)}-${s.shift}`;
    if (s.isAvailable || s.date.slice(0, 10) < t || seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  async function reopen(s: Slot) {
    try {
      await api(`/api/provider/properties/${p.id}/availability/clear`, { method: "POST", body: { dates: [s.date.slice(0, 10)], shifts: [s.shift] } });
      toast("أُعيد اليوم للتوفر");
      invalidate(`/api/provider/properties/${p.id}`, "/api/provider/overview");
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر الفتح", "error");
    }
  }

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-black">الأيام والشفتات المغلقة</h2>
          <p className="text-xs text-ink-3">الأشهر الأربعة القادمة — افتح يوماً ليعود متاحاً، أو أغلق أياماً جديدة من التقويم</p>
        </div>
        <Link href={`/calendar?property=${p.id}`} className="btn btn-ghost btn-sm">
          <CalendarDays className="h-4 w-4" />
          فتح التقويم
        </Link>
      </div>
      {!now.data ? (
        <Skeleton className="h-24 w-full" />
      ) : slots.length === 0 ? (
        <EmptyState compact icon={CalendarOff} title="كل الأيام مفتوحة" subtitle="لا توجد أيام مغلقة حالياً." />
      ) : (
        <ul className="divide-y divide-line">
          {slots.map((s) => (
            <li key={`${s.date}-${s.shift}`} className="flex items-center gap-3 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{longDate(dayOf(s.date), true)}</span>
                <span className="text-xs text-ink-3">{SHIFT_SHORT[s.shift]}</span>
              </span>
              <button className="btn btn-ghost btn-sm" onClick={() => reopen(s)}>
                <LockOpen className="h-4 w-4" />
                فتح
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ═══ الصور ═══
function Media({ id }: { id: string }) {
  const res = useApi<{ media?: Array<{ id: string; url: string; posterUrl?: string | null; type?: string }> }>(`/api/properties/${id}`);
  const media = res.data?.media ?? [];
  return (
    <section className="card p-5">
      <h2 className="font-black">صور المكان</h2>
      <p className="text-xs text-ink-3">فريق VIBES يصوّر المزرعة أو القاعة بعد الموافقة — لطلب تحديث الصور راسل الدعم.</p>
      {!res.data ? (
        <Skeleton className="mt-4 h-48 w-full" />
      ) : media.length === 0 ? (
        <EmptyState compact icon={ImageIcon} title="لا صور بعد" subtitle="يلتقط فريق VIBES الصور بعد الموافقة على المكان." />
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((m) => {
            const src = mediaUrl(m.posterUrl ?? m.url);
            return (
              <a key={m.id} href={mediaUrl(m.url) ?? "#"} target="_blank" rel="noreferrer" className="relative block aspect-square overflow-hidden rounded-2xl bg-surface-2">
                {src && <img src={src} alt="" loading="lazy" className="h-full w-full object-cover transition hover:scale-105" />}
                {m.type === "VIDEO" && <span className="pill absolute bottom-2 right-2 bg-midnight/80 text-white">فيديو</span>}
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
