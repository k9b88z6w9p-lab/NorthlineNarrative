/** The effects on the Tour page. Each one is decoration around real text and links. */
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import { still } from "~/components/fx";
import { Icon } from "~/components/icons";
import { ToolLink } from "~/components/warp";

export const TOOL_CARDS = [
  { to: "/calendar", name: "Calendar", icon: "cal", line: "Every date you must not miss, on one calendar." },
  { to: "/fleet", name: "Fleet", icon: "truck", line: "Licence discs, roadworthy tests and services." },
  { to: "/staff-documents", name: "Staff documents", icon: "doc", line: "Permits, certificates and leave dates." },
  { to: "/money", name: "Money", icon: "money", line: "Invoices, bills, income and expenses." },
  { to: "/tasks", name: "Team tasks", icon: "layers", line: "Who does what, and by when." },
] as const;

/** Calls `draw` every frame while the element is on screen and motion is allowed. */
function useFrames(draw: (time: number) => void, playing: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    latest.current(0);
    if (!playing || still() || !ref.current) return;
    let frame = 0;
    let visible = false;
    const tick = (t: number) => {
      latest.current(t);
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === visible) return;
      visible = e.isIntersecting;
      if (visible) frame = requestAnimationFrame(tick);
      else cancelAnimationFrame(frame);
    });
    seen.observe(ref.current);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [playing]);
  return ref;
}

