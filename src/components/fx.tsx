/** Small motion effects. All of them stand still for people who turn animation off. */
import { useEffect, useRef, useState } from "react";

export const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Runs `step` with progress 0..1 over `ms`. Returns a function that stops it. */
function tween(ms: number, step: (t: number) => void) {
  let frame = 0;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / ms));
    step(t);
    if (t < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

/** A number that rolls to its new value. Screen readers only hear the final figure. */
export function Rolling({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const last = useRef(0);
  useEffect(() => {
    const from = last.current;
    last.current = value;
    if (still() || from === value) return setShown(value);
    return tween(700, (t) => setShown(Math.round(from + (value - from) * (1 - (1 - t) ** 3))));
  }, [value]);
  return (
    <>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#<>/";

/** A heading that unscrambles from left to right when the page opens. */
export function Decode({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (still()) return setShown(text);
    return tween(650, (t) => {
      const done = Math.floor(t * text.length);
      setShown(
        text.replace(/[A-Za-z]/g, (c, i) => (i < done || t === 1 ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]))
      );
    });
  }, [text]);
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}

const TOAST = "nn:toast";
export const toast = (message: string) => window.dispatchEvent(new CustomEvent(TOAST, { detail: message }));

/** Short confirmations that stack in the corner. */
export function Toaster() {
  const [list, setList] = useState<{ id: number; message: string }[]>([]);
  const next = useRef(0);
  useEffect(() => {
    const show = (e: Event) => {
      const id = ++next.current;
      setList((l) => [...l.slice(-2), { id, message: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 4000);
    };
    window.addEventListener(TOAST, show);
    return () => window.removeEventListener(TOAST, show);
  }, []);
  return (
    <div className="toasts" role="status">
      {list.map((x) => (
        <p key={x.id}>{x.message}</p>
      ))}
    </div>
  );
}

/** Team members' initials, fanning out. The list below carries the same names as text. */
export function AvatarFan({ emails }: { emails: string[] }) {
  if (!emails.length) return null;
  const extra = emails.length - 8;
  return (
    <div className="fan" aria-hidden="true">
      {emails.slice(0, 8).map((email, i) => (
        <span key={email} style={{ animationDelay: `${i * 60}ms` }}>
          {email.slice(0, 2).toUpperCase()}
        </span>
      ))}
      {extra > 0 && <span style={{ animationDelay: "480ms" }}>+{extra}</span>}
    </div>
  );
}
