import { Headset, Mail, MessageCircle, Phone } from "lucide-react";

function digits(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.startsWith("0")) d = `964${d.slice(1)}`;
  return d;
}

export function displayPhone(v: string) {
  const d = digits(v);
  if (d.startsWith("964") && d.length === 13) {
    const local = `0${d.slice(3)}`;
    return `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}`;
  }
  return v;
}

/** رقم دعم VIBES — ظاهر دائماً (رقم صاحب المكان يظهر فقط داخل الحجز المؤكد). */
export function SupportContact({
  phone,
  email,
  tone = "light",
  className = "",
}: {
  phone?: string | null;
  email?: string | null;
  tone?: "light" | "dark";
  className?: string;
}) {
  if (!phone?.trim()) return null;
  const n = digits(phone);
  const dark = tone === "dark";
  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-2xl p-3 ${
        dark ? "border border-white/10 bg-white/5 text-white" : "border border-line bg-cream"
      } ${className}`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${dark ? "bg-white/10 text-brass-light" : "bg-brass-pale text-brass-deep"}`}>
        <Headset className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-xs font-bold ${dark ? "text-white/60" : "text-ink-2"}`}>دعم VIBES — للاستفسار والحجز</p>
        <p className="num text-right font-extrabold" dir="ltr">
          {displayPhone(phone)}
        </p>
        {email && (
          <a href={`mailto:${email}`} className={`block text-right text-xs font-bold underline-offset-2 hover:underline ${dark ? "text-white/70" : "text-ink-2"}`} dir="ltr">
            {email}
          </a>
        )}
      </div>
      <div className="flex gap-2">
        <a
          href={`tel:+${n}`}
          aria-label="اتصال بالدعم"
          className={`flex h-10 w-10 items-center justify-center rounded-full border ${dark ? "border-white/15 hover:bg-white/10" : "border-line bg-white hover:border-line-strong"}`}
        >
          <Phone className="h-4 w-4" />
        </a>
        <a
          href={`https://wa.me/${n}`}
          target="_blank"
          rel="noreferrer"
          aria-label="واتساب الدعم"
          className={`flex h-10 w-10 items-center justify-center rounded-full border ${dark ? "border-white/15 hover:bg-white/10" : "border-line bg-white hover:border-line-strong"}`}
        >
          <MessageCircle className="h-4 w-4" />
        </a>
        {email && (
          <a
            href={`mailto:${email}`}
            aria-label="بريد الدعم"
            className={`flex h-10 w-10 items-center justify-center rounded-full border ${dark ? "border-white/15 hover:bg-white/10" : "border-line bg-white hover:border-line-strong"}`}
          >
            <Mail className="h-4 w-4" />
          </a>
        )}
      </div>
    </div>
  );
}
