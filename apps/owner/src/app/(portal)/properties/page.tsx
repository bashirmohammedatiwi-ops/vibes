"use client";

import Link from "next/link";
import { CalendarDays, ClipboardList, Eye, ExternalLink, Star, Tags, Warehouse } from "lucide-react";
import { PROPERTY_STATUS, TYPE_LABEL, money, moneyShort, num } from "@/lib/format";
import { mediaUrl, publicSite } from "@/lib/config";
import { useApi } from "@/lib/use-api";
import type { Property } from "@/lib/types";
import { EmptyState, ErrorState, Money, PageHeader, Pill, Skeleton } from "@/components/ui";

export default function PropertiesPage() {
  const res = useApi<Property[]>("/api/provider/properties");

  return (
    <div className="animate-fade-up">
      <PageHeader title="أماكني" kicker="إدارة الممتلكات" subtitle={res.data ? `${res.data.length} مكان مربوط بحسابك` : undefined} />

      {res.error && !res.data ? (
        <ErrorState error={res.error} onRetry={res.reload} />
      ) : !res.data ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-80 w-full" />
          ))}
        </div>
      ) : res.data.length === 0 ? (
        <div className="card">
          <EmptyState icon={Warehouse} title="لا أماكن مربوطة بعد" subtitle="راسل الدعم باسم المكان. بعد التأكد من الملكية يظهر هنا." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {res.data.map((p) => (
            <PropertyCard key={p.id} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function PropertyCard({ p }: { p: Property }) {
  const st = PROPERTY_STATUS[p.status] ?? { label: "مسودة", tone: "danger" as const };
  const cover = mediaUrl(p.media?.[0]?.posterUrl ?? p.media?.[0]?.url);
  const rating = num(p.ratingAvg);
  return (
    <article className="card flex flex-col overflow-hidden">
      <Link href={`/properties/${p.id}`} className="relative block aspect-[16/10] overflow-hidden bg-surface-2">
        {cover ? (
          <img src={cover} alt="" className="h-full w-full object-cover transition duration-500 hover:scale-[1.03]" loading="lazy" />
        ) : (
          <span className="flex h-full items-center justify-center text-ink-3">
            <Warehouse className="h-10 w-10" />
          </span>
        )}
        <span className="absolute right-3 top-3">
          <Pill tone={st.tone} dot className="bg-surface/95 backdrop-blur">
            {st.label}
          </Pill>
        </span>
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={`/properties/${p.id}`} className="text-lg font-black hover:underline">
          {p.name}
        </Link>
        <p className="text-sm text-ink-2">
          {TYPE_LABEL[p.type] ?? p.type}
          {p.city?.nameAr ? ` · ${p.city.nameAr}` : ""}
          {p.capacity ? ` · حتى ${p.capacity} ضيف` : ""}
        </p>
        {num(p.pricePerDay) > 0 && (
          <p className="mt-2 text-sm text-ink-2">
            السعر الأساسي <Money value={money(p.pricePerDay)} className="font-extrabold text-ink" />
          </p>
        )}
        <div className="mt-3 grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-3 text-center">
          <Metric icon={Star} value={rating ? rating.toFixed(1) : "—"} label={p.ratingCount ? `${p.ratingCount} تقييم` : "لا تقييم"} />
          <Metric icon={ClipboardList} value={String(p._count?.bookings ?? 0)} label="حجز" />
          <Metric icon={Eye} value={moneyShort(p.viewCount ?? 0)} label="مشاهدة" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <Link href={`/calendar?property=${p.id}`} className="btn btn-ghost btn-sm">
            <CalendarDays className="h-4 w-4" />
            التقويم
          </Link>
          <Link href={`/properties/${p.id}`} className="btn btn-primary btn-sm">
            <Tags className="h-4 w-4" />
            الأسعار
          </Link>
          <a href={`${publicSite()}/go/${p.id}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
            <ExternalLink className="h-4 w-4" />
            معاينة
          </a>
        </div>
      </div>
    </article>
  );
}

function Metric({ icon: Icon, value, label }: { icon: typeof Star; value: string; label: string }) {
  return (
    <div>
      <p className="num flex items-center justify-center gap-1 text-base font-extrabold">
        <Icon className="h-3.5 w-3.5 text-accent" />
        {value}
      </p>
      <p className="text-[11px] font-bold text-ink-3">{label}</p>
    </div>
  );
}
