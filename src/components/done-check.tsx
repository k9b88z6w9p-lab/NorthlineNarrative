import { useEffect, useRef, useState } from "react";

const EVENT = "nn:done";

/** Call after something has been saved as done. */
export const celebrate = () => window.dispatchEvent(new Event(EVENT));

/** A tick that draws itself. A popover, so it also shows above an open dialog. */
export function DoneCheck() {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const show = () => setRun((n) => n + 1);
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);
  useEffect(() => {
    const box = ref.current;
    if (!run || !box) return;
    box.showPopover?.();
    const timer = setTimeout(() => {
      box.hidePopover?.();
      setRun(0);
    }, 1400);
    return () => clearTimeout(timer);
  }, [run]);
  return (
    <>
      <p className="sr-only" role="status">
        {run ? "Marked as done" : ""}
      </p>
      <div ref={ref} popover="manual" className="donecheck" aria-hidden="true">
        <svg key={run} viewBox="0 0 52 52">
          <circle cx="26" cy="26" r="23" pathLength="1" />
          <path d="M15 27l7 7 15-16" pathLength="1" />
        </svg>
      </div>
    </>
  );
}
