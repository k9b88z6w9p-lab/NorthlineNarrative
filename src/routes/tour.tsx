import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { Accordion, Ascii, BeforeAfter, Dither, Exploded, Gooey, Liquid, Particles, Spiral } from "~/components/showpieces";

export const Route = createFileRoute("/tour")({
  head: () => ({ meta: [{ title: "Tour — Northline Narrative" }] }),
  component: Tour,
});

function Piece({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card piece">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Tour() {
  const [playing, setPlaying] = useState(true);
  return (
    <div className="view">
      <div className="pagehead">
        <div>
          <p className="eyebrow">Tour</p>
          <h1>See what Northline does.</h1>
          <p className="sub">The examples on this page are made up.</p>
        </div>
        <button type="button" className="ghost" aria-pressed={!playing} onClick={() => setPlaying(!playing)}>
          {playing ? "Pause motion" : "Play motion"}
        </button>
      </div>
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
    </div>
  );
}
