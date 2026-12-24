/**
 * The visitor's own run on the page "A gram more or less": pairs of lines one by one, the answers by a
 * button or a digit key, each next pair harder or easier by the answers before it, and at the end what
 * they say: the share noticed on short lines and on long ones.
 *
 * Apart from `weber-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The answers
 * stay in this component's memory: nothing is stored and nothing is sent, and the page says so. A pair
 * waits as long as the visitor likes, nothing is timed, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Cpu } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { IconAction } from "./play-controls";
import {
  COUNTS,
  DECIDED,
  EXHIBIT_SEED,
  LINE_SPREAD,
  LONG,
  PRACTICE,
  SHORT,
  compare,
  course,
  pair,
  stepAfter,
  take,
  type Answer,
  type Fit,
  type Found,
  type Pair,
} from "./simulate/weber";
import { SIDE } from "./stage";
import { PairView } from "./weber-views";

/** The empty card between two pairs, ms. */
const GAP_MS = 400;
/** What the card shows while no run is on: a long pair, the lower line 12 % longer. */
const EXAMPLE: Pair = { long: true, upper_longer: false, upper: 220, lower: 246.4, upper_at: 0.7, lower_at: -0.3 };

/** A run: which one it is at, whether that one is shown, and the answers so far. */
interface Run {
  seed: number;
  phase: "idle" | "gap" | "pair" | "done";
  /** Who answered: the visitor or the model. */
  by: "you" | "model";
  /** The pair being shown or up next, from 0, the practice ones counted. */
  at: number;
  /** How many of the pairs count. */
  count: number;
  /** The answers that count. */
  answers: Answer[];
}

/** Before the first run: a new one takes the next seed. */
const IDLE: Run = { seed: EXHIBIT_SEED - 1, phase: "idle", by: "you", at: 0, count: COUNTS[0], answers: [] };

/** The pair a run is at: its length from the course, its difference from the answers before it. */
function pairOf(run: Run): { shown: Pair; step: number } {
  const long = course(run.seed, run.count)[run.at];
  const step = stepAfter(run.answers, long);
  return { shown: pair(run.seed, run.at, long, step), step };
}

/** The run after the upper or the lower line was named; the practice pairs are not kept. */
function answered(run: Run, upper: boolean): Run {
  if (run.phase !== "pair") return run;
  const { shown, step } = pairOf(run);
  const answer: Answer = { long: shown.long, step, right: upper === shown.upper_longer };
  const at = run.at + 1;
  return {
    ...run,
    at,
    phase: at === PRACTICE + run.count ? "done" : "gap",
    answers: run.at < PRACTICE ? run.answers : [...run.answers, answer],
  };
}

/** The run's clock, a pair after every gap, and the answers by the digits. */
function useRun() {
  const [run, setRun] = useState<Run>(IDLE);
  const { phase, at } = run;

  useEffect(() => {
    if (phase !== "gap") return;
    const wait = window.setTimeout(() => setRun((r) => (r.phase === "gap" ? { ...r, phase: "pair" } : r)), GAP_MS);
    return () => window.clearTimeout(wait);
  }, [phase, at]);

  const answer = useCallback((upper: boolean) => setRun((r) => answered(r, upper)), []);

  // Before the pair is painted: a digit pressed the moment the lines stand there would otherwise be lost.
  useLayoutEffect(() => {
    if (phase !== "pair") return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "1" || event.key === "2") answer(event.key === "1");
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [phase, answer]);

  return { run, setRun, answer };
}

/** What the reader is told: how to begin, that a run is on, or which law the answers fit. */
function useStatus(run: Run, found: Found | null): string {
  const { t } = useTranslation();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.weber.run.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (!found) return s("running");
  const who = s(run.by);
  if (found.short.share === null || found.long.share === null) return `${who} ${s("few")}`;
  const line = Math.log(DECIDED);
  const key = found.for_share >= line ? "share" : found.for_share <= -line ? "amount" : "open";
  return `${who} ${s(key, { times: String(DECIDED) })}`;
}

