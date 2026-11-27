"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, ChevronLeft, Download, FileText, Headset, LogOut, Mail, Monitor, Moon, Phone, Shield, Smartphone, Sun, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { publicSite } from "@/lib/config";
import { EXTERNAL_COLOR, SHIFT_COLOR, SHIFT_ORDER, SHIFT_SHORT, displayPhone, timeAgo } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { Overview } from "@/lib/types";
import { useConfirm, useTheme, useToast, type ThemePref } from "@/components/providers";
import { Avatar, Field, PageHeader, Segmented } from "@/components/ui";

type Session = { id: string; userAgent?: string | null; ip?: string | null; createdAt: string; lastUsedAt?: string | null; current?: boolean };

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

export default function AccountPage() {
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const { pref, setPref } = useTheme();
  const overview = useApi<Overview>("/api/provider/overview");
  const sessions = useApi<Session[]>("/api/auth/sessions");
  const settings = useApi<{ supportPhone?: string; supportEmail?: string }>("/api/settings", { staleMs: 300_000 });
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    setStandalone(window.matchMedia("(display-mode: standalone)").matches);
    const on = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", on);
    return () => window.removeEventListener("beforeinstallprompt", on);
  }, []);

  if (!user) return null;

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || name.trim() === user!.name) return;
    setSaving(true);
    try {
      await api("/api/users/me", { method: "PATCH", body: { name: name.trim() } });
      await refreshUser();
      toast("حُفظ الاسم");
    } catch (err) {
      toast(err instanceof Error ? err.message : "تعذر الحفظ", "error");
    } finally {
      setSaving(false);
    }
  }

  async function support() {
    try {
      const c = await api<{ id: string }>("/api/conversations/support", { method: "POST" });
      router.push(`/messages/${c.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر فتح المحادثة", "error");
    }
  }

  async function signOut(all = false) {
    const ok = await confirm({
      title: all ? "الخروج من كل الأجهزة؟" : "تسجيل الخروج؟",
      message: all ? "ستُغلق جلساتك في التطبيق والموقع على كل الأجهزة." : "ستحتاج رقمك ورمزك السري للعودة.",
      confirmLabel: "خروج",
      destructive: all,
    });
    if (!ok) return;
    if (all) await api("/api/auth/logout-all", { method: "POST" }).catch(() => undefined);
    await logout();
    router.replace("/login");
  }

  async function deleteAccount() {
    const ok = await confirm({
      title: "حذف الحساب نهائياً؟",
      message:
        "سيُحذف رقمك واسمك وإشعاراتك، وتُلغى الحجوزات غير المدفوعة. أماكنك المربوطة تبقى لدى VIBES حتى يراجع الفريق نقل ملكيتها. لا يمكن التراجع.",
      confirmLabel: "احذف حسابي",
      destructive: true,
    });
    if (!ok) return;
    try {
      const res = await api<{ requested?: boolean; message?: string }>("/api/users/me", { method: "DELETE" });
      if (res?.requested) {
        toast(res.message ?? "وصل طلب الحذف — سيتواصل معك الفريق", "info");
        return;
      }
      toast("حُذف حسابك وبياناتك الشخصية");
      await logout();
      router.replace("/login");
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر الحذف", "error");
    }
  }

  const o = overview.data;

  return (
    <div className="animate-fade-up">
      <PageHeader title="الحساب والإعدادات" />
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="hero-glow flex items-center gap-4 p-5 text-white">
              <Avatar name={user.name || user.provider?.businessName} size={60} />
              <div className="min-w-0">
                <p className="truncate text-xl font-black">{user.name || "مالك VIBES"}</p>
                <p className="num text-sm text-white/70" dir="ltr">
                  {displayPhone(user.phone)}
                </p>
                {user.provider?.businessName && (
                  <p className="mt-1 flex items-center gap-1 text-sm font-bold text-brass-light">
                    {user.provider.businessName}
                    {user.provider.verified && <BadgeCheck className="h-4 w-4" />}
                  </p>
                )}
              </div>
            </div>
            <Link href="/properties" className="flex items-center gap-3 px-5 py-4 transition hover:bg-surface-2">
              <span className="flex-1 text-sm font-bold">
                {o ? `${o.propertyCount} مكان مربوط · ${o.activeBookings} حجز نشط` : "…"}
              </span>
              <ChevronLeft className="h-4 w-4 text-ink-3" />
            </Link>
          </section>

          <form onSubmit={saveName} className="card space-y-3 p-5">
            <Field label="الاسم الظاهر للضيوف">
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </Field>
            <button className="btn btn-primary btn-sm" disabled={saving || !name.trim() || name.trim() === user.name}>
              {saving ? "جارٍ الحفظ…" : "حفظ"}
            </button>
          </form>

          <section className="card p-5">
            <p className="font-black">المظهر</p>
            <Segmented<ThemePref>
              className="mt-3"
              value={pref}
              onChange={setPref}
              options={[
                { value: "light", label: <span className="flex items-center gap-1.5"><Sun className="h-4 w-4" />فاتح</span> },
                { value: "dark", label: <span className="flex items-center gap-1.5"><Moon className="h-4 w-4" />ليلي</span> },
                { value: "system", label: <span className="flex items-center gap-1.5"><Monitor className="h-4 w-4" />تلقائي</span> },
              ]}
            />
          </section>

          {!standalone && (
            <section className="card p-5">
              <p className="flex items-center gap-2 font-black">
                <Smartphone className="h-4 w-4 text-accent" />
                ثبّت البوابة كتطبيق
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">
                {install
                  ? "أضف بوابة الملّاك إلى شاشتك الرئيسية لتفتح بضغطة مثل أي تطبيق."
                  : "على iPhone: زر المشاركة ← «إضافة إلى الشاشة الرئيسية». على Android: قائمة المتصفح ← «تثبيت التطبيق»."}
              </p>
              {install && (
                <button
                  className="btn btn-gold btn-sm mt-3"
                  onClick={async () => {
                    await install.prompt();
                    setInstall(null);
                  }}
                >
                  <Download className="h-4 w-4" />
                  تثبيت
                </button>
              )}
            </section>
          )}
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <p className="font-black">ألوان التقويم</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold text-ink-2">
              {SHIFT_ORDER.map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-5 rounded-full" style={{ background: SHIFT_COLOR[s] }} />
                  {SHIFT_SHORT[s]}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: EXTERNAL_COLOR }} />
                خارجي
              </span>
            </div>
            <p className="mt-2 text-xs text-ink-3">الشرائط أسفل اليوم تعرض الشفتات المحجوزة — صباح، مساء، أو يوم كامل.</p>
          </section>

          <section className="card divide-y divide-line overflow-hidden">
            <MenuRow icon={Headset} label="مراسلة الدعم" onClick={support} />
            {settings.data?.supportPhone && (
              <MenuRow icon={Phone} label={`هاتف الدعم ${displayPhone(settings.data.supportPhone)}`} href={`tel:+${settings.data.supportPhone.replace(/\D/g, "")}`} />
            )}
            {settings.data?.supportEmail && (
              <MenuRow icon={Mail} label={`بريد الدعم ${settings.data.supportEmail}`} href={`mailto:${settings.data.supportEmail}`} />
            )}
            <MenuRow icon={Shield} label="سياسة الخصوصية" href={`${publicSite()}/privacy`} />
            <MenuRow icon={FileText} label="شروط الاستخدام" href={`${publicSite()}/terms`} />
          </section>

          <section className="card p-5">
            <p className="font-black">الأجهزة المسجّلة</p>
            <ul className="mt-3 space-y-2">
              {(sessions.data ?? []).slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2.5 text-sm">
                  <Monitor className="h-4 w-4 shrink-0 text-ink-3" />
                  <span className="min-w-0 flex-1 truncate">{describeAgent(s.userAgent)}</span>
                  <span className="shrink-0 text-xs text-ink-3">{timeAgo(s.lastUsedAt ?? s.createdAt)}</span>
                </li>
              ))}
              {sessions.data && !sessions.data.length && <li className="text-sm text-ink-3">لا جلسات.</li>}
            </ul>
            <button className="btn btn-ghost btn-sm mt-3" onClick={() => signOut(true)}>
              الخروج من كل الأجهزة
            </button>
          </section>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button className="btn btn-ghost flex-1" onClick={() => signOut(false)}>
              <LogOut className="h-4 w-4" />
              تسجيل الخروج
            </button>
            <button className="btn btn-danger-soft flex-1" onClick={deleteAccount}>
              <Trash2 className="h-4 w-4" />
              حذف الحساب
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function describeAgent(ua?: string | null) {
  if (!ua) return "جهاز غير معروف";
  if (/dart|okhttp|vibes/i.test(ua)) return "تطبيق VIBES";
  const os = /iphone|ipad/i.test(ua) ? "iPhone/iPad" : /android/i.test(ua) ? "Android" : /mac/i.test(ua) ? "Mac" : /windows/i.test(ua) ? "Windows" : "متصفح";
  const br = /edg/i.test(ua) ? "Edge" : /chrome|crios/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : /firefox/i.test(ua) ? "Firefox" : "";
  return `${br ? `${br} · ` : ""}${os}`;
}

function MenuRow({ icon: Icon, label, href, onClick }: { icon: typeof Headset; label: string; href?: string; onClick?: () => void }) {
  const inner = (
    <>
      <Icon className="h-[18px] w-[18px] text-ink-3" />
      <span className="flex-1 text-sm font-bold">{label}</span>
      <ChevronLeft className="h-4 w-4 text-ink-3" />
    </>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-5 py-4 transition hover:bg-surface-2">
      {inner}
    </a>
  ) : (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-5 py-4 text-right transition hover:bg-surface-2">
      {inner}
    </button>
  );
}
