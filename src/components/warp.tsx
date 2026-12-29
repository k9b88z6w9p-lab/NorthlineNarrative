/** Pressing a tool grows a silver circle from that spot, then opens the tool. */
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties, type MouseEvent, type PointerEventHandler, type ReactNode } from "react";

import { still } from "~/components/fx";
import { Icon } from "~/components/icons";

type Tool = { to: "/calendar" | "/fleet" | "/staff-documents" | "/money" | "/tasks"; name: string; icon: string };
type Jump = Tool & { x: number; y: number };
const EVENT = "nn-warp";

export function ToolLink({
  tool,
  children,
  ...rest
}: {
  tool: Tool;
  children: ReactNode;
  className?: string;
  onPointerEnter?: PointerEventHandler;
  onFocus?: () => void;
}) {
  const open = (e: MouseEvent<HTMLAnchorElement>) => {
    // New-tab clicks, and people who prefer no motion, get an ordinary link.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || still()) return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const x = e.clientX || box.left + box.width / 2;
    const y = e.clientY || box.top + box.height / 2;
    window.dispatchEvent(new CustomEvent<Jump>(EVENT, { detail: { ...tool, x, y } }));
  };
  return (
    <Link to={tool.to} onClick={open} {...rest}>
      {children}
    </Link>
  );
}

export function Warp() {
  const navigate = useNavigate();
  const [jump, setJump] = useState<Jump | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let timers: number[] = [];
    const start = (e: Event) => {
      const next = (e as CustomEvent<Jump>).detail;
      timers.forEach(clearTimeout);
      setLeaving(false);
      setJump(next);
      timers = [
        window.setTimeout(async () => {
          await navigate({ to: next.to });
          window.scrollTo(0, 0);
          setLeaving(true);
        }, 620),
        window.setTimeout(() => setJump(null), 1150),
      ];
    };
    window.addEventListener(EVENT, start);
    return () => {
      window.removeEventListener(EVENT, start);
      timers.forEach(clearTimeout);
    };
  }, [navigate]);

  if (!jump) return null;
  return (
    <div
      className={leaving ? "warp leaving" : "warp"}
      style={{ "--x": `${jump.x}px`, "--y": `${jump.y}px` } as CSSProperties}
      aria-hidden="true"
    >
      <div>
        <Icon name={jump.icon as never} />
        <p>{jump.name}</p>
      </div>
    </div>
  );
}