/** The two answers, each with its key. */
function Answers({ disabled, onAnswer }: { disabled: boolean; onAnswer: (upper: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <div role="group" aria-label={t("experiments.weber.run.answers")} className="grid grid-cols-2 gap-2">
      {["upper", "lower"].map((which, k) => (
        // Not `disabled` between two pairs: a button that greys and comes back flickers, and loses the focus.
        <Button key={which} variant="secondary" aria-disabled={disabled} onClick={() => onAnswer(which === "upper")}>
          {`${k + 1} ${t(`experiments.weber.run.${which}`)}`}
        </Button>
      ))}
    </div>
  );
}

/** The two noticeable shares with their spans, and how the two amounts compare. */
function Result({ found }: { found: Found }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.weber.run.${key}`, values);
  const n = (share: number) => formatNumber(100 * share, 1, locale);
  const note = ({ count, right, low, high }: Fit) => {
    const hits = p("hits", { right: String(right), all: String(count) });
    if (low !== null && high !== null) return `${hits}; ${p("span", { low: n(low), high: n(high) })}`;
    if (high !== null) return `${hits}; ${p("below", { high: n(high) })}`;
    if (low !== null) return `${hits}; ${p("above", { low: n(low) })}`;
    return hits;
  };
  const { short, long } = found;
  const times = short.share !== null && long.share !== null ? (LONG * long.share) / (SHORT * short.share) : null;
  return (
    <Figures
      tiles={[
        {
          key: "short",
          label: p("short_tile"),
          value: short.share === null ? null : 100 * short.share,
          digits: 1,
          unit: "%",
          note: note(short),
        },
        {
          key: "long",
          label: p("long_tile"),
          value: long.share === null ? null : 100 * long.share,
          digits: 1,
          unit: "%",
          note: note(long),
        },
        { key: "times", label: p("times_tile"), value: times, digits: 1, unit: "×", note: p("times_note") },
      ]}
    />
  );
}

/** The card with the run: the visitor's, or the model's in the visitor's place. */
export function WeberRun() {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.weber.run.${key}`, values);
  const { run, setRun, answer } = useRun();
  const [count, setCount] = useState<number>(COUNTS[0]);
  const { phase, answers, at } = run;
  const on = phase === "gap" || phase === "pair";
  const found = useMemo(() => (phase === "done" ? compare(answers) : null), [phase, answers]);
  const status = useStatus(run, found);

  const start = () => setRun((r) => ({ ...IDLE, seed: r.seed + 1, phase: "gap", count }));
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed }));
  const model = () =>
    setRun((r) => ({
      ...IDLE,
      seed: r.seed + 1,
      phase: "done",
      by: "model",
      count,
      answers: take(LINE_SPREAD, r.seed + 1, count),
    }));

  const progress =
    at < PRACTICE
      ? p("practice", { n: String(at + 1), all: String(PRACTICE) })
      : p("progress", { n: String(at - PRACTICE + 1), all: String(run.count) });
  const shown = phase === "gap" ? null : phase === "pair" ? pairOf(run).shown : EXAMPLE;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        on ? (
          <Button size="sm" variant="secondary" onClick={stop}>
            {p("stop")}
          </Button>
        ) : (
          <>
            <Button size="sm" onClick={start}>
              {p("start")}
            </Button>
            <IconAction icon={Cpu} variant="secondary" label={p("model")} onClick={model} />
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {on ? (
            <Answers disabled={phase !== "pair"} onAnswer={answer} />
          ) : (
            <ToggleGroup
              label={p("count")}
              labelPlacement="above"
              size="sm"
              value={String(count)}
              onChange={(v: string) => {
                setCount(Number(v));
                stop();
              }}
              options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PairView shown={shown} answers={answers} count={run.count} progress={on ? progress : null} />
            {/* While a run is on, only the answers stand under the lines. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {found && <Result found={found} />}
        </div>
      </div>
    </WidgetCard>
  );
}