/* 1. Exploded view */
export function Exploded() {
  const [apart, setApart] = useState(false);
  const parts = [
    ["What", "Vehicle licence disc"],
    ["When", "Due in 14 days"],
    ["Who", "Assigned to a person"],
    ["Nudge", "Reminder before it is due"],
    ["Done", "Marked off and kept on record"],
  ];
  return (
    <>
      <button type="button" className="ghost" aria-pressed={apart} onClick={() => setApart(!apart)}>
        {apart ? "Put it back together" : "Take it apart"}
      </button>
      <ul className={apart ? "explode apart" : "explode"}>
        {parts.map(([label, value], i) => (
          <li key={label} style={{ "--i": i - 2 } as CSSProperties}>
            <small>{label}</small>
            <strong>{value}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

/* 2. Before and after */
export function BeforeAfter() {
  const [at, setAt] = useState(50);
  return (
    <div className="compare" style={{ "--at": `${at}%` } as CSSProperties}>
      <div className="after">
        <ul>
          <li>Licence disc · 14 days · Sipho</li>
          <li>Permit renewal · 21 days · Thandi</li>
          <li>Invoice to collect · 3 days · Owner</li>
        </ul>
        <p>With one list</p>
      </div>
      <div className="before" aria-hidden="true">
        <span style={{ rotate: "-7deg", left: "6%", top: "14%" }}>disc??</span>
        <span style={{ rotate: "5deg", left: "34%", top: "40%" }}>call about permit</span>
        <span style={{ rotate: "-3deg", left: "12%", top: "62%" }}>who paid?</span>
        <span style={{ rotate: "8deg", left: "62%", top: "16%" }}>renew… when?</span>
        <p>Scattered notes</p>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={at}
        aria-label="Compare scattered notes with one list"
        onChange={(e) => setAt(Number(e.target.value))}
      />
    </div>
  );
}

/* 3. Liquid distortion */
export function Liquid({ text }: { text: string }) {
  const noise = useRef<SVGFETurbulenceElement>(null);
  const shift = useRef<SVGFEDisplacementMapElement>(null);
  const strength = useRef(0);
  const [over, setOver] = useState(false);
  const ref = useFrames((t) => {
    strength.current += ((over ? 22 : 0) - strength.current) * 0.08;
    shift.current?.setAttribute("scale", strength.current.toFixed(2));
    noise.current?.setAttribute("baseFrequency", `${0.008 + Math.sin(t / 900) * 0.003} 0.05`);
  }, true);
  return (
    <div ref={ref} className="liquid" onPointerEnter={() => setOver(true)} onPointerLeave={() => setOver(false)}>
      <svg width="0" height="0" aria-hidden="true">
        <filter id="liquid">
          <feTurbulence ref={noise} type="fractalNoise" baseFrequency="0.008 0.05" numOctaves="2" result="n" />
          <feDisplacementMap ref={shift} in="SourceGraphic" in2="n" scale="0" />
        </filter>
      </svg>
      <p>{text}</p>
    </div>
  );
}

/* 4. Gooey button */
export function Gooey() {
  function follow(e: PointerEvent<HTMLAnchorElement>) {
    if (still()) return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - box.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - box.top}px`);
  }
  return (
    <div className="gooey">
      <svg width="0" height="0" aria-hidden="true">
        <filter id="goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </svg>
      <Link to="/subscription" onPointerMove={follow}>
        <span className="goo" aria-hidden="true">
          <i />
          <b />
        </span>
        <span className="label2">See the plans</span>
      </Link>
    </div>
  );
}

/* 5. Spiral gallery */
export function Spiral({ playing }: { playing: boolean }) {
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const turn = useRef(0);
  const ref = useFrames(() => {
    if (playing) turn.current += 0.0016;
    dots.current.forEach((dot, i) => {
      if (!dot) return;
      const angle = i * 0.62 + turn.current;
      const radius = 24 + i * 0.85;
      dot.style.left = `${50 + Math.cos(angle) * radius}%`;
      dot.style.top = `${50 + Math.sin(angle) * radius * 0.82}%`;
      dot.style.scale = String(0.55 + i / 40);
    });
  }, playing);
  return (
    <div ref={ref} className="spiral">
      {Array.from({ length: 25 }, (_, i) => (
        <span key={i} ref={(el) => void (dots.current[i] = el)} aria-hidden="true">
          <Icon name={TOOL_CARDS[i % TOOL_CARDS.length].icon} />
        </span>
      ))}
      <p>
        Five tools.
        <br />
        One place.
      </p>
    </div>
  );
}

/* 6. Particle portrait of the mountain mark */
export function Particles({ playing }: { playing: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -999, y: -999 });
  const dots = useRef<{ x: number; y: number; hx: number; hy: number; r: number }[]>([]);
  if (!dots.current.length) {
    // The mountain outline, as lines in a 600 × 300 box.
    const line = [[60, 250], [220, 60], [300, 165], [370, 100], [540, 250], [60, 250]];
    for (let s = 0; s < line.length - 1; s++) {
      const [ax, ay] = line[s];
      const [bx, by] = line[s + 1];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
      for (let i = 0; i < steps; i++)
        for (let k = 0; k < 3; k++) {
          const hx = ax + ((bx - ax) * i) / steps + (Math.random() - 0.5) * 12;
          const hy = ay + ((by - ay) * i) / steps + (Math.random() - 0.5) * 12;
          dots.current.push({ x: Math.random() * 600, y: Math.random() * 300, hx, hy, r: Math.random() * 1.6 + 0.6 });
        }
    }
  }
  const ref = useFrames(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, 600, 300);
    ctx.fillStyle = "#e3e6eb";
    for (const d of dots.current) {
      if (still() || !playing) [d.x, d.y] = [d.hx, d.hy];
      else {
        const dx = d.x - mouse.current.x;
        const dy = d.y - mouse.current.y;
        const near = Math.hypot(dx, dy);
        if (near < 60) {
          d.x += (dx / (near || 1)) * (60 - near) * 0.18;
          d.y += (dy / (near || 1)) * (60 - near) * 0.18;
        }
        d.x += (d.hx - d.x) * 0.06;
        d.y += (d.hy - d.y) * 0.06;
      }
      ctx.fillRect(d.x, d.y, d.r, d.r);
    }
  }, playing);
  return (
    <div ref={ref}>
      <canvas
        ref={canvas}
        width={600}
        height={300}
        className="stage"
        role="img"
        aria-label="The Northline mountain mark drawn in silver particles"
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          mouse.current = { x: ((e.clientX - box.left) / box.width) * 600, y: ((e.clientY - box.top) / box.height) * 300 };
        }}
        onPointerLeave={() => (mouse.current = { x: -999, y: -999 })}
      />
    </div>
  );
}

/* 7. Accordion of the five tools */
export function Accordion() {
  const [open, setOpen] = useState(0);
  return (
    <div className="accordion">
      {TOOL_CARDS.map((t, i) => (
        <ToolLink
          key={t.to}
          tool={t}
          className={i === open ? "open" : ""}
          onPointerEnter={() => setOpen(i)}
          onFocus={() => setOpen(i)}
        >
          <Icon name={t.icon} />
          <strong>{t.name}</strong>
          <span>{t.line}</span>
        </ToolLink>
      ))}
    </div>
  );
}

/* 8. Text-character animation */
export function Ascii({ playing }: { playing: boolean }) {
  const pre = useRef<HTMLPreElement>(null);
  const ref = useFrames((time) => {
    if (!pre.current) return;
    const t = time / 1400;
    const rows: string[] = [];
    for (let y = 0; y < 16; y++) {
      let row = "";
      for (let x = 0; x < 56; x++) {
        const ridge = 8 + Math.sin(x / 7 + t) * 3 + Math.sin(x / 3.1 - t * 0.7) * 1.6;
        const depth = y - ridge;
        row += depth < 0 ? (((x * 7 + y * 13) % 41) === 0 ? "." : " ") : ".:-=+*#%@"[Math.min(8, Math.floor(depth))];
      }
      rows.push(row);
    }
    pre.current.textContent = rows.join("\n");
  }, playing);
  return (
    <div ref={ref}>
      <pre ref={pre} className="ascii" aria-hidden="true" />
    </div>
  );
}

/* 10. Dither explosion */
export function Dither() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const burst = useRef(0);
  const [round, setRound] = useState(0);
  const dots = useRef<{ x: number; y: number; vx: number; vy: number }[]>([]);
  if (!dots.current.length) {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let gy = 0; gy < 60; gy++)
      for (let gx = 0; gx < 60; gx++) {
        const nx = (gx - 30) / 29;
        const ny = (gy - 30) / 29;
        const d = Math.hypot(nx, ny);
        // A lit sphere, turned into dots by ordered dithering.
        const light = d > 1 ? 0 : Math.max(0, 0.15 + 0.85 * (-nx * 0.5 - ny * 0.6 + Math.sqrt(1 - d * d) * 0.6));
        if (light * 16 > bayer[(gx % 4) + (gy % 4) * 4])
          dots.current.push({ x: nx, y: ny, vx: nx + Math.random() - 0.5, vy: ny + Math.random() - 0.5 });
      }
  }
  const ref = useFrames(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const age = burst.current ? Math.min(1, (performance.now() - burst.current) / 1600) : 0;
    const out = Math.sin(age * Math.PI) * 0.9; // flies out, then gathers again
    ctx.clearRect(0, 0, 300, 300);
    ctx.fillStyle = "#e3e6eb";
    for (const d of dots.current)
      ctx.fillRect(150 + (d.x + d.vx * out) * 100, 150 + (d.y + d.vy * out) * 100, 2.4, 2.4);
  }, round > 0);
  return (
    <div ref={ref} className="dither">
      <canvas ref={canvas} width={300} height={300} aria-hidden="true" />
      <button
        type="button"
        className="ghost"
        onClick={() => {
          if (still()) return;
          burst.current = performance.now();
          setRound(round + 1);
        }}
      >
        Burst it
      </button>
    </div>
  );
}
