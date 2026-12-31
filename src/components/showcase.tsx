/** Scroll through the five tools: a big word, a chrome object in front of it, and drifting pieces. */
import { useEffect, useRef, useState } from "react";

import { still } from "~/components/fx";
import { Icon } from "~/components/icons";
import { ToolLink } from "~/components/warp";
import { useWorkspace } from "~/components/workspace";

export const CHAPTERS = [
  { word: "Dates", name: "Obligation calendar", to: "/calendar", icon: "cal", text: "Every date you have committed to, in one list and on one calendar." },
  { word: "Fleet", name: "Fleet", to: "/fleet", icon: "truck", text: "Licence discs, roadworthy tests, services and permits for your vehicles." },
  { word: "Papers", name: "Staff documents", to: "/staff-documents", icon: "doc", text: "Permits, certificates, contracts and leave dates." },
  { word: "Money", name: "Money", to: "/money", icon: "money", text: "Invoices, bills, income and expenses, with totals in rand." },
  { word: "Tasks", name: "Team tasks", to: "/tasks", icon: "layers", text: "Who must do what, and by when." },
] as const;

type Scene = ReturnType<typeof import("./scene").createScene>;

/** Runs a three.js scene on a canvas while it is on screen. Returns false if 3D is not available. */
function useScene(kind: "stage" | "drift" | "band", playing: boolean, track?: () => { index: number; local: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef(playing);
  live.current = playing;
  const [failed, setFailed] = useState(false);
  // Building the 3D stalls the page, so it waits until the logo reveal is over.
  const { reveal } = useWorkspace();

  useEffect(() => {
    if (reveal) return;
    const el = canvas.current!;
    let scene: Scene | undefined;
    let raf = 0;
    let gone = false;
    let visible = false;
    let time = 0;
    let before = 0;
    const pointer = { x: 0, y: 0 };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX / window.innerWidth - 0.5;
      pointer.y = e.clientY / window.innerHeight - 0.5;
    };
    const tick = (now: number) => {
      const frozen = still() || !live.current;
      if (!frozen) time += Math.min(0.05, (now - before) / 1000);
      before = now;
      scene!.draw(time, track?.() ?? { index: 0, local: 0 }, frozen ? { x: 0, y: 0 } : pointer, frozen);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && scene && !raf) raf = requestAnimationFrame(tick);
    });
    const size = new ResizeObserver(() => scene?.resize());
    import("./scene")
      .then(({ createScene }) => {
        if (gone) return;
        scene = createScene(el, kind);
        scene.resize();
        watch.observe(el);
        size.observe(el);
        window.addEventListener("pointermove", move);
      })
      .catch(() => setFailed(true));
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      watch.disconnect();
      size.disconnect();
      window.removeEventListener("pointermove", move);
      scene?.dispose();
    };
    // The scene is built once; `track` only reads refs.
  }, [reveal]);

  return { canvas, failed };
}

/** Chrome pieces drifting behind the front page headline. */
export function Drift({ playing, kind = "drift" }: { playing: boolean; kind?: "drift" | "band" }) {
  const { canvas } = useScene(kind, playing);
  return <canvas ref={canvas} className="drift" aria-hidden="true" />;
}

/** `linked` makes each scene open its tool; signed-out visitors have nowhere to go yet. */
export function Showcase({ playing, linked = false }: { playing: boolean; linked?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const track = () => {
    // The page can change between frames, taking the element with it.
    const box = root.current?.getBoundingClientRect();
    if (!box) return { index: 0, local: 0 };
    const step = box.height / CHAPTERS.length;
    const at = Math.min(CHAPTERS.length - 0.001, Math.max(0, (window.innerHeight * 0.5 - box.top) / step));
    return { index: Math.floor(at), local: at % 1 };
  };
  const { canvas, failed } = useScene("stage", playing, track);

  useEffect(() => {
    const onScroll = () => setActive(track().index);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const current = CHAPTERS[active];
  return (
    <div className="show" ref={root}>
      <div className="showstage" aria-hidden="true">
        {/* A new key replays the wipe each time the chapter changes. */}
        <div key={active} className={`showbg tone${active}`} />
        <p key={current.word} className="giant">
          {current.word}
        </p>
        <canvas ref={canvas} />
        {failed && (
          <span className="flat">
            <Icon name={current.icon} />
          </span>
        )}
        <ol className="dots">
          {CHAPTERS.map((c, i) => (
            <li key={c.name} className={i === active ? "on" : undefined} />
          ))}
        </ol>
      </div>
      <div className="chapters">
        {CHAPTERS.map((c) => (
          <article key={c.name}>
            {linked && (
              <ToolLink tool={c} className="hit">
                <span className="sr-only">Open {c.name}</span>
              </ToolLink>
            )}
            <div>
              <h3>{c.name}</h3>
              <p>{c.text}</p>
              {linked && (
                <span className="openit" aria-hidden="true">
                  Open {c.name}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
