/** The logo reveal played once, between a successful sign-in and the workspace. */
import { useEffect, useState } from "react";

import { still } from "~/components/fx";

const WORDS = ["Northline", "Narrative"];
const PLAY_MS = 2500;
const LEAVE_MS = 500;

export function Reveal({ done }: { done: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    // People who turn animation off go straight in.
    if (still()) return done();
    const skip = () => setLeaving(true);
    const timer = setTimeout(skip, PLAY_MS);
    window.addEventListener("keydown", skip);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(done, LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);

  let letter = 0;
  return (
    <div className={leaving ? "reveal leaving" : "reveal"} aria-hidden="true" onClick={() => setLeaving(true)}>
      <div className="lockup">
        <div className="mark">
          <svg viewBox="0 0 24 24">
            <path d="m3 18 6-11 4 7 2-3 6 7z" pathLength={1} />
          </svg>
        </div>
        <p className="word">
          {WORDS.map((w) => (
            <span key={w}>
              {[...w].map((c) => (
                <b key={letter} style={{ animationDelay: `${0.9 + letter++ * 0.035}s` }}>
                  {c}
                </b>
              ))}
            </span>
          ))}
        </p>
        <p className="online">Online</p>
      </div>
    </div>
  );
}
