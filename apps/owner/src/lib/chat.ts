import { displayPhone } from "./format";
import type { Conversation } from "./types";

type Person = Conversation["participants"][number];

/** القائمة تعيد المشاركين مسطّحين، والتفاصيل تعيدهم داخل user — نوحّد الشكلين. */
export function participantsOf(c: Conversation): Person[] {
  return (c.participants as Array<Person & { user?: Person }>).map((p) => p.user ?? p);
}

export function otherParty(c: Conversation, myId?: string): Person | undefined {
  const people = participantsOf(c);
  return people.find((p) => p.id !== myId && p.role === "CUSTOMER") ?? people.find((p) => p.id !== myId);
}

export function conversationTitle(c: Conversation, myId?: string) {
  if (c.kind === "SUPPORT") return "دعم VIBES";
  const other = otherParty(c, myId);
  return other?.name || displayPhone(other?.phone) || "ضيف";
}
