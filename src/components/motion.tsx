"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

/*
 * Small motion helpers. Everything here is decoration: with reduced motion on,
 * the screen changes straight away and nothing moves.
 */

export function reducedMotion() {
  return typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Where the last tap or click landed, so a pane can fill from that spot. */
let lastTap = { x: 0, y: 0, at: -Infinity };
if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    (e) => {
      lastTap = { x: e.clientX, y: e.clientY, at: performance.now() };
    },
    { capture: true, passive: true },
  );
}

const BITS = 12;

const Scope = createContext<RefObject<boolean> | null>(null);

/**
 * Marks one roster window as settled once it has drawn. Panes that fill after that (you took a
 * role, or the page refreshed after an admin put someone on) animate; panes that were already
 * filled when the page opened just appear.
 */
export function FillScope({ children }: { children: ReactNode }) {
  const settled = useRef(false);
  useEffect(() => {
    settled.current = true;
  }, []);
  return <Scope.Provider value={settled}>{children}</Scope.Provider>;
}

/**
 * Wraps a filled pane. A pane that fills while you're looking has its colour spread out from
 * where you tapped (or from the middle), like light filling glass. With `burst`, that filled the
 * last open role, so a few shards fly out as the colour lands. The wrapper stays mounted when the
 * server's copy of the pane arrives, so a quick reply never cuts the fill short.
 */
export function Fill({ burst = false, children }: { burst?: boolean; children: ReactNode }) {
  const settled = useContext(Scope);
  const ref = useRef<HTMLSpanElement>(null);
  // Decided once, when the pane first appears.
  const [filling, setFilling] = useState(() => settled?.current === true);
  const [bursting, setBursting] = useState(() => settled?.current === true && burst);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!filling || !el) return;
    if (reducedMotion()) {
      setFilling(false);
      setBursting(false);
      return;
    }
    const r = el.getBoundingClientRect();
    const recent = performance.now() - lastTap.at < 2000;
    const inside = lastTap.x >= r.left && lastTap.x <= r.right && lastTap.y >= r.top && lastTap.y <= r.bottom;
    // A keyboard press has no tap point, so the colour starts from the middle.
    const x = recent && inside ? lastTap.x - r.left : r.width / 2;
    const y = recent && inside ? lastTap.y - r.top : r.height / 2;
    el.style.setProperty("--fx", `${x}px`);
    el.style.setProperty("--fy", `${y}px`);
    // Big enough to reach the farthest corner from the tap.
    el.style.setProperty("--fr", `${Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)) + 2}px`);
    // Only the first mount fills; later renders keep whatever the effect set.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <span
      ref={ref}
      className={filling ? "fill is-filling" : "fill"}
      onAnimationEnd={(e) => {
        if (e.animationName === "pane-fill") setFilling(false);
        if (e.animationName === "burst-bit") setBursting(false);
      }}
    >
      {children}
      {bursting ? (
        <span className="burst" aria-hidden>
          {Array.from({ length: BITS }, (_, i) => {
            const angle = (i / BITS) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
            const dist = 26 + (i % 3) * 10;
            return (
              <i
                key={i}
                style={{ "--dx": `${Math.cos(angle) * dist}px`, "--dy": `${Math.sin(angle) * dist}px` } as CSSProperties}
              />
            );
          })}
        </span>
      ) : null}
    </span>
  );
}

/**
 * A small count that changes because of something you did. The new number pushes the old one
 * out: up when it went up, down when it went down. The first paint, and reduced motion, just
 * show the number. A second change mid-push starts again from what is showing.
 */
export function PushNumber({ value }: { value: number }) {
  const [s, setS] = useState({ now: value, was: null as number | null, dir: 0, n: 0 });
  if (s.now !== value) {
    const moving = !reducedMotion() && !document.hidden;
    setS({ now: value, was: moving ? s.now : null, dir: value > s.now ? 1 : -1, n: s.n + 1 });
  }
  const style = { "--dir": s.dir } as CSSProperties;
  return (
    <span className="push num">
      {s.was !== null ? (
        <span key={`out${s.n}`} className="push-out" style={style} aria-hidden onAnimationEnd={() => setS((x) => (x.n === s.n ? { ...x, was: null } : x))}>
          {s.was}
        </span>
      ) : null}
      <span key={`in${s.n}`} className={s.was !== null ? "push-in" : undefined} style={style}>
        {s.now}
      </span>
    </span>
  );
}
