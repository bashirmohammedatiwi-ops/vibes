export type Role = "CUSTOMER" | "PROVIDER" | "ADMIN" | "STAFF";
export type Shift = "MORNING" | "EVENING" | "FULL";
export type BookingStatus = "PENDING" | "AWAITING_PAYMENT" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "DISPUTED";
export type Origin = "PLATFORM" | "EXTERNAL";
export type PropertyType = "FARM" | "HALL" | "DECORATION";

export type User = {
  id: string;
  phone: string;
  name?: string | null;
  role: Role;
  avatar?: string | null;
  provider?: {
    id: string;
    businessName?: string | null;
    verified?: boolean;
    kycStatus?: string;
  } | null;
};

export type Booking = {
  id: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  shift?: Shift | null;
  guests?: number;
  status: BookingStatus;
  origin?: Origin;
  guestName?: string | null;
  guestPhone?: string | null;
  totalPrice: number | string;
  discountAmount?: number | string;
  loyaltyDiscount?: number | string;
  notes?: string | null;
  createdAt: string;
  user?: { name?: string | null; phone?: string | null } | null;
  property?: { id?: string; name: string } | null;
  payment?: { id?: string; status: string; method?: string; amount?: number | string; proofUrl?: string | null } | null;
  invoice?: { number?: string } | null;
};

export type Page<T> = { items: T[]; total: number; page: number; pageSize: number; totalPages: number };

export type Overview = {
  propertyCount: number;
  activeBookings: number;
  pendingBookings: number;
  monthRevenue: number;
  monthBookings: number;
  monthByShift: Record<Shift, { revenue: number; bookings: number }>;
  upcoming: Booking[];
  tomorrowBookings: Booking[];
  followersCount: number;
  pendingOffers: number;
  coverage: {
    days: number;
    propertyCount: number;
    totalSlots: number;
    platformDays: number;
    externalDays: number;
    closedDays: number;
    openDays: number;
  };
};

export type RevenueRow = { month: string; revenue: number; bookings: number };

export type Property = {
  id: string;
  type: PropertyType;
  slug?: string;
  name: string;
  description?: string;
  address?: string;
  capacity?: number;
  bookingMode?: "FULL_DAY" | "SHIFTS" | "HYBRID";
  pricePerDay?: number | string | null;
  priceMorningShift?: number | string | null;
  priceEveningShift?: number | string | null;
  status: string;
  viewCount?: number;
  ratingAvg?: number | string | null;
  ratingCount?: number;
  city?: { nameAr: string } | null;
  media?: Array<{ url: string; posterUrl?: string | null; type?: string }>;
  _count?: { bookings: number; reviews: number };
};

export type PriceRule = {
  id: string;
  name?: string | null;
  ruleType: "WEEKDAY" | "DATE_RANGE";
  daysOfWeek?: number[] | null;
  startDate?: string | null;
  endDate?: string | null;
  fullDayPrice?: number | string | null;
  morningPrice?: number | string | null;
  eveningPrice?: number | string | null;
  priority?: number;
  isActive: boolean;
};

export type PreviewDay = {
  date: string;
  dayOfWeek: number;
  prices: { full?: number | null; morning?: number | null; evening?: number | null };
  ruleId?: string | null;
  ruleName?: string | null;
  bookedShifts: Shift[];
  blockedShifts: Shift[];
  mode?: string;
};

export type Slot = { id?: string; date: string; shift: Shift; isAvailable: boolean; priceOverride?: number | null };

export type Offer = {
  id: string;
  amount: number | string;
  status: string;
  message?: string | null;
  startDate?: string;
  endDate?: string;
  shift?: Shift | null;
  bookingId?: string | null;
  customerPhone?: string | null;
  createdAt?: string;
  property?: { id?: string; name: string } | null;
  customer?: { name?: string | null; phone?: string | null } | null;
};

export type OwnedRequest = {
  id: string;
  bookingId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  reason?: string | null;
  note?: string | null;
  createdAt: string;
  user?: { name?: string | null; phone?: string | null } | null;
  booking?: { id: string; startDate?: string; property?: { name: string } | null } | null;
};

export type Conversation = {
  id: string;
  kind: "BOOKING" | "PROPERTY" | "SUPPORT" | string;
  status: string;
  booking?: { id: string; status: string; startDate: string; property?: { id: string; name: string } } | null;
  property?: { id: string; name: string } | null;
  participants: Array<{ id: string; name?: string | null; phone?: string | null; role: Role }>;
  lastMessage?: Message | null;
  unread: number;
  updatedAt: string;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId?: string | null;
  kind: "TEXT" | "IMAGE" | "SYSTEM" | string;
  body?: string | null;
  imageUrl?: string | null;
  createdAt: string;
  sender?: { id: string; name?: string | null; role?: Role } | null;
};

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  body?: string | null;
  linkUrl?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  isRead: boolean;
  createdAt: string;
};

export type Invoice = {
  id: string;
  bookingId: string;
  number: string;
  status: string;
  total: number | string;
  currency?: string;
  issuedAt?: string | null;
  paidAt?: string | null;
  booking?: { id: string; startDate: string; property?: { name: string } | null; user?: { name?: string | null; phone?: string | null } | null } | null;
};
