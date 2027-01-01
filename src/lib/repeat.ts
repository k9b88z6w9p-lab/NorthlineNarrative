/** Due dates that come round again. */
import { fromISO, toISO } from "~/lib/demo";

export const REPEATS = [
  ["", "Does not repeat"],
  ["weekly", "Every week"],
  ["monthly", "Every month"],
  ["yearly", "Every year"],
] as const;

export const isRepeat = (value: unknown) => REPEATS.some(([id]) => id === value);

export const repeatLabel = (value: string) => (value ? `Repeats ${value}` : "");

/** The date after `due`. `day` is the day of the month first picked; short months use their last day. */
export function nextDue(due: string, repeat: string, day: number): string {
  const from = fromISO(due)!;
  if (repeat === "weekly") return toISO(new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7));
  const month = from.getMonth() + (repeat === "yearly" ? 12 : 1);
  const last = new Date(from.getFullYear(), month + 1, 0).getDate();
  return toISO(new Date(from.getFullYear(), month, Math.min(day, last)));
}
