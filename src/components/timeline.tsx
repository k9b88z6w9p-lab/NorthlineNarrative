import {
  CATEGORY_META,
  URGENCY_META,
  WINDOW_DAYS,
  addDays,
  fmtShort,
  today,
  urgencyOf,
  type Category,
  type Obligation,
} from "~/lib/demo";

export function DayBadge({ days, size = "md" }: { days: number; size?: "sm" | "md" }) {
  const meta = URGENCY_META[urgencyOf(days)];
  const big = size === "md" ? "text-2xl" : "text-lg";
  return (
    <div className="flex w-[68px] shrink-0 flex-col items-center justify-center rounded-xl bg-white/[0.04] py-2 ring-1 ring-inset ring-white/10">
      <span className={`${big} font-semibold tabular-nums leading-none ${meta.text}`}>
        {Math.abs(days)}
      </span>
      <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.08em] text-white/70">
        {days < 0 ? "over" : days === 0 ? "today" : days === 1 ? "day" : "days"}
      </span>
    </div>
  );
}

export function CategoryChip({ category }: { category: Category }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${CATEGORY_META[category]}`}
    >
      {category}
    </span>
  );
}

const AVATAR_TONES = [
  "bg-[#E6EE9C]/20 text-[#CFC7FF] ring-[#E6EE9C]/30",
  "bg-[#4CC9F0]/20 text-[#A7E6FA] ring-[#4CC9F0]/30",
  "bg-[#3DDC97]/20 text-[#A5EFCE] ring-[#3DDC97]/30",
  "bg-[#FFB020]/20 text-[#FFDCA0] ring-[#FFB020]/30",
];

export function OwnerAvatar({ owner, size = 26 }: { owner: string; size?: number }) {
  const initials =
    owner === "Unassigned"
      ? "—"
      : owner
          .split(" ")
          .map((p) => p[0])
          .join("")
          .slice(0, 2);
  const tone =
    owner === "Unassigned"
      ? "bg-white/5 text-white/70 ring-white/10"
      : AVATAR_TONES[owner.length % AVATAR_TONES.length];
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ring-1 ring-inset ${tone}`}
      style={{ width: size, height: size }}
      title={owner}
    >
      {initials}
    </span>
  );
}

/** The 90-day rail. Dots are positioned by days-until-due, coloured by urgency. */
export function TimelineRail({
  items,
  selectedId,
  onSelect,
}: {
  items: Obligation[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const sorted = [...items].sort((a, b) => a.days - b.days);
  const ticks = [0, 30, 60, 90];

  return (
    <div className="select-none">
      <div className="relative h-[92px]">
        {/* this-week band */}
        <div
          className="absolute inset-y-0 left-0 rounded-md bg-gradient-to-r from-[#FFB020]/15 to-transparent"
          style={{ width: `${(7 / WINDOW_DAYS) * 100}%` }}
        />
        {/* month gridlines */}
        {[30, 60].map((d) => (
          <div
            key={d}
            className="absolute inset-y-0 w-px bg-white/[0.06]"
            style={{ left: `${(d / WINDOW_DAYS) * 100}%` }}
          />
        ))}
        {/* axis */}
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/15" />
        {/* today */}
        <div className="absolute inset-y-0 left-0 w-px bg-[#E6EE9C]/70" />

        {sorted.map((o) => {
          const pos = Math.min(99.4, Math.max(0.6, (o.days / WINDOW_DAYS) * 100));
          const meta = URGENCY_META[urgencyOf(o.days)];
          const align =
            pos < 16
              ? "left-0"
              : pos > 84
                ? "right-0"
                : "left-1/2 -translate-x-1/2";
          const isSelected = selectedId === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onSelect?.(o.id)}
              aria-label={`${o.title}, ${o.days < 0 ? `${-o.days} days overdue` : `due in ${o.days} days`}`}
              className="group absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer p-1.5"
              style={{ left: `${pos}%` }}
            >
              <span
                className={`block rounded-full ring-2 ring-[#2a3457] transition ${meta.dot} ${
                  isSelected ? "h-4 w-4" : "h-2.5 w-2.5"
                } group-hover:scale-125 ${isSelected ? "ring-white/40" : ""}`}
              />
              <span
                className={`pointer-events-none absolute bottom-full z-20 mb-1 hidden w-max max-w-[220px] rounded-lg border border-white/10 bg-[#12151D] px-2.5 py-1.5 text-left text-[11px] leading-snug text-white/80 shadow-xl shadow-black/60 group-hover:block ${align}`}
              >
                <span className="block font-medium text-white">{o.title}</span>
                <span className="block text-white/70">
                  {fmtShort(addDays(today(), o.days))} · {o.days < 0 ? `${-o.days} days overdue` : `${o.days} days`} · {o.owner}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative mt-1 h-4 text-[10px] font-medium uppercase tracking-[0.1em] text-white/70">
        {ticks.map((d) => {
          const pos = (d / WINDOW_DAYS) * 100;
          return (
            <span
              key={d}
              className="absolute whitespace-nowrap"
              style={{
                left: `${pos}%`,
                transform:
                  d === 0 ? "none" : d === WINDOW_DAYS ? "translateX(-100%)" : "translateX(-50%)",
              }}
            >
              {d === 0 ? "Today" : d === WINDOW_DAYS ? fmtShort(addDays(today(), d)) : `+${d}d`}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function RailLegend({ items }: { items: Obligation[] }) {
  const counts = items.reduce<Record<string, number>>((acc, o) => {
    const key = urgencyOf(o.days);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
  const order = ["overdue", "week", "month", "later"] as const;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-white/70">
      {order
        .filter((k) => counts[k])
        .map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${URGENCY_META[k].dot}`} />
            {URGENCY_META[k].label}
            <span className="tabular-nums text-white/70">{counts[k]}</span>
          </span>
        ))}
    </div>
  );
}
