/**
 * The visitor's own test on the page "The word helps its letter": four letters flash up and are masked at once, as a word, as
 * its letters shuffled or as one letter among signs, and he says which of two letters stood in one place. Both would make a
 * word, so knowing the language does not give the answer away.
 *
 * Apart from `wholewords-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The answers stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so. Nothing flashes before he starts, every
 * flash waits for his answer to the last (some two seconds apart), and Stop ends the run at any moment. A flash the screen
 * held too long is not counted.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { IconAction } from "./play-controls";
import { span } from "./simulate/attentionblink";
import { FIRST_SHOW_MS, KINDS, TRIALS, nextShowMs, session, type Kind, type Trial } from "./simulate/wholewords";
import { SIDE } from "./stage";
import { TrialView, type Face, type Tally } from "./wholewords-views";
import { made, type Ready } from "./wholewords-words";

/** The first run's seed, the year of Cattell's paper; every run takes the next one. */
const FIRST_SEED = 1886;
/** The cross before a flash, the mask after it, and how long the answer stands, ms. */
const LEAD_MS = 700;
const MASK_MS = 300;
const TOLD_MS = 1100;
/** A frame this much too early counts as on time; a flash this much too long is not counted (a frame and a half at 60 Hz). */
const EARLY_MS = 4;
const LATE_MS = 25;

interface Answer {
  kind: Kind;
  right: boolean;
}

/** A run: its flashes, which one it is at, how long that one stands, and the last answer. `answers` are those of all runs
 *  since the last wiping, `runs` how many were begun. */
interface Run {
  phase: "idle" | "lead" | "flash" | "mask" | "ask" | "told";
  trials: readonly Trial[];
  at: number;
  runs: number;
  show_ms: number;
  late: boolean;
  right: boolean;
  answers: readonly Answer[];
}

const IDLE: Run = {
  phase: "idle",
  trials: [],
  at: 0,
  runs: 0,
  show_ms: FIRST_SHOW_MS,
  late: false,
  right: false,
  answers: [],
};

/** The run after a phase that ends by the clock. */
function onward(run: Run): Run {
  if (run.phase === "lead") return { ...run, phase: "flash", late: false };
  if (run.phase === "mask") return { ...run, phase: run.late ? "told" : "ask" };
  const at = run.at + 1;
  return at < run.trials.length ? { ...run, phase: "lead", at } : { ...run, phase: "idle", trials: [], at: 0 };
}

/** The run with `letter` named for the flash `ready`. */
function answered(run: Run, letter: string, ready: Ready): Run {
  if (run.phase !== "ask") return run;
  const right = letter === ready.right;
  const answer = { kind: run.trials[run.at].kind, right };
  return {
    ...run,
    phase: "told",
    right,
    show_ms: nextShowMs(run.show_ms, right),
    answers: [...run.answers, answer],
  };
}

/** The run's clock: timeouts for the cross, the mask and the answer, frames for the flash itself. */
function useRun() {
  const [run, setRun] = useState<Run>(IDLE);
  const { phase, at, show_ms } = run;

  useEffect(() => {
    if (phase !== "lead" && phase !== "mask" && phase !== "told") return;
    const wait = { lead: LEAD_MS, mask: MASK_MS, told: TOLD_MS }[phase];
    const over = window.setTimeout(() => setRun((r) => (r.phase === phase ? onward(r) : r)), wait);
    return () => window.clearTimeout(over);
  }, [phase, at]);

  useEffect(() => {
    if (phase !== "flash") return;
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const stood = now - start;
      if (stood < show_ms - EARLY_MS) {
        frame = window.requestAnimationFrame(step);
        return;
      }
      setRun((r) => (r.phase === "flash" ? { ...r, phase: "mask", late: stood > show_ms + LATE_MS } : r));
    };
    let frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [phase, at, show_ms]);

  return { run, setRun };
}

/** What the card shows at this moment of the run. */
function faceOf(run: Run, ready: Ready | null): Face {
  if (!ready || run.phase === "lead") return { kind: "cross" };
  if (run.phase === "mask") return { kind: "mask" };
  if (run.phase === "ask") return { kind: "ask", place: ready.place };
  return { kind: "text", text: ready.shown, marked: run.phase === "told" ? ready.place : null };
}

