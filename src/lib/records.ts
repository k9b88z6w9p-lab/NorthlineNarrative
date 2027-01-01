/** The four tools beside the calendar. Shared by the screens and the server. */
export type Kind = "fleet" | "staffdoc" | "money" | "task";

export type Entry = {
  id: string;
  title: string;
  detail: string;
  person: string;
  amount: string | null;
  due: string;
  /** The day it was marked done or paid, or null. */
  done: string | null;
  repeat?: string;
};

export type NewEntry = { title: string; detail: string; person: string; amount: string; due: string; repeat?: string };

type Tool = {
  name: string;
  sub: string;
  title: string;
  detail?: { label: string; options: string[] };
  person?: string;
  amount?: { label: string; required: boolean };
  due: string;
  done: string;
  doneLabel: string;
  /** Staff cannot see these; only the account owner can. */
  ownerOnly: boolean;
  note?: string;
};

export const MONEY_TYPES = ["Invoice (owed to you)", "Bill (you owe)", "Income received", "Expense paid"];
const [INVOICE, BILL, INCOME, EXPENSE] = MONEY_TYPES;
/** Already settled when recorded. */
export const SETTLED = [INCOME, EXPENSE];

export const TOOLS: Record<Kind, Tool> = {
  fleet: {
    name: "Fleet",
    sub: "Vehicle licences, roadworthy tests, services and permits.",
    title: "Vehicle (registration or name)",
    detail: { label: "What is due", options: ["Licence disc", "Roadworthy", "Service", "Insurance", "Permit", "Other"] },
    person: "Responsible person",
    amount: { label: "Cost in rand (optional)", required: false },
    due: "Due date",
    done: "Mark done",
    doneLabel: "Done",
    ownerOnly: false,
  },
  staffdoc: {
    name: "Staff documents",
    sub: "Permits, certificates, contracts and leave dates.",
    title: "Staff member",
    detail: { label: "Document or date", options: ["Permit", "Certificate", "Contract", "Leave", "Other"] },
    due: "Expiry or leave date",
    done: "Mark renewed",
    doneLabel: "Renewed",
    ownerOnly: true,
    note: "Do not enter ID numbers, medical details or the reason for leave.",
  },
  money: {
    name: "Money",
    sub: "Invoices, bills, income and expenses.",
    title: "Who or what",
    detail: { label: "Type", options: MONEY_TYPES },
    person: "Category (optional)",
    amount: { label: "Amount in rand", required: true },
    due: "Date (due date for invoices and bills)",
    done: "Mark paid",
    doneLabel: "Paid",
    ownerOnly: true,
    note: "A record of money in and out. It does not calculate tax or payroll, so keep your official books with your accountant.",
  },
  task: {
    name: "Team tasks",
    sub: "Who must do what, and by when.",
    title: "Task",
    person: "Assigned to",
    due: "Due date",
    done: "Mark done",
    doneLabel: "Done",
    ownerOnly: false,
  },
};

/** Totals in cents, so that adding money never drifts. `month` is "YYYY-MM". */
export function moneyTotals(rows: Entry[], month: string) {
  const sum = (match: (r: Entry) => boolean) =>
    rows.filter(match).reduce((total, r) => total + Math.round(Number(r.amount ?? 0) * 100), 0);
  const paidIn = (r: Entry, types: string[]) =>
    types.includes(r.detail) && Boolean(r.done?.startsWith(month));
  const received = sum((r) => paidIn(r, [INVOICE, INCOME]));
  const spent = sum((r) => paidIn(r, [BILL, EXPENSE]));
  return {
    toCollect: sum((r) => r.detail === INVOICE && !r.done),
    toPay: sum((r) => r.detail === BILL && !r.done),
    received,
    spent,
    net: received - spent,
  };
}

export const rand = (cents: number) =>
  `${cents < 0 ? "-" : ""}R${(Math.abs(cents) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ")}`;

/** A spreadsheet file. Text that a spreadsheet would run as a formula is defused. */
export function toCsv(kind: Kind, rows: Entry[]): string {
  const tool = TOOLS[kind];
  const cell = (value: string) =>
    `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  const head = [tool.title, tool.detail?.label ?? "Detail", tool.person ?? "Person", "Amount", tool.due, tool.doneLabel];
  return [head, ...rows.map((r) => [r.title, r.detail, r.person, r.amount ?? "", r.due, r.done ?? ""])]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");
}
