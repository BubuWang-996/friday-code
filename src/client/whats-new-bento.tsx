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

// The crew mates the tiles show: a face from the crew's own kind, and its colour where it works.
const IVY = "v2:Ivy-7";
const RIO = "v2:Rio-3";
const KIT = "v2:Kit-5";
const mate = (seed: string) => ({ ["--mate" as string]: teamColour(seed) });

function Art({ art }: { art: BentoArt }) {
  if (art === "room")
    return (
      <>
        <div className="wnb-head">
          <span>
            <BlobFace seed={IVY} size={16} />
            Ivy<em className="on">working</em>
          </span>
          <span>
            <BlobFace seed={RIO} size={16} />
            Rio<em>idle</em>
          </span>
          <span>
            <BlobFace seed={KIT} size={16} />
            Kit<em className="ask">needs you</em>
          </span>
        </div>
        <div className="wnb-run">
          <div className="wnb-who">
            <BlobFace seed={IVY} size={16} />
            Ivy
          </div>
          <p className="wnb-bub">The pricing page is done.</p>
          <p className="wnb-bub">Want the FAQ next?</p>
        </div>
        <div className="wnb-mine">
          <p className="wnb-bub me">Yes, add the FAQ</p>
          <span>Seen by Ivy</span>
        </div>
      </>
    );
  if (art === "chrome")
    return (
      <div className="wnb-card wnb-chrome" style={mate(IVY)}>
        <div className="wnb-tabs">
          <span className="wnb-group">Launch room</span>
          <span className="wnb-tab on">Pricing</span>
          <span className="wnb-tab">Docs</span>
        </div>
        <div className="wnb-page">
          <i style={{ width: "58%" }} />
          <i style={{ width: "82%" }} />
          <i style={{ width: "70%" }} />
          <span className="wnb-ptr" style={mate(RIO)}>
            <svg width="11" height="13" viewBox="0 0 11 13" aria-hidden="true">
              <path d="M1 1l9 6.2-4 .6L4 12z" />
            </svg>
            <b>Rio</b>
          </span>
          <span className="wnb-ptr two">
            <svg width="11" height="13" viewBox="0 0 11 13" aria-hidden="true">
              <path d="M1 1l9 6.2-4 .6L4 12z" />
            </svg>
            <b>Ivy</b>
          </span>
        </div>
      </div>
    );
  if (art === "accounts")
    return (
      <div className="wnb-card wnb-rows">
        {(
          [
            ["claude", "you@work.dev", "Max", 62, "Resets 4 pm"],
            ["codex", "you@home.dev", "Plus", 24, "Resets Fri"],
          ] as const
        ).map(([tool, email, plan, left, reset]) => (
          <div key={tool} className="wnb-acct">
            <div className="wnb-acct-top">
              <EngineMark tool={tool} size={14} />
              <b>{email}</b>
              <span className="wnb-plan">{plan}</span>
            </div>
            <div className="wnb-meter">
              <i style={{ width: `${left}%` }} />
            </div>
            <div className="wnb-acct-foot">
              <span>{left}% left</span>
              <span>{reset}</span>
            </div>
          </div>
        ))}
      </div>
    );
  if (art === "handoff")
    return (
      <>
        <div className="wnb-card wnb-reply">
          <div className="wnb-who">
            <BlobFace seed={RIO} size={16} />
            Rio
          </div>
          <p>Checkout passes on Safari.</p>
          <div className="wnb-hand">
            <Icon name="arrowRight" size={11} />
            Hand to Ivy
          </div>
        </div>
        <div className="wnb-card wnb-box">
          <span className="wnb-at" style={mate(IVY)}>
            @Ivy
          </span>
          <span className="wnb-quote">Checkout passes on Safari.</span>
        </div>
      </>
    );
  return (
    <div className="wnb-card wnb-rows wnb-lines">
      <div className="wnb-line">
        <BlobFace seed={IVY} size={16} breathing />
        <span>Starting on “the FAQ”</span>
        <em>8s</em>
      </div>
      <div className="wnb-line">
        <BlobFace seed={RIO} size={16} breathing />
        <span>Going over app.ts</span>
        <em>21s</em>
      </div>
      <div className="wnb-line">
        <BlobFace seed={KIT} size={16} breathing />
        <span className="wnb-dots">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}
