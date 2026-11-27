"use client";

import Link from "next/link";
import { useState } from "react";
import { Headset, MessageCircle, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { conversationTitle } from "@/lib/chat";
import { useApi } from "@/lib/use-api";
import type { Conversation } from "@/lib/types";
import { useToast } from "@/components/providers";
import { Avatar, EmptyState, ErrorState, ListSkeleton, PageHeader } from "@/components/ui";

export default function MessagesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const res = useApi<Conversation[]>("/api/conversations", { refreshMs: 20_000 });
  const [q, setQ] = useState("");
  const [opening, setOpening] = useState(false);

  async function support() {
    setOpening(true);
    try {
      const c = await api<{ id: string }>("/api/conversations/support", { method: "POST" });
      router.push(`/messages/${c.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "تعذر فتح المحادثة", "error");
      setOpening(false);
    }
  }

  const term = q.trim().toLowerCase();
  const list = (res.data ?? [])
    .filter((c) => !term || [conversationTitle(c, user?.id), c.property?.name, c.booking?.property?.name, c.lastMessage?.body].some((v) => v?.toLowerCase().includes(term)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الرسائل"
        kicker="محادثات ضيوفك والدعم"
        actions={
          <button className="btn btn-ghost btn-sm" onClick={support} disabled={opening}>
            <Headset className="h-4 w-4" />
            مراسلة الدعم
          </button>
        }
      />
      <label className="relative mb-4 block">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" />
        <input className="field pr-10" placeholder="بحث في المحادثات" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {res.error && !res.data ? (
        <ErrorState error={res.error} onRetry={res.reload} />
      ) : !res.data ? (
        <ListSkeleton />
      ) : list.length === 0 ? (
        <div className="card">
          <EmptyState icon={MessageCircle} title="لا محادثات" subtitle="عندما يراسلك ضيف عن حجز أو مكان تظهر المحادثة هنا." />
        </div>
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {list.map((c) => {
            const title = conversationTitle(c, user?.id);
            const place = c.booking?.property?.name ?? c.property?.name;
            const last = c.lastMessage;
            return (
              <Link key={c.id} href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 transition hover:bg-surface-2">
                {c.kind === "SUPPORT" ? (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-midnight text-brass-light">
                    <Headset className="h-5 w-5" />
                  </span>
                ) : (
                  <Avatar name={title} size={44} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className={`truncate ${c.unread ? "font-black" : "font-bold"}`}>{title}</p>
                    {place && <span className="truncate text-xs text-ink-3">· {place}</span>}
                  </div>
                  <p className={`truncate text-sm ${c.unread ? "font-bold text-ink" : "text-ink-2"}`}>
                    {last?.kind === "IMAGE" ? "📷 صورة" : last?.body || "…"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[11px] text-ink-3">{timeAgo(last?.createdAt ?? c.updatedAt)}</span>
                  {c.unread > 0 && <span className="num flex h-5 min-w-5 items-center justify-center rounded-full bg-brass px-1.5 text-[10px] font-extrabold text-midnight">{c.unread}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
