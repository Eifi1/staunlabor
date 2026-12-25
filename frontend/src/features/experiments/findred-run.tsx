/**
 * The visitor's own run on the page "The one red thing pops out": field after field, "there" or "not
 * there" by a button or a digit key, and at the end what one thing more cost him, and how sure that is.
 *
 * Apart from `findred-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The times stay
 * in the page's memory: nothing is stored and nothing is sent, and the page says so. A field waits for
 * its answer as long as the visitor likes, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { FieldView } from "./findred-views";
import {
  PRACTICE,
  REPEATS,
  SIZES,
  field,
  fit,
  session,
  type Answer,
  type Search,
  type Trial,
} from "./simulate/findred";
import { SIDE } from "./stage";

/** The colours of the other letters a run can have, by their red share, and their names in the catalogue. */
const MIXES = [
  { share: 0, key: "blue" },
  { share: 0.5, key: "half" },
  { share: 1, key: "red" },
] as const;

/** The cross before every field, ms. */
const GAP_MS = 700;
/** How long the keys stay after the last answer, ms: the finger's click must not land on what takes their place. */
const CLOSING_MS = 600;
/** A press sooner than this after the field was on its way before it, ms: it does not count as an answer. */
const ANTICIPATED_MS = 100;
/** The seed before the page's first run, and the field shown between runs. */
const FIRST_SEED = 1979;
const EXAMPLE_SEED = 1989;

/** The visitor's last run for each mix of colours, by its red share. */
export type Runs = Readonly<Record<string, readonly Answer[]>>;

interface Run {
  seed: number;
  phase: "idle" | "gap" | "field" | "closing" | "done";
  trials: Trial[];
  at: number;
  answers: Answer[];
}

const IDLE: Run = { seed: FIRST_SEED, phase: "idle", trials: [], at: 0, answers: [] };

/** The run after the visitor said `there`, `ms` after the field was on the screen; practice is not kept. */
function answered(run: Run, there: boolean, ms: number): Run {
  if (run.phase !== "field") return run;
  const trial = run.trials[run.at];
  const answer: Answer = { things: trial.things, there: trial.there, right: there === trial.there, ms };
  const at = run.at + 1;
  return {
    ...run,
    at,
    phase: at === run.trials.length ? "closing" : "gap",
    answers: run.at < PRACTICE ? run.answers : [...run.answers, answer],
  };
}

