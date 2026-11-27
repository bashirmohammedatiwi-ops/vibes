"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CalendarCheck2, ChartNoAxesCombined, Lock, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { asset } from "@/lib/config";
import { normalizePhone } from "@/lib/format";

type Phase = "phone" | "unlock" | "create" | "confirm";

export default function LoginPage() {
  return (
    <Suspense>
      <Login />
    </Suspense>
  );
}

function safeNext(raw: string | null) {
  return raw && raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/login") ? raw : "/";
}

function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const { login, user, ready } = useAuth();
  const [phase, setPhase] = useState<Phase>("phone");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const pinRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ready && user && phase === "phone") router.replace(user.role === "PROVIDER" ? next : "/join");
  }, [ready, user]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== "phone") window.setTimeout(() => pinRef.current?.focus(), 50);
  }, [phase]);

  async function continuePhone(e: React.FormEvent) {
    e.preventDefault();
    const p = normalizePhone(phone);
    if (!/^964\d{10}$/.test(p)) {
      setError("أدخل رقم هاتف عراقي صحيح، مثل 07XXXXXXXXX");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ hasPin: boolean }>("/api/auth/pin/lookup", { method: "POST", body: { phone: p }, auth: false });
      setPhase(res.hasPin ? "unlock" : "create");
      setPin("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر المتابعة");
    } finally {
      setLoading(false);
    }
  }

  async function submitPin(value: string) {
    if (value.length !== 6 || loading) return;
    if (phase === "create") {
      setDraft(value);
      setPin("");
      setPhase("confirm");
      setError(null);
      return;
    }
    if (phase === "confirm" && value !== draft) {
      setError("الرمزان غير متطابقين — أعد الاختيار");
      setPhase("create");
      setDraft("");
      setPin("");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const me = await login(normalizePhone(phone), value);
      router.replace(me.role === "PROVIDER" ? next : "/join");
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر الدخول");
      setPin("");
      setLoading(false);
      pinRef.current?.focus();
    }
  }

  const title = { phone: "دخول الملّاك", unlock: "أدخل رمزك السري", create: "اختر رمزاً سرياً", confirm: "أكّد الرمز السري" }[phase];
  const sub = {
    phone: "سجّل دخولك برقم الهاتف المربوط بمكانك",
    unlock: "الرمز المكوّن من 6 أرقام الذي تستخدمه في تطبيق VIBES",
    create: "6 أرقام تستخدمها للدخول من التطبيق والموقع",
    confirm: "أعد كتابة الرمز نفسه للتأكيد",
  }[phase];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* لوحة تعريفية */}
      <section className="hero-glow relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col">
        <div className="flex items-center gap-3">
          <img src={asset("/logo-mark-white.png")} alt="" className="h-11 w-11 object-contain" />
          <div>
            <p className="text-2xl font-black tracking-[0.22em]" style={{ fontFamily: "var(--font-num)" }}>
              VIBES
            </p>
            <p className="text-xs font-extrabold text-brass-light">بوابة الملّاك</p>
          </div>
        </div>
        <div className="mt-auto max-w-lg">
          <h2 className="text-4xl font-black leading-[1.35]">مزرعتك وقاعتك بين يديك — من أي جهاز.</h2>
          <p className="mt-4 text-base leading-relaxed text-white/70">
            تأكيد الحجوزات، إغلاق الأيام، تسجيل الحجوزات الخارجية، ضبط الأسعار ومتابعة الأرباح في لوحة واحدة.
          </p>
          <ul className="mt-9 grid grid-cols-2 gap-3">
            {[
              { icon: CalendarCheck2, t: "تقويم حي بالشفتات" },
              { icon: ChartNoAxesCombined, t: "أرباح وتقارير شهرية" },
              { icon: MessageCircle, t: "تواصل مباشر مع الضيوف" },
              { icon: ShieldCheck, t: "بيانات ممتلكاتك فقط" },
            ].map(({ icon: I, t }) => (
              <li key={t} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold backdrop-blur">
                <I className="h-5 w-5 text-brass-light" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* النموذج */}
      <section className="flex flex-col items-center justify-center px-5 py-10 safe-top safe-bottom">
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <img src={asset("/logo-mark-gold.png")} alt="" className="h-12 w-12 object-contain" />
          <div>
            <p className="text-2xl font-black tracking-[0.22em] text-ink" style={{ fontFamily: "var(--font-num)" }}>
              VIBES
            </p>
            <p className="text-xs font-extrabold text-accent">بوابة الملّاك</p>
          </div>
        </div>

        <div className="card w-full max-w-md animate-fade-up p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-midnight">
              {phase === "phone" ? <Phone className="h-6 w-6 text-brass-light" /> : <Lock className="h-6 w-6 text-brass-light" />}
            </span>
            <h1 className="text-2xl font-black">{title}</h1>
            <p className="mt-1.5 text-sm text-ink-2">{sub}</p>
          </div>

          {phase === "phone" ? (
            <form onSubmit={continuePhone} className="space-y-4">
              <label className="block">
                <span className="label">رقم الهاتف</span>
                <div className="flex items-center gap-2" dir="ltr">
                  <span className="num flex h-[2.9rem] items-center rounded-[0.9rem] border border-line bg-surface-2 px-3 text-sm font-bold text-ink-2">+964</span>
                  <input
                    className="field num text-left"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="07XX XXX XXXX"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setError(null);
                    }}
                    autoFocus
                  />
                </div>
              </label>
              {error && <p className="rounded-xl bg-danger-pale px-3 py-2 text-sm font-bold text-danger">{error}</p>}
              <button className="btn btn-primary btn-lg w-full" disabled={loading}>
                {loading ? "لحظة…" : "متابعة"}
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setPhase("phone");
                  setError(null);
                  setPin("");
                }}
                className="mx-auto flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm font-bold text-ink-2 hover:text-ink"
              >
                <ArrowRight className="h-4 w-4" />
                <span className="num" dir="ltr">
                  {phone}
                </span>
              </button>
              <PinBoxes
                inputRef={pinRef}
                value={pin}
                disabled={loading}
                onChange={(v) => {
                  setPin(v);
                  setError(null);
                  if (v.length === 6) submitPin(v);
                }}
              />
              {error && <p className="rounded-xl bg-danger-pale px-3 py-2 text-center text-sm font-bold text-danger">{error}</p>}
              <button className="btn btn-primary btn-lg w-full" disabled={loading || pin.length !== 6} onClick={() => submitPin(pin)}>
                {loading ? "جارٍ الدخول…" : phase === "create" ? "التالي" : "دخول"}
              </button>
              {phase === "unlock" && (
                <p className="text-center text-xs leading-relaxed text-ink-3">نسيت الرمز؟ راسل دعم VIBES من التطبيق لإعادة تعيينه.</p>
              )}
            </div>
          )}
        </div>
        <p className="mt-6 max-w-sm text-center text-xs leading-relaxed text-ink-3">
          هذه البوابة مخصّصة لأصحاب المزارع والقاعات وفرق التزيين المسجّلين في VIBES.
        </p>
      </section>
    </div>
  );
}

function PinBoxes({
  value,
  onChange,
  disabled,
  inputRef,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="relative" dir="ltr" onClick={() => inputRef.current?.focus()}>
      <input
        ref={inputRef}
        className="absolute inset-0 h-full w-full opacity-0"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        disabled={disabled}
        aria-label="الرمز السري"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 6))}
      />
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 6 }).map((_, i) => {
          const filled = i < value.length;
          const active = i === value.length;
          return (
            <span
              key={i}
              className={`flex aspect-square items-center justify-center rounded-2xl border-2 text-2xl transition ${
                active ? "border-brass bg-brass-pale/40" : filled ? "border-ink/20 bg-surface-2" : "border-line bg-surface"
              }`}
            >
              {filled && <span className="h-3 w-3 rounded-full bg-ink" />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
