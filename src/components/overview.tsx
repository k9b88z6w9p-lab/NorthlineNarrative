import { useState, type ReactNode } from "react";

import { Decode, still } from "~/components/fx";
import { Icon } from "~/components/icons";
import { NextUp } from "~/components/next-up";
import { Ridges } from "~/components/ridges";
import { Drift, Showcase } from "~/components/showcase";
import { Accordion, Ascii, BeforeAfter, Dither, Exploded, Gooey, Liquid, Particles, Spiral } from "~/components/showpieces";
import { today } from "~/lib/demo";

function Piece({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card piece">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function Overview() {
  const [playing, setPlaying] = useState(true);
  return (
    <div className="view">
      <div className="pagehead ovhead">
        <Drift kind="band" playing={playing} />
        <div>
          <p className="eyebrow">
            <Icon name="cal" />
            <span suppressHydrationWarning>
              {today().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </span>
          </p>
          <h1>
            <Decode text="Your five tools." />
          </h1>
          <p className="sub">The examples on this page are made up.</p>
        <button type="button" className="ghost" aria-pressed={!playing} onClick={() => setPlaying(!playing)}>
          {playing ? "Pause motion" : "Play motion"}
        </button>
        </div>
        <NextUp />
      </div>
      <section>
        <h2 className="sr-only">The five tools, one at a time</h2>
        <Showcase playing={playing} linked />
      </section>
      <section className="card">
        <h2 className="sr-only">Five tools</h2>
        <Spiral playing={playing} />
      </section>
      <Piece title="Open a tool">
        <Accordion />
      </Piece>
      <Piece title="From scattered to sorted">
        <BeforeAfter />
      </Piece>
      <Piece title="What one reminder holds">
        <Exploded />
      </Piece>
      <Piece title="Run your eye over it">
        <Liquid text="Every date in view." />
      </Piece>
      <div className="duo2">
        <Piece title="Our mark">
          <Particles playing={playing} />
        </Piece>
        <Piece title="The horizon">
          <Ascii playing={playing} />
        </Piece>
        <Piece title="Clear the clutter">
          <Dither />
        </Piece>
        <Piece title="Ready when you are">
          <Gooey />
        </Piece>
      </div>
      <div
        className="hero"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || still()) return;
          const box = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--px", String((e.clientX - box.left) / box.width - 0.5));
          e.currentTarget.style.setProperty("--py", String((e.clientY - box.top) / box.height - 0.5));
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty("--px");
          e.currentTarget.style.removeProperty("--py");
        }}
      >
        <Ridges />
        <div className="herotext">
          <p className="kicker">Clarity. Commitment. Consistency.</p>
          <p className="big">
            Every obligation.
            <br />
            <em>Accounted for.</em>
          </p>
          <p>
            Set the date. Stay ahead. Own the outcome.
            <br />A clear line of sight to everything you have to do.
          </p>
        </div>
      </div>
    </div>
  );
}