/** The run's clock: a cross before every field, the moment the field is on the screen, and the answers. */
function useRun(onDone: (answers: readonly Answer[]) => void) {
  const [run, setRun] = useState<Run>(IDLE);
  const shownAt = useRef<number | null>(null);
  const { phase, at, answers } = run;

  useEffect(() => {
    if (phase !== "gap") return;
    const wait = window.setTimeout(() => setRun((r) => (r.phase === "gap" ? { ...r, phase: "field" } : r)), GAP_MS);
    return () => window.clearTimeout(wait);
  }, [phase, at]);

  useEffect(() => {
    if (phase !== "closing") return;
    const wait = window.setTimeout(() => {
      setRun((r) => (r.phase === "closing" ? { ...r, phase: "done" } : r));
      onDone(answers);
    }, CLOSING_MS);
    return () => window.clearTimeout(wait);
  }, [phase, answers, onDone]);

  // The time counts from the frame that brings the field, not from the state's change.
  useEffect(() => {
    if (phase !== "field") return;
    const frame = window.requestAnimationFrame(() => {
      shownAt.current = performance.now();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      shownAt.current = null;
    };
  }, [phase, at]);

  const answer = useCallback((there: boolean) => {
    if (shownAt.current === null) return;
    const ms = performance.now() - shownAt.current;
    if (ms < ANTICIPATED_MS) return;
    shownAt.current = null;
    setRun((r) => answered(r, there, ms));
  }, []);

  useEffect(() => {
    if (phase !== "field") return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      // By the key's place, so that a French keyboard needs no Shift.
      const digit = /^(?:Digit|Numpad)([12])$/.exec(event.code);
      if (digit) answer(digit[1] === "1");
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [phase, answer]);

  return { run, setRun, answer };
}

/** What the reader is told: how to begin, that a run is on, or what one thing more cost, and how sure that is. */
function useStatus(phase: Run["phase"], answers: readonly Answer[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.findred.run.status.${key}`, values);
  if (phase === "idle") return s("idle");
  if (phase !== "done") return s("running");
  const line = fit(answers, true);
  if (!line) return s("few");
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const [low, high] = [line.slope_ms - 2 * line.error_ms, line.slope_ms + 2 * line.error_ms];
  const key = low > 0 ? "slower" : high < 0 ? "faster" : "unsure";
  return s(key, { ms: n(line.slope_ms), low: n(low), high: n(high) });
}

/** "There" and "not there", each with its key. A press counts as the finger comes down. */
function Answers({ disabled, onAnswer }: { disabled: boolean; onAnswer: (there: boolean) => void }) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("experiments.findred.run.answers")}
      className="grid touch-manipulation grid-cols-2 gap-2"
    >
      {[true, false].map((there, k) => (
        // Not `disabled` between two fields: a button that greys and comes back flickers, and loses the focus.
        <Button
          key={String(there)}
          variant="secondary"
          className="h-14 select-none"
          aria-disabled={disabled}
          onPointerDown={(event) => {
            if (event.button === 0) onAnswer(there);
          }}
          // A click without a pointer: Enter, Space or a screen reader's press.
          onClick={(event) => {
            if (event.detail === 0) onAnswer(there);
          }}
        >
          {`${k + 1} ${t(`experiments.findred.run.${there ? "there" : "gone"}`)}`}
        </Button>
      ))}
    </div>
  );
}

/** The other letters' colours, and how many fields. */
function Choices({
  share,
  repeats,
  onShare,
  onRepeats,
}: {
  share: number;
  repeats: number;
  onShare: (share: number) => void;
  onRepeats: (repeats: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.findred.run.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("others")}
        labelPlacement="above"
        size="sm"
        value={String(share)}
        onChange={(v: string) => onShare(Number(v))}
        options={MIXES.map((mix) => ({ value: String(mix.share), label: p(`mix.${mix.key}`) }))}
      />
      <ToggleGroup
        label={p("count")}
        labelPlacement="above"
        size="sm"
        value={String(repeats)}
        onChange={(v: string) => onRepeats(Number(v))}
        // Every size with a T and without.
        options={REPEATS.map((n) => ({ value: String(n), label: String(2 * SIZES.length * n) }))}
      />
    </div>
  );
}

/** What one thing more cost in the last run of each mix, with a T, and how sure that is. */
function Found({ runs }: { runs: Runs }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.findred.run.${key}`, values);
  const n = (ms: number) => formatNumber(ms, 0, locale);
  return (
    <Figures
      tiles={MIXES.map(({ share, key }) => {
        const answers = runs[String(share)] ?? [];
        const line = fit(answers, true);
        const wrong = answers.filter((a) => !a.right).length;
        return {
          key,
          label: p(`tile.${key}`),
          value: line?.slope_ms ?? null,
          digits: 0,
          unit: "ms",
          note:
            answers.length === 0
              ? p("not_yet")
              : p(line ? "sure" : "wrong", {
                  error: line ? n(2 * line.error_ms) : "",
                  wrong: String(wrong),
                  all: String(answers.length),
                }),
        };
      })}
    />
  );
}

/** The card with the visitor's run. `onShare` lets the model below follow the colours chosen here. */
export function FindredRun({
  search,
  runs,
  onShare,
  onRun,
}: {
  search: Search;
  runs: Runs;
  onShare: (share: number) => void;
  onRun: (share: number, answers: readonly Answer[]) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.findred.run.${key}`, values);
  const [share, setShare] = useState<number>(MIXES[0].share);
  const [repeats, setRepeats] = useState<number>(REPEATS[0]);
  const done = useCallback((answers: readonly Answer[]) => onRun(share, answers), [onRun, share]);
  const { run, setRun, answer } = useRun(done);
  const { phase, at, trials, answers } = run;
  const on = phase === "gap" || phase === "field" || phase === "closing";
  const status = useStatus(phase, answers);
  const trial = phase === "field" ? trials[at] : null;
  const things = useMemo(() => {
    if (on && !trial) return null;
    const mix = { ...search, red_share: share };
    return trial
      ? field({ ...mix, things: trial.things }, trial.there, trial.seed)
      : field({ ...mix, things: SIZES[2] }, true, EXAMPLE_SEED);
  }, [on, trial, search, share]);

  const start = () =>
    setRun((r) => ({ ...IDLE, seed: r.seed + 1, phase: "gap", trials: session(r.seed + 1, repeats) }));
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed }));
  const counted = trials.length - PRACTICE;
  const progress =
    at < PRACTICE
      ? p("practice", { n: String(at + 1), all: String(PRACTICE) })
      : p("progress", { n: String(Math.min(at - PRACTICE + 1, counted)), all: String(counted) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" variant={on ? "secondary" : "default"} onClick={on ? stop : start}>
          {p(on ? "stop" : "start")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {on ? (
            <Answers disabled={phase !== "field"} onAnswer={answer} />
          ) : (
            <Choices
              share={share}
              repeats={repeats}
              onShare={(next) => {
                setShare(next);
                stop();
                onShare(next);
              }}
              onRepeats={(next) => {
                setRepeats(next);
                stop();
              }}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FieldView things={things} at={on ? null : 0} />
            <figcaption className="text-center text-caption text-muted">{on ? progress : p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Found runs={runs} />
        </div>
      </div>
    </WidgetCard>
  );
}
