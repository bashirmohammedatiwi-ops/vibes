"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, LogOut, MessageCircle, ShieldCheck, Sparkles, Warehouse } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Brand, Splash } from "@/components/shell";
import { Sheet } from "@/components/sheet";
import { Field } from "@/components/ui";
import { useToast } from "@/components/providers";
import { displayPhone } from "@/lib/format";

type Claim = { id: string; status: string; property?: { name: string } | null };

/** حساب غير مالك — شرح ربط المكان عبر الدعم (نفس سياسة التطبيق). */
export default function JoinPage() {
  const { user, ready, logout, refreshUser } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [place, setPlace] = useState("");
  const [city, setCity] = useState("");
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace("/login");
    else if (user.role === "PROVIDER") router.replace("/");
    else api<Claim[]>("/api/providers/claims/mine").then(setClaims).catch(() => undefined);
  }, [ready, user, router]);

  if (!ready || !user || user.role === "PROVIDER") return <Splash />;

  async function contactSupport(e: React.FormEvent) {
    e.preventDefault();
    if (!place.trim()) {
      setFormError("اكتب اسم المكان");
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ id: string }>("/api/conversations/support", { method: "POST" });
      const lines = [
        "مرحباً، أنا مالك مكان وأرغب بربطه بحسابي في بوابة الملّاك.",
        `اسم المكان: ${place.trim()}`,
        city.trim() ? `المدينة: ${city.trim()}` : "",
        note.trim() ? `ملاحظة: ${note.trim()}` : "",
        `رقم الحساب: ${displayPhone(user!.phone)}`,
      ].filter(Boolean);
      await api(`/api/conversations/${res.id}/messages`, { method: "POST", body: { body: lines.join("\n") } });
      setSent(true);
      setOpen(false);
      toast("وصل طلبك للدعم — سيتواصل معك الفريق قريباً");
    } catch (err) {
      toast(err instanceof Error ? err.message : "تعذر إرسال الطلب", "error");
    } finally {
      setBusy(false);
    }
  }

  const approved = claims.filter((c) => c.status === "APPROVED");

  return (
    <div className="min-h-dvh px-4 py-6 safe-top sm:py-10">
      <div className="mx-auto flex max-w-2xl items-center justify-between">
        <Brand />
        <button
          className="btn btn-ghost btn-sm"
          onClick={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          <LogOut className="h-4 w-4" />
          خروج
        </button>
      </div>

      <div className="mx-auto mt-8 max-w-2xl animate-fade-up">
        <section className="hero-glow overflow-hidden rounded-[1.75rem] p-7 text-white sm:p-10">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-brass-light">
            <Warehouse className="h-7 w-7" />
          </span>
          <h1 className="mt-5 text-2xl font-black leading-snug sm:text-3xl">إذا كنت مالك مزرعة أو قاعة</h1>
          <p className="mt-3 leading-relaxed text-white/75">
            راسل الدعم باسم المكان ورقم هاتفك. فريق VIBES يتحقق من الملكية ثم يربط المكان بحسابك — لا حاجة لإضافة المكان بنفسك. بعد
            الربط تفتح هذه البوابة تلقائياً.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="btn btn-gold" onClick={() => setOpen(true)}>
              <MessageCircle className="h-4 w-4" />
              راسل الدعم
            </button>
            <button
              className="btn border border-white/20 bg-white/5 text-white hover:bg-white/10"
              onClick={async () => {
                await refreshUser();
                toast("تم تحديث حالة الحساب", "info");
              }}
            >
              تحقّق من الربط
            </button>
          </div>
          {sent && <p className="mt-4 text-sm font-bold text-brass-light">وصل طلبك. تابع رد الدعم من تطبيق VIBES ← الرسائل.</p>}
        </section>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { icon: MessageCircle, t: "راسل الدعم", d: "اسم المكان والمدينة ورقمك" },
            { icon: ShieldCheck, t: "التحقق من الملكية", d: "يتواصل معك فريق VIBES" },
            { icon: Sparkles, t: "تفعيل البوابة", d: "الحجوزات والتقويم والأسعار" },
          ].map(({ icon: I, t, d }, i) => (
            <div key={t} className="card p-4">
              <div className="flex items-center gap-2">
                <span className="num flex h-7 w-7 items-center justify-center rounded-full bg-brass-pale text-xs font-extrabold text-accent">{i + 1}</span>
                <I className="h-4 w-4 text-ink-3" />
              </div>
              <p className="mt-3 font-black">{t}</p>
              <p className="mt-0.5 text-xs text-ink-2">{d}</p>
            </div>
          ))}
        </div>

        {approved.length > 0 && (
          <div className="card mt-5 p-5">
            <p className="font-black">أماكن رُبطت بحسابك</p>
            <ul className="mt-3 space-y-2">
              {approved.map((c) => (
                <li key={c.id} className="flex items-center gap-2 text-sm font-bold">
                  <BadgeCheck className="h-4 w-4 text-success" />
                  {c.property?.name}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink-3">إن لم تظهر البوابة بعد، اضغط «تحقّق من الربط».</p>
          </div>
        )}

        <Sheet open={open} onClose={() => setOpen(false)} title="طلب ربط مكان" subtitle="يصل طلبك لفريق الدعم مع رقم حسابك" size="sm">
          <form onSubmit={contactSupport} className="space-y-4 p-5">
            <Field label="اسم المكان">
              <input
                className="field"
                autoFocus
                value={place}
                onChange={(e) => {
                  setPlace(e.target.value);
                  setFormError(null);
                }}
                placeholder="مثال: مزرعة النخيل"
              />
            </Field>
            <Field label="المدينة (اختياري)">
              <input className="field" value={city} onChange={(e) => setCity(e.target.value)} placeholder="بغداد" />
            </Field>
            <Field label="ملاحظة (اختياري)">
              <textarea className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="العنوان، رابط الموقع، أو أي تفاصيل تساعد على التحقق" />
            </Field>
            {formError && <p className="text-sm font-bold text-danger">{formError}</p>}
            <button className="btn btn-primary btn-lg w-full" disabled={busy}>
              {busy ? "جارٍ الإرسال…" : "إرسال الطلب"}
            </button>
          </form>
        </Sheet>

        <p className="mt-6 text-center text-xs text-ink-3">
          مسجّل الدخول بالرقم <span className="num" dir="ltr">{displayPhone(user.phone)}</span>
        </p>
      </div>
    </div>
  );
}
