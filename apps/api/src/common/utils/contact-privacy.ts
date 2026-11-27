import { BookingStatus, UserRole } from '@prisma/client';

/**
 * خصوصية بيانات تواصل صاحب المكان.
 *
 * رقم صاحب المكان (حسابه، أو رقم/واتساب المكان) لا يظهر للزبون في صفحة المكان
 * ولا في المحادثات، ويظهر فقط داخل حجزه بعد تأكيده (CONFIRMED) أو إتمامه (COMPLETED).
 */
export const CONTACT_VISIBLE_STATUSES: BookingStatus[] = [BookingStatus.CONFIRMED, BookingStatus.COMPLETED];

export function ownerContactVisible(status: BookingStatus | string | null | undefined) {
  return !!status && (CONTACT_VISIBLE_STATUSES as string[]).includes(status);
}

/** حقول تواصل المكان التي تُستبعد من الاستعلامات العامة (Prisma omit). */
export const placeContactOmit = { phone: true, whatsapp: true } as const;

/** يمسح رقم/واتساب المكان من كائن مكان. */
export function withoutPlaceContact<T extends { phone?: string | null; whatsapp?: string | null }>(place: T): T {
  return { ...place, phone: null, whatsapp: null };
}

type Viewer = { id: string; role: UserRole | string } | null | undefined;
type Person = { id?: string | null; role?: UserRole | string | null; phone?: string | null };

function isStaffRole(role: UserRole | string | null | undefined) {
  return role === UserRole.ADMIN || role === UserRole.STAFF;
}

/**
 * يُخفي رقم شخص عن مستخدم آخر في المحادثات:
 * - الفريق يرى كل الأرقام، وكل شخص يرى رقمه.
 * - رقم الزبون يبقى ظاهراً (صاحب المكان يحتاجه لتنظيم الحجز).
 * - رقم صاحب المكان والفريق لا يظهر للزبون — يصله رقم المضيف من صفحة حجزه المؤكد.
 */
export function maskPersonFor<T extends Person | null | undefined>(viewer: Viewer, person: T): T {
  if (!person || !person.phone) return person;
  if (viewer && (isStaffRole(viewer.role) || viewer.id === person.id)) return person;
  if (person.role === UserRole.CUSTOMER) return person;
  return { ...person, phone: null };
}

/** للبث المباشر (لا نعرف المستقبِل): رقم غير الزبائن لا يُبث أبداً. */
export function maskMessageForBroadcast<T>(payload: T): T {
  if (!payload || typeof payload !== 'object' || !('sender' in payload)) return payload;
  const sender = (payload as { sender?: Person | null }).sender;
  if (!sender || !sender.phone || sender.role === UserRole.CUSTOMER) return payload;
  return { ...payload, sender: { ...sender, phone: null } };
}
