import { lazy, Suspense, useMemo, useState } from "react";
import type { ArtifactNote, ArtifactSummary } from "../artifacts.js";
import { columnType, tableOf } from "../artifact-model.js";
import { artifactsOfReply, refIs } from "../artifact-presence.js";
import { draws } from "../live-draft.js";
import type { SessionEvent, ToolCall } from "../types.js";
import { ANSWER } from "./AnswerParts.js";
import { actOnArtifact, artifactTick, kindLabel, showArtifact, useArtifact, useArtifactList } from "./artifacts-client.js";
import { MessageResponse } from "./components/ai-elements/message.js";
import { Icon, type IconName } from "./icons.js";
import { MenuButton } from "./ui.js";
import { useLaneStream } from "./useSession.js";
import { colourOf, nameOf, tintOf } from "./work-kit.js";
import "./work-embeds.css";

const ChartSvg = lazy(() => import("./work-table.js").then((m) => ({ default: m.ChartSvg })));
const LiveMaking = lazy(() => import("./work-live.js").then((m) => ({ default: m.LiveMaking })));
const LiveChange = lazy(() => import("./work-live.js").then((m) => ({ default: m.LiveChange })));

/**
 * An artifact shown in the chat, in the reply that made or changed it (Arun, 2026-11-30: "these crew mates can also display some of
 * these artifact components within chat as well"): a Table's rows with the question waiting on the person answered on the card,
 * an email ready to Send, a chart, a Doc's changes with Keep or Undo, a poll answered in place, a Board's columns, and one being
 * written filling in as the mate types. Open takes it to Work. A page, a canvas or a table being made or changed is drawn as the
 * thing itself while the mate writes it (work-live.tsx), not as its code.
 */
export function ArtifactCards({ sid, invite, events, calls, failed, lane }: { sid: string; invite: string; events: SessionEvent[]; calls: readonly ToolCall[]; failed: (id: string) => boolean; lane: string }) {
  const touched = artifactsOfReply(calls, failed);
  const list = useArtifactList(sid, invite, events, touched.length > 0);
  if (!touched.length || !list) return null;
  const cards = touched.flatMap((t) => {
    const a = list.find((x) => refIs(t.ref, x));
    return a ? [{ a, act: t.act }] : [];
  });
  if (!cards.length) return null;
  return (
    <div className="art-embeds" role="list" aria-label="What it made">
      {cards.slice(0, 3).map(({ a, act }) => (
        <Embed key={a.id} s={a} act={act} sid={sid} invite={invite} events={events} lane={lane} />
      ))}
    </div>
  );
}