const tallyOf = (answers: readonly Answer[]): Tally[] =>
  KINDS.map((kind) => {
    const own = answers.filter((answer) => answer.kind === kind);
    return { kind, shown: own.length, right: own.filter((answer) => answer.right).length };
  });

/** What the answers say of a letter in a word against one alone, and whether chance could do it too. */
function verdictOf([word, , alone]: readonly Tally[]): "few" | "clear" | "reversed" | "open" {
  if (Math.min(word.shown, alone.shown) < TRIALS / KINDS.length) return "few";
  const [wordLow, wordHigh] = span(word.right, word.shown);
  const [aloneLow, aloneHigh] = span(alone.right, alone.shown);
  if (aloneHigh < wordLow) return "clear";
  return wordHigh < aloneLow ? "reversed" : "open";
}

/** What the reader is told: how to begin, what to do now, or what his answers say so far. */
function useStatus(run: Run, ready: Ready | null, tallies: readonly Tally[]): string {
  const { t } = useTranslation();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.wholewords.run.status.${key}`, values);
  if (run.phase === "told" && ready) {
    if (run.late) return s("late");
    return s(run.right ? "right" : "wrong", { letter: ready.right, text: ready.shown });
  }
  if (run.phase === "ask") return s("ask");
  if (run.phase !== "idle") return s("look");
  if (run.answers.length === 0) return s("idle");
  const verdict = verdictOf(tallies);
  if (verdict === "few") return s("few");
  const [word, , alone] = tallies;
  const found = s("found", {
    word: String(word.right),
    word_all: String(word.shown),
    alone: String(alone.right),
    alone_all: String(alone.shown),
  });
  return `${found} ${s(verdict)}`;
}

/** The two letters offered. Not `disabled` while a flash is on its way: buttons that grey and come back flicker. */
function Offer({
  ready,
  asked,
  shown,
  onName,
}: {
  ready: Ready;
  asked: boolean;
  /** Whether the letters are there: with the question and after it, or they would tell beforehand what to look for. */
  shown: boolean;
  onName: (letter: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("experiments.wholewords.run.offer")}
      className="grid touch-manipulation grid-cols-2 gap-2"
    >
      {ready.offered.map((letter, k) => (
        <Button
          key={k}
          variant="secondary"
          className="h-12 px-0 text-lg select-none"
          aria-disabled={!asked}
          aria-label={shown ? undefined : t(`experiments.wholewords.run.offer_${k === 0 ? "first" : "second"}`)}
          onClick={() => onName(letter)}
        >
          {shown ? letter : "·"}
        </Button>
      ))}
    </div>
  );
}

/** The card with the visitor's test. */
export function WholewordsRun() {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.wholewords.run.${key}`, values);
  const { run, setRun } = useRun();
  const { phase, trials, at, answers } = run;
  const on = phase !== "idle";
  const ready = useMemo(() => (trials.length > 0 ? made(trials[at], locale) : null), [trials, at, locale]);
  const tallies = useMemo(() => tallyOf(answers), [answers]);
  const status = useStatus(run, ready, tallies);
  const name = useCallback(
    (letter: string) => setRun((r) => (ready ? answered(r, letter, ready) : r)),
    [ready, setRun],
  );

  const start = () =>
    setRun((r) => ({ ...r, phase: "lead", trials: session(FIRST_SEED + r.runs, r.runs), at: 0, runs: r.runs + 1 }));
  // What was answered stays; the flash under way is dropped.
  const stop = () => setRun((r) => ({ ...r, phase: "idle", trials: [], at: 0 }));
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
            {answers.length > 0 && (
              <IconAction
                icon={Eraser}
                variant="secondary"
                label={p("wipe")}
                onClick={() => setRun((r) => ({ ...IDLE, runs: r.runs }))}
              />
            )}
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {ready && (
            <Offer ready={ready} asked={phase === "ask"} shown={phase === "ask" || phase === "told"} onName={name} />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TrialView
              face={faceOf(run, ready)}
              progress={on ? p("progress", { n: String(at + 1), all: String(trials.length) }) : null}
              tallies={tallies}
            />
            {/* While a run is on, only the two letters stand under the card. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {answers.length > 0 && !on && (
            <p className="text-sm text-muted">{p("length", { ms: formatNumber(run.show_ms, 0, locale) })}</p>
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
