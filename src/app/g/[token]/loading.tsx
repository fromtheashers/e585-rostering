import type { CSSProperties } from "react";

/**
 * Shown the moment a tab or link is tapped, while the server builds the page. It is shaped like
 * the home page (greeting, then the roster window) so the real page lands without a jump, and it
 * fades in after a short delay, so fast loads never flash it.
 */
export default function Loading() {
  return (
    <main id="main-content" tabIndex={-1} className="shell page loading" aria-busy="true" aria-label="Loading">
      <div aria-hidden>
        <div className="bone bone-title" />
        <div className="bone bone-title second" />
        <div className="bone bone-line" />
      </div>
      <div className="stack-lg" aria-hidden>
        <div>
          <div className="bone bone-head" />
          <div className="window-frame">
            <ul className="window" style={{ "--n": 5 } as CSSProperties}>
              {[0, 1, 2, 3, 4].map((i) => (
                <li key={i}>
                  <div className="pane bone-pane">
                    <span className="bone bone-chip" />
                    <span className="bone bone-chip wide" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="bone bone-block short" />
      </div>
    </main>
  );
}