function Embed({ s, act, sid, invite, events, lane }: { s: ArtifactSummary; act: "make" | "edit" | "note"; sid: string; invite: string; events: SessionEvent[]; lane: string }) {
  const tick = useMemo(() => artifactTick(events), [events, events.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const { artifact: a, reload } = useArtifact(sid, invite, s.id, tick + s.version);
  const stream = useLaneStream(sid, lane, 120);
  const draft = stream?.art && refIs(stream.art.ref, s) ? stream.art : null;
  const [said, setSaid] = useState("");
  const open = () => showArtifact(sid, s.id);
  // One request at a time from the card: a double press doesn't send, answer or ask twice.
  const [busy, setBusy] = useState(false);
  const doAct = async (what: Parameters<typeof actOnArtifact>[3], body: Parameters<typeof actOnArtifact>[4] = {}) => {
    if (busy) return false;
    setBusy(true);
    const r = await actOnArtifact(sid, invite, s.id, what, body).finally(() => setBusy(false));
    if (!r.ok) return (setSaid(r.error), false);
    setSaid("");
    reload();
    return true;
  };
  const mine = a?.changes.filter((c) => c.lane === lane) ?? [];
  const question = a?.notes.filter((n) => n.lane === lane && (n.kind === "question" || /\?\s*$/.test(n.text)) && !(n.replies ?? []).length).at(-1);
  const meta = s.meta ?? {};
  const head = (
    <div className="emb-head">
      <b>{s.title}</b>
      <span className="art-chip">{kindLabel(s)}</span>
      {draft ? (
        <span className="art-badge blue live">{nameOf(lane)} is writing</span>
      ) : act === "edit" && mine.length ? (
        <span className="emb-sub">
          {mine.length} change{mine.length === 1 ? "" : "s"} by {nameOf(lane, mine[0]!.name)}
        </span>
      ) : s.kind === "table" ? (
        <span className="emb-sub">{tableOf(s.head).rows.length} rows</span>
      ) : null}
      <span className="art-sp" />
      {meta.format === "email" && !draft && <span className={`art-badge ${meta.email?.sendAt ? "amber" : "green"}`}>{meta.email?.sendAt ? `Sends ${new Date(meta.email.sendAt).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}` : "Ready for review"}</span>}
      <button type="button" className="emb-open" onClick={open}>
        Open
      </button>
    </div>
  );
  let body: React.ReactNode = null;
  let foot: React.ReactNode = null;
  // A page, a canvas or a table being made or changed: drawn as the thing itself, small (work-live.tsx).
  const drawn = !!draft && ((draft.act === "make" && s.kind !== "doc") || (draft.act === "edit" && (s.kind === "app" || s.kind === "canvas") && draws(draft)));
  if (draft && drawn) {
    body = (
      <Suspense fallback={<div className="wl is-card" aria-busy="true" />}>
        {draft.act === "make" ? <LiveMaking lane={lane} draft={{ ...draft, kind: draft.kind ?? s.kind }} size="card" /> : <LiveChange lane={lane} draft={draft} kind={s.kind} body={a?.body ?? s.head} size="card" />}
      </Suspense>
    );
  } else if (draft && draft.typing !== undefined && (draft.act === "make" || !draft.find)) {
    body = (
      <div className="emb-doc is-live" style={{ ["--who" as string]: colourOf(lane) }}>
        <MessageResponse {...ANSWER}>{(draft.typing || " ").slice(-1400)}</MessageResponse>
        <i className="art-caret" />
      </div>
    );
  } else if (act === "edit" && mine.length && a && s.kind === "doc") {
    body = (
      <div className="emb-diff">
        {mine.slice(-3).map((c) => (
          <div key={c.id}>
            {c.before && (
              <p className="d-del">
                <span>−</span>
                <del>{c.before.slice(0, 160)}</del>
              </p>
            )}
            {c.after && (
              <p className="d-ins">
                <span>+</span>
                <ins>{c.after.slice(0, 160)}</ins>
              </p>
            )}
          </div>
        ))}
      </div>
    );
    foot = (
      <div className="emb-foot">
        <span className="emb-sub">Version {a.version}</span>
        <span className="art-sp" />
        <button type="button" className="btn small ghost" onClick={() => void Promise.all(mine.map((c) => doAct("undo", { change: c.id })))}>
          Undo
        </button>
        <button type="button" className="btn small primary" onClick={() => void Promise.all(mine.map((c) => doAct("keep", { change: c.id })))}>
          Keep
        </button>
      </div>
    );
  } else if (s.kind === "table") {
    const t = tableOf(a?.body ?? s.head);
    const types = t.cols.map((c, j) => columnType(c, t.rows.map((r) => r[j] ?? ""), meta.types));
    if (meta.view === "chart") {
      const num = (k: number) => types[k] === "number" || types[k] === "money" || types[k] === "percent";
      const x = meta.chart?.x ? Math.max(0, t.cols.indexOf(meta.chart.x)) : Math.max(0, types.findIndex((_, k) => !num(k)));
      const ys = (meta.chart?.y ?? []).map((c) => t.cols.indexOf(c)).filter((k) => k >= 0);
      const yy = ys.length ? ys : t.cols.map((_, k) => k).filter((k) => k !== x && num(k)).slice(0, 2);
      body = (
        <Suspense fallback={<div className="emb-chart-wait" />}>
          <div className="emb-chart">
            <ChartSvg t={t} types={types} x={x} ys={yy} type={meta.chart?.type ?? (types[x] === "date" ? "line" : "bar")} height={170} />
          </div>
        </Suspense>
      );
    } else if (meta.view === "board") {
      const g = Math.max(1, t.cols.findIndex((c) => c === meta.groupBy) >= 0 ? t.cols.findIndex((c) => c === meta.groupBy) : types.findIndex((x, k) => x === "status" && k > 0));
      const groups = [...new Set(t.rows.map((r) => r[g] ?? ""))].slice(0, 3);
      const who = types.findIndex((x) => x === "person");
      body = (
        <div className="emb-board">
          {groups.map((grp) => (
            <div key={grp} className="emb-board-col">
              <span>{grp || "—"}</span>
              {t.rows
                .filter((r) => (r[g] ?? "") === grp)
                .slice(0, 2)
                .map((r, i) => (
                  <div key={i} className="emb-board-card">
                    <b>{r[0]}</b>
                    {who >= 0 && r[who] && <small>{r[who]}</small>}
                  </div>
                ))}
            </div>
          ))}
        </div>
      );
    } else {
      const choices = question ? choicesIn(question) : [];
      const cell = question ? cellOf(t, question) : null;
      body = (
        <table className="emb-table">
          <thead>
            <tr>
              {t.cols.slice(0, 5).map((c, k) => (
                <th key={k} className={`is-${types[k]}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.slice(0, 5).map((r, i) => (
              <tr key={i}>
                {r.slice(0, 5).map((c, k) => (
                  <td key={k} className={`is-${types[k]}${cell && cell[0] === i && cell[1] === k ? " is-asked" : ""}`}>
                    {cell && cell[0] === i && cell[1] === k ? `${choices.join(" or ")}?` : types[k] === "status" && c ? <span className={`art-tint ${tintOf(c)}`}>{c}</span> : c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
      if (question)
        foot = (
          <div className="emb-foot">
            <span className="art-badge amber">Waiting on you</span>
            <span className="emb-q">{question.text.slice(0, 80)}</span>
            <span className="art-sp" />
            {choices.map((c, k) => (
              <button key={c} type="button" className={`btn small${k === choices.length - 1 ? " primary" : ""}`} onClick={() => void answerQ(question, c)}>
                {c}
              </button>
            ))}
          </div>
        );
    }
  } else if (s.kind === "doc" && meta.format === "email") {
    const e = meta.email ?? {};
    body = (
      <div className="emb-mail">
        {e.subject && <b>{e.subject}</b>}
        {e.to && (
          <span className="emb-sub">
            To <b>{e.to}</b>
          </span>
        )}
        <p>{s.head.replace(/[#*_>`]/g, "").replace(/\s+/g, " ").slice(0, 220)}…</p>
      </div>
    );
    foot = (
      <div className="emb-foot">
        <span className="emb-sub">{e.sendAt ? "Goes at that time, with your OK" : `Sent only when you press Send`}</span>
        <span className="art-sp" />
        <button type="button" className="btn small ghost" onClick={open}>
          Edit
        </button>
        <MenuButton
          className="btn small"
          label="Schedule"
          text="Schedule"
          above
          end
          width={190}
          items={() => [
            { label: "Tomorrow, 9:00", icon: "clock" as IconName, onSelect: () => void sched(1) },
            { label: "Monday, 9:00", icon: "clock" as IconName, onSelect: () => void sched(((8 - new Date().getDay()) % 7) || 7) },
          ]}
        />
        <button type="button" className="btn small primary" disabled={busy} onClick={() => void sendIt()}>
          Send
        </button>
      </div>
    );
  } else if (s.kind === "doc") {
    body = (
      <div className="emb-doc">
        <MessageResponse {...ANSWER}>{s.head.slice(0, 700)}</MessageResponse>
      </div>
    );
  } else {
    body = (
      <button type="button" className="emb-thumb" onClick={open} aria-label={`Open ${s.title}`}>
        <Icon name={s.kind === "app" ? "webBrowser" : "diagram"} size={16} />
        <span>{s.excerpt || (s.kind === "app" ? "A working page" : "A canvas")}</span>
      </button>
    );
  }
  async function answerQ(n: ArtifactNote, c: string) {
    const ok = await doAct("reply", { note: n.id, text: c });
    if (ok) await actOnArtifact(sid, invite, s.id, "ask", { lane: n.lane, quote: n.quote ?? "", text: `About your question "${n.text.slice(0, 160)}": ${c}.` });
  }
  async function sched(days: number) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(9, 0, 0, 0);
    if (await doAct("meta", { meta: { email: { sendAt: d.toISOString() } } }))
      await actOnArtifact(sid, invite, s.id, "ask", { lane, text: `Schedule it to go ${d.toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}, exactly as written in Work then. You have my OK for that time.`, keep: true });
  }
  async function sendIt() {
    if (busy) return;
    setBusy(true);
    const r = await actOnArtifact(sid, invite, s.id, "ask", { lane, text: `Send it now, exactly as it is written in Work${meta.email?.to ? `, to ${meta.email.to}` : ""}. I've read it: you have my OK to send this one.`, keep: true });
    setSaid(r.ok ? `Asked ${nameOf(lane)} to send it` : r.error);
    // Kept down a moment after asking, so a second press can't ask again at once.
    setTimeout(() => setBusy(false), 1500);
  }
  return (
    <div className={`art-embed k-${s.kind}${draft ? " is-live" : ""}`} role="listitem" style={draft ? { ["--who" as string]: colourOf(lane) } : undefined}>
      {head}
      {body}
      {foot}
      {said && <p className="emb-said">{said}</p>}
    </div>
  );
}

/** "Team at $15 or $19?": its choices. */
function choicesIn(n: ArtifactNote): string[] {
  const m = /([^\s?]+(?:\s[^\s?]+)?)\s+or\s+([^\s?]+(?:\s[^\s?]+)?)\?\s*$/i.exec(n.text.trim());
  if (!m) return [];
  const a = m[1]!.split(/\s/).pop()!;
  const b = m[2]!.split(/\s/)[0]!;
  return a.length <= 16 && b.length <= 16 ? [a, b] : [];
}

/** The cell a question is about: its quote, found in the table. */
function cellOf(t: { cols: string[]; rows: string[][] }, n: ArtifactNote): [number, number] | null {
  const q = (n.quote ?? "").trim();
  if (!q) return null;
  for (const [i, r] of t.rows.entries()) {
    const k = r.findIndex((c) => c.trim() === q);
    if (k >= 0) return [i, k];
  }
  return null;
}
