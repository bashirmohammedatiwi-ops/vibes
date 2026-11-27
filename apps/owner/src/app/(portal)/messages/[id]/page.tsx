"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, ImagePlus, Phone, SendHorizontal } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { mediaUrl } from "@/lib/config";
import { clock, displayPhone, longDate, sameDay } from "@/lib/format";
import { invalidate, useApi } from "@/lib/use-api";
import type { Conversation, Message } from "@/lib/types";
import { useToast } from "@/components/providers";
import { Avatar, Skeleton } from "@/components/ui";
import { WhatsappIcon } from "@/components/bookings";
import { conversationTitle, otherParty } from "@/lib/chat";

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const toast = useToast();
  const conv = useApi<Conversation>(`/api/conversations/${id}`);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const lastAt = useRef<string | null>(null);

  const merge = useCallback((incoming: Message[]) => {
    if (!incoming.length) return;
    setMessages((cur) => {
      const map = new Map((cur ?? []).map((m) => [m.id, m]));
      incoming.forEach((m) => map.set(m.id, m));
      const all = [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      lastAt.current = all[all.length - 1]?.createdAt ?? lastAt.current;
      return all;
    });
  }, []);

  useEffect(() => {
    let alive = true;
    api<Message[]>(`/api/conversations/${id}/messages?pageSize=80`)
      .then((rows) => {
        if (!alive) return;
        setMessages([]);
        merge(rows);
        invalidate("/api/conversations");
      })
      .catch((e) => toast(e instanceof Error ? e.message : "تعذر تحميل الرسائل", "error"));
    const t = window.setInterval(() => {
      if (document.visibilityState !== "visible" || !lastAt.current) return;
      api<Message[]>(`/api/conversations/${id}/messages?after=${encodeURIComponent(lastAt.current)}`)
        .then((rows) => alive && merge(rows))
        .catch(() => undefined);
    }, 4000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [id, merge, toast]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const m = await api<Message>(`/api/conversations/${id}/messages`, { method: "POST", body: { body } });
      setText("");
      merge([m]);
    } catch (err) {
      toast(err instanceof Error ? err.message : "تعذر الإرسال", "error");
    } finally {
      setSending(false);
    }
  }

  async function sendImage(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    setSending(true);
    try {
      const m = await api<Message>(`/api/conversations/${id}/messages/image`, { method: "POST", body: fd });
      merge([m]);
    } catch (err) {
      toast(err instanceof Error ? err.message : "تعذر رفع الصورة", "error");
    } finally {
      setSending(false);
    }
  }

  const c = conv.data;
  const title = c ? conversationTitle(c, user?.id) : "";
  const other = c ? otherParty(c, user?.id) : undefined;
  const bookingId = c?.booking?.id;

  return (
    <div className="-mx-4 -mb-[calc(6.5rem+env(safe-area-inset-bottom))] -mt-5 flex h-[calc(100dvh-3.5rem-4rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col sm:-mx-6 lg:-mx-0 lg:-mb-12 lg:-mt-0 lg:h-[calc(100dvh-4rem-3.5rem)] lg:overflow-hidden lg:rounded-[1.5rem] lg:border lg:border-line lg:bg-surface lg:shadow-[var(--shadow-card)]">
      {/* الرأس */}
      <div className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3">
        <Link href="/messages" className="icon-btn -ms-1" aria-label="رجوع">
          <ArrowRight className="h-5 w-5" />
        </Link>
        {c ? <Avatar name={title} size={40} /> : <Skeleton className="h-10 w-10 rounded-full" />}
        <div className="min-w-0 flex-1">
          <p className="truncate font-black">{title || "…"}</p>
          <p className="truncate text-xs text-ink-3">{c?.booking?.property?.name ?? c?.property?.name ?? (c?.kind === "SUPPORT" ? "فريق الدعم" : "")}</p>
        </div>
        {other?.phone && (
          <>
            <a href={`tel:+${other.phone}`} className="icon-btn border border-line" aria-label={`اتصال ${displayPhone(other.phone)}`}>
              <Phone className="h-4 w-4" />
            </a>
            <a href={`https://wa.me/${other.phone}`} target="_blank" rel="noreferrer" className="icon-btn border border-line" aria-label="واتساب">
              <WhatsappIcon />
            </a>
          </>
        )}
        {bookingId && (
          <Link href={`/bookings/${bookingId}`} className="btn btn-ghost btn-sm">
            الحجز
          </Link>
        )}
      </div>

      {/* الرسائل */}
      <div className="flex-1 space-y-1.5 overflow-y-auto bg-canvas px-4 py-4 lg:bg-surface-2">
        {!messages ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="ms-auto h-12 w-1/2" />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-ink-3">ابدأ المحادثة برسالة ترحيب.</p>
        ) : (
          messages.map((m, i) => {
            const prev = messages[i - 1];
            const showDay = !prev || !sameDay(new Date(prev.createdAt), new Date(m.createdAt));
            const mine = m.senderId === user?.id;
            return (
              <div key={m.id}>
                {showDay && (
                  <p className="my-3 text-center">
                    <span className="pill bg-surface text-ink-3 shadow-sm">{longDate(new Date(m.createdAt))}</span>
                  </p>
                )}
                {m.kind === "SYSTEM" ? (
                  <p className="my-2 text-center text-xs text-ink-3">{m.body}</p>
                ) : (
                  <div className={`flex ${mine ? "justify-start" : "justify-end"}`}>
                    <div
                      className={`max-w-[80%] rounded-[1.2rem] px-3.5 py-2 text-[0.94rem] leading-relaxed shadow-sm ${
                        mine ? "rounded-br-md bg-midnight text-white" : "rounded-bl-md border border-line bg-surface"
                      }`}
                    >
                      {!mine && m.sender?.role === "STAFF" && <p className="mb-0.5 text-[11px] font-extrabold text-accent">{m.sender.name || "الدعم"}</p>}
                      {m.imageUrl && (
                        <a href={mediaUrl(m.imageUrl) ?? "#"} target="_blank" rel="noreferrer">
                          <img src={mediaUrl(m.imageUrl) ?? ""} alt="" className="mb-1 max-h-64 rounded-xl object-cover" />
                        </a>
                      )}
                      {m.body && <p className="whitespace-pre-line break-words">{m.body}</p>}
                      <p className={`num mt-0.5 text-[10px] ${mine ? "text-white/50" : "text-ink-3"}`}>{clock(m.createdAt)}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={bottom} />
      </div>

      {/* الإرسال */}
      <form onSubmit={send} className="flex items-end gap-2 border-t border-line bg-surface px-3 py-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) sendImage(f);
            e.target.value = "";
          }}
        />
        <button type="button" className="icon-btn" onClick={() => fileRef.current?.click()} aria-label="إرسال صورة" disabled={sending}>
          <ImagePlus className="h-5 w-5" />
        </button>
        <textarea
          className="field max-h-32 min-h-[2.75rem] flex-1 resize-none py-2.5"
          rows={1}
          placeholder="اكتب رسالة…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button className="btn btn-primary h-11 w-11 shrink-0 !p-0" disabled={sending || !text.trim()} aria-label="إرسال">
          <SendHorizontal className="h-5 w-5 -scale-x-100" />
        </button>
      </form>
    </div>
  );
}
