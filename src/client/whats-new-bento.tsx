import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { EngineMark } from "./BrandMarks.js";
import { FridayMark, Icon } from "./icons.js";
import { openOutside } from "./openOutside.js";
import { BlobFace } from "./teammate-face.js";
import { teamColour } from "./teammate-block.js";
import { REPO_URL, WHATS_NEW, notesUrl, type BentoArt } from "./whats-new.js";
import "./whats-new-bento.css";

/**
 * What's new as the release's own bento (Arun, 2026-12-01, of the v0.4.9 cover: "instead of the whats new modal thing we should
 * have this appear with our own modal design for it"). The kit dialog's frame, close and foot (whats-new.css); inside, a headline
 * tile with what else came, then the release's tiles, each a small piece of the app over one title line and one description line,
 * the same in every tile. Loaded only when the sheet opens (WhatsNew.tsx).
 */
export function BentoSheet({ onClose }: { onClose: () => void }) {
  const got = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    got.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const { version, summary, bento } = WHATS_NEW;
  if (!bento) return null;
  return createPortal(
    <div className="overlay wn-overlay wnb-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="wn wnb" role="dialog" aria-modal="true" aria-label={`What's new in Friday ${version}`}>
        <div className="wnb-grid">
          <div className="wnb-hero">
            <div className="wnb-brand">
              <FridayMark size={22} />
              Friday
            </div>
            <span className="wnb-ver">
              <i aria-hidden="true" />
              New in {version}
            </span>
            <h2>{bento.headline}</h2>
            <p className="wnb-sub">{summary}</p>
            {bento.also.length > 0 && (
              <div className="wnb-also">
                <h3>Also new</h3>
                <ul>
                  {bento.also.map((a) => (
                    <li key={a}>
                      <span className="wnb-tick" aria-hidden="true">
                        <Icon name="check" size={10} />
                      </span>
                      {a}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {bento.tiles.map((t, i) => (
            <div key={t.art} className={`wnb-tile${i === 0 ? " wide" : ""}`} style={{ animationDelay: `${60 + i * 45}ms` }}>
              <div className="wnb-stage" aria-hidden="true">
                <Art art={t.art} />
              </div>
              <div className="wnb-cap">
                <b>{t.title}</b>
                <span>{t.line}</span>
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="wn-x wnb-x" aria-label="Close" onClick={onClose}>
          <Icon name="x" size={14} />
        </button>
        <footer className="wn-foot">
          <button type="button" className="wn-notes" onClick={() => openOutside(notesUrl(version))}>
            Read the full notes
            <Icon name="arrowUpRight" size={13} />
          </button>
          <button type="button" className="wn-notes wn-star" onClick={() => openOutside(REPO_URL)}>
            <Icon name="star" size={13} />
            Star on GitHub
          </button>
          <button ref={got} type="button" className="btn small primary wn-got" onClick={onClose}>
            Got it
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}

// The two crew mates the tiles show: a face from the crew's own kind, and its colour where it writes.
const IVY = "v2:Ivy-7";
const RIO = "v2:Rio-3";

function Art({ art }: { art: BentoArt }) {
  if (art === "takes") return <Takes />;
  if (art === "artifact")
    return (
      <div className="wnb-card wnb-doc" style={{ ["--mate" as string]: teamColour(IVY) }}>
        <b>Launch plan</b>
        <p>
          Beta goes to the waitlist Monday. <mark>Pricing starts at $15 a seat</mark>
          <span className="wnb-caret">
            <span className="wnb-flag">Ivy</span>
          </span>
        </p>
        <p className="wnb-later">Launch post Tuesday at 9.</p>
      </div>
    );
  if (art === "sandbox")
    return (
      <div className="wnb-card wnb-rows">
        <div className="wnb-row">
          <Icon name="folder" size={14} />
          storefront<span className="wnb-r">main</span>
        </div>
        <div className="wnb-row on">
          <Icon name="box" size={14} />
          Docker sandbox
          <span className="wnb-r">
            <EngineMark tool="codex" size={13} />
          </span>
        </div>
        <div className="wnb-row">
          <Icon name="globe" size={14} />
          Internet access<span className="wnb-switch" />
        </div>
      </div>
    );
  if (art === "wakes")
    return (
      <>
        <div className="wnb-wk">
          <span className="wnb-dot" />
          Woke on · New issue #214
        </div>
        <div className="wnb-card wnb-reply">
          <div className="wnb-who">
            <BlobFace seed={RIO} size={18} />
            Rio
          </div>
          <p>Checkout fails on Safari. Looking into it.</p>
        </div>
        <div className="wnb-wk dim">
          <span className="wnb-dot" />
          Woke on · A price changed
        </div>
      </>
    );
  return (
    <>
      <div className="wnb-card wnb-code">
        <span className="wnb-k">return</span> <span className="wnb-f">sumCart</span>(items)
      </div>
      <div className="wnb-card wnb-def">
        <b>sumCart</b>
        <div>
          <span>Defined in</span>
          <span>cart.ts:42</span>
        </div>
        <div>
          <span>Used in</span>
          <span>3 places</span>
        </div>
      </div>
    </>
  );
}

// Three takes on a page, as a coding tool shows them in the chat (gen-ui-visual.tsx): the pages are pictures, so they keep their
// own colours in either theme; the pick is marked in ink.
function Takes() {
  const page = (kind: "a" | "b" | "c", hi: number) => (
    <div className={`wnb-pg ${kind}`}>
      <div className="wnb-nav">
        <b />
        <i />
        <i />
      </div>
      <div className="wnb-h" />
      <div className="wnb-plans">
        {[0, 1, 2].map((n) => (
          <i key={n} className={n === hi ? "hi" : undefined} />
        ))}
      </div>
    </div>
  );
  return (
    <>
      <div className="wnb-who">
        <EngineMark tool="claude" size={14} />
        Claude Code<span>Three takes on the pricing page</span>
      </div>
      <div className="wnb-takes">
        <div className="wnb-card wnb-take">
          {page("a", 1)}
          <div className="wnb-tl">
            A<span>Classic</span>
          </div>
        </div>
        <div className="wnb-card wnb-take rec">
          {page("b", 1)}
          <div className="wnb-tl">
            B<span>Warm</span>
            <span className="wnb-use">Use B</span>
          </div>
        </div>
        <div className="wnb-card wnb-take">
          {page("c", 2)}
          <div className="wnb-tl">
            C<span>Dark</span>
          </div>
        </div>
      </div>
    </>
  );
}
