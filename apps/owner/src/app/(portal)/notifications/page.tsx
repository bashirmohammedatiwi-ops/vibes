"use client";

import { useRouter } from "next/navigation";
import { Bell, CalendarCheck2, CheckCheck, MessageCircle, Star, Tag, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { invalidate, mutateCache, useApi } from "@/lib/use-api";
import type { AppNotification, Page } from "@/lib/types";
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/ui";

const KEY = "/api/notifications?pageSize=60";

/** يحوّل روابط الإشعارات (مصممة للتطبيق) إلى صفحات البوابة. */
function route(n: AppNotification): string | null {
  const link = n.linkUrl ?? "";
  let m: RegExpMatchArray | null;
  if ((m = link.match(/^\/(?:booking|bookings|provider\/bookings)\/([\w-]+)/))) return `/bookings/${m[1]}`;
  if ((m = link.match(/^\/chat\/([\w-]+)/))) return `/messages/${m[1]}`;
  if (link.startsWith("/conversations")) return "/messages";
  if (link.startsWith("/offers")) return "/offers";
  if (link.startsWith("/provider/requests") || link.startsWith("/cancellations")) return "/requests";
  if (link.startsWith("/provider/calendar")) return "/calendar";
  if (link.startsWith("/provider/earnings")) return "/earnings";
  if (link.startsWith("/provider/properties") || link.startsWith("/reviews")) return "/properties";
  if (link.startsWith("/invoices")) return "/invoices";
  if (n.entityType === "booking" && n.entityId) return `/bookings/${n.entityId}`;
  return null;
}

function iconOf(type: string) {
  if (type === "MESSAGE") return MessageCircle;
  if (type === "BOOKING") return CalendarCheck2;
  if (type === "PAYMENT") return Wallet;
  if (type === "REVIEW") return Star;
  if (type === "OFFER") return Tag;
  return Bell;
}

export default function NotificationsPage() {
  const router = useRouter();
  const res = useApi<Page<AppNotification> & { unread?: number }>(KEY, { refreshMs: 45_000 });
  const items = res.data?.items ?? [];
  const unread = items.filter((n) => !n.isRead).length;

  async function open(n: AppNotification) {
    if (!n.isRead) {
      mutateCache<Page<AppNotification>>(KEY, (p) => (p ? { ...p, items: p.items.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)) } : p!));
      api(`/api/notifications/${n.id}/read`, { method: "PATCH" })
        .then(() => invalidate("/api/notifications/unread"))
        .catch(() => undefined);
    }
    const to = route(n);
    if (to) router.push(to);
  }

  async function readAll() {
    await api("/api/notifications/read", { method: "PATCH" }).catch(() => undefined);
    invalidate("/api/notifications");
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الإشعارات"
        subtitle={unread ? `${unread} غير مقروء` : undefined}
        actions={
          unread > 0 && (
            <button className="btn btn-ghost btn-sm" onClick={readAll}>
              <CheckCheck className="h-4 w-4" />
              تعليم الكل كمقروء
            </button>
          )
        }
      />
      {res.error && !res.data ? (
        <ErrorState error={res.error} onRetry={res.reload} />
      ) : !res.data ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <div className="card">
          <EmptyState icon={Bell} title="لا إشعارات" subtitle="تصلك هنا الحجوزات الجديدة والرسائل والمدفوعات." />
        </div>
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {items.map((n) => {
            const Icon = iconOf(n.type);
            return (
              <button key={n.id} onClick={() => open(n)} className={`flex w-full items-start gap-3 p-4 text-right transition hover:bg-surface-2 ${n.isRead ? "" : "bg-brass-pale/25"}`}>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${n.isRead ? "bg-surface-2 text-ink-3" : "bg-brass text-midnight"}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block ${n.isRead ? "font-bold" : "font-black"}`}>{n.title}</span>
                  {n.body && <span className="mt-0.5 block text-sm leading-relaxed text-ink-2">{n.body}</span>}
                  <span className="mt-1 block text-xs text-ink-3">{timeAgo(n.createdAt)}</span>
                </span>
                {!n.isRead && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-brass" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
