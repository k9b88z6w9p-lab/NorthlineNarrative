/** Seed data and formatting helpers for the Northline Narrative demo workspace. */

export const CATEGORIES = [
  "Tax",
  "Payroll",
  "Insurance",
  "Licence",
  "Filing",
  "Audit",
  "Compliance",
  "Client",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type Obligation = {
  id: string;
  title: string;
  with: string;
  category: Category;
  owner: string;
  ownerRole: string;
  days: number;
  detail: string;
  amount?: string;
  reference?: string;
};

export const WINDOW_DAYS = 90;

/* ---------------------------------------------------------------- dates */

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Today's calendar date in South Africa. Computed on each call so a long-running server stays current. */
export function today(): Date {
  const iso = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(
    new Date()
  );
  return fromISO(iso)!;
}

export function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

export function fmtShort(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function fmtLong(d: Date): string {
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function toISO(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromISO(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  d.setHours(0, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function daysUntil(d: Date): number {
  return Math.round((d.getTime() - today().getTime()) / 86_400_000);
}

export function dueDate(o: Obligation): Date {
  return addDays(today(), o.days);
}

/* ------------------------------------------------------------- urgency */

export type Urgency = "overdue" | "week" | "month" | "later";

export function urgencyOf(days: number): Urgency {
  if (days < 0) return "overdue";
  if (days <= 7) return "week";
  if (days <= 30) return "month";
  return "later";
}

export const URGENCY_META: Record<
  Urgency,
  { label: string; dot: string; badge: string; text: string }
> = {
  overdue: {
    label: "Overdue",
    dot: "bg-[#FF6B6B]",
    badge: "bg-[#FF6B6B]/10 text-[#FF9B9B] ring-1 ring-inset ring-[#FF6B6B]/30",
    text: "text-[#FF9B9B]",
  },
  week: {
    label: "This week",
    dot: "bg-[#FFB020]",
    badge: "bg-[#FFB020]/10 text-[#FFCE7A] ring-1 ring-inset ring-[#FFB020]/30",
    text: "text-[#FFCE7A]",
  },
  month: {
    label: "Next 30 days",
    dot: "bg-[#E6EE9C]",
    badge: "bg-[#E6EE9C]/10 text-[#E6EE9C] ring-1 ring-inset ring-[#E6EE9C]/30",
    text: "text-[#E6EE9C]",
  },
  later: {
    label: "Later",
    dot: "bg-[#5B6478]",
    badge: "bg-white/5 text-white/55 ring-1 ring-inset ring-white/10",
    text: "text-white/55",
  },
};

export const CATEGORY_META: Record<Category, string> = {
  Tax: "bg-[#E6EE9C]/10 text-[#E6EE9C] ring-1 ring-inset ring-[#E6EE9C]/25",
  Payroll: "bg-[#4CC9F0]/10 text-[#8FDDF7] ring-1 ring-inset ring-[#4CC9F0]/25",
  Insurance: "bg-[#3DDC97]/10 text-[#8BEBC2] ring-1 ring-inset ring-[#3DDC97]/25",
  Licence: "bg-[#FFB020]/10 text-[#FFCE7A] ring-1 ring-inset ring-[#FFB020]/25",
  Filing: "bg-[#F78DA7]/10 text-[#F9B6C6] ring-1 ring-inset ring-[#F78DA7]/25",
  Audit: "bg-[#A3E635]/10 text-[#CDEF86] ring-1 ring-inset ring-[#A3E635]/25",
  Client: "bg-[#FB923C]/10 text-[#FDBA74] ring-1 ring-inset ring-[#FB923C]/25",
  Compliance: "bg-white/5 text-white/60 ring-1 ring-inset ring-white/15",
};

/* ---------------------------------------------------------------- seed */
