import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

const EVENT = "nn:done";
const SHOW_MS = 2400;
const PIECES = 70;

/** Call after something has been saved as done. */
export const celebrate = () => window.dispatchEvent(new Event(EVENT));

/** Confetti thrown out from the middle: where each piece flies to, and how it tumbles. */
const burst = () =>
  Array.from({ length: PIECES }, (_, i) => {
    const angle = (i / PIECES) * Math.PI * 2 + Math.random() * 0.4;
    const reach = 0.35 + Math.random() * 0.65;
    return {
      "--x": `${Math.cos(angle) * reach * 46}vw`,
      "--y": `${Math.sin(angle) * reach * 34 - 10}vh`,
      "--turn": `${(Math.random() - 0.5) * 1440}deg`,
      animationDelay: `${0.25 + Math.random() * 0.12}s`,
    } as CSSProperties;
  });

/** A tick that draws itself, with confetti. A popover, so it also shows above an open dialog. */
export function DoneCheck() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  const pieces = useMemo(burst, [run]);
  useEffect(() => {
    const show = () => setRun((n) => n + 1);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    const box = ref.current;
    if (!run || !box) return;
    box.showPopover?.();
    navigator.vibrate?.([30, 40, 60]);
    const timer = setTimeout(() => {
      box.hidePopover?.();
      setRun(0);
    }, SHOW_MS);
    return () => clearTimeout(timer);
  }, [run]);
  return (
    <>
      <p className="sr-only" role="status">
        {run ? "Marked as done" : ""}
      </p>
      <div ref={ref} popover="manual" className="party" aria-hidden="true">
        <div key={run} className="stage">
          {pieces.map((style, i) => (
            <i key={i} style={style} />
          ))}
          <span className="shock" />
          <div className="donecheck">
            <svg viewBox="0 0 52 52">
              <circle cx="26" cy="26" r="23" pathLength="1" />
              <path d="M15 27l7 7 15-16" pathLength="1" />
            </svg>
          </div>
          <p className="cheer">Well done!</p>
        </div>
      </div>
    </>
  );
}
