/**
 * The visitor's own run on the page on turning in the head: two drawings at a time, "same" or "mirrored" by a button or
 * a digit key, and at the end the times over the angle with the line through them and how sure it is.
 *
 * Apart from `mentalrotation-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The times stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so. A pair waits for its answer as long
 * as the visitor likes, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { PairView, RunChart } from "./mentalrotation-views";
import { PRACTICE, REPEATS, fit, session, type Answer, type Line, type Trial } from "./simulate/mentalrotation";
import { SIDE } from "./stage";

/** The empty discs between two pairs, ms. */
const GAP_MS = 600;
/** The first run's draws: the year of Shepard and Metzler's paper. */
const FIRST_SEED = 1971;
/** Four angles, the same and mirrored: so many pairs come of one repeat. */
const KINDS = 8;
/** What the discs show while no run is on. */
const EXAMPLE: Trial = { shape: 0, mirrored: false, angle_deg: 60, yaw_deg: 45 };

/** A run: its pairs, which one it is at, whether that one is shown, and the counted answers so far. */
interface Run {
  seed: number;
  phase: "idle" | "gap" | "pair" | "done";
  trials: Trial[];
  at: number;
  answers: Answer[];
  mark: "right" | "wrong" | null;
}

/** Before the first run: a new one takes the next seed. */
const IDLE: Run = { seed: FIRST_SEED - 1, phase: "idle", trials: [], at: 0, answers: [], mark: null };

/** The run after the visitor said `mirrored` or not, `ms` after the pair appeared; practice pairs are not kept. */
function answered(run: Run, mirrored: boolean, ms: number): Run {
  if (run.phase !== "pair") return run;
  const trial = run.trials[run.at];
  const right = mirrored === trial.mirrored;
  const answer: Answer = { angle_deg: trial.angle_deg, mirrored: trial.mirrored, right, seconds: ms / 1000 };
  const at = run.at + 1;
  return {
    ...run,
    at,
    phase: at === run.trials.length ? "done" : "gap",
    mark: right ? "right" : "wrong",
    answers: run.at < PRACTICE ? run.answers : [...run.answers, answer],
  };
}

/** The run's clock: a pair after every gap, the moment it is on the screen, and an answer to it. */
function useRun() {
  const [run, setRun] = useState<Run>(IDLE);
  const shownAt = useRef<number | null>(null);
  const { phase, at } = run;

  useEffect(() => {
    if (phase !== "gap") return;
    const wait = window.setTimeout(() => setRun((r) => (r.phase === "gap" ? { ...r, phase: "pair" } : r)), GAP_MS);
    return () => window.clearTimeout(wait);
  }, [phase, at]);

  // The time counts from the frame that brings the pair, not from the state's change.
  useEffect(() => {
    if (phase !== "pair") return;
    const frame = window.requestAnimationFrame(() => {
      shownAt.current = performance.now();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      shownAt.current = null;
    };
  }, [phase, at]);

  const answer = useCallback((mirrored: boolean) => {
    if (shownAt.current === null) return;
    const ms = performance.now() - shownAt.current;
    shownAt.current = null;
    setRun((r) => answered(r, mirrored, ms));
  }, []);

  useEffect(() => {
    if (phase !== "pair") return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      if (event.key === "1" || event.key === "2") answer(event.key === "2");
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [phase, answer]);

  return { run, setRun, answer };
}

/** What the reader is told: how to begin, that a run is on, or what it found and how sure that is. */
function useStatus(run: Run, found: Line | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.mentalrotation.run.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (run.phase !== "done") return s("running");
  if (!found) return s("few");
  // A slope that is naught or falls has no rate; one that is sure on neither side says nothing.
  if (found.slowest === null) return s("falls");
  if (found.rate === null || found.fastest === null) return s("unsure");
  const n = (rate: number) => formatNumber(rate, 0, locale);
  return s("turns", { rate: n(found.rate), slow: n(found.slowest), fast: n(found.fastest) });
}

/** The two answers, each with its key. */
function Answers({ waiting, onAnswer }: { waiting: boolean; onAnswer: (mirrored: boolean) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mentalrotation.run.${key}`);
  return (
    <div role="group" aria-label={p("answers")} className="grid grid-cols-2 gap-2">
      {(["same", "mirrored"] as const).map((key, k) => (
        // Not `disabled` between two pairs: a button that greys and comes back flickers, and loses the focus.
        <Button key={key} variant="secondary" aria-disabled={waiting} onClick={() => onAnswer(key === "mirrored")}>
          {`${k + 1} ${p(key)}`}
        </Button>
      ))}
    </div>
  );
}

/** Turned in space or in the sheet, and how many pairs. */
function Choices({
  inDepth,
  repeats,
  onInDepth,
  onRepeats,
}: {
  inDepth: boolean;
  repeats: number;
  onInDepth: (inDepth: boolean) => void;
  onRepeats: (repeats: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mentalrotation.run.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("axis")}
        labelPlacement="above"
        size="sm"
        value={inDepth ? "depth" : "plane"}
        onChange={(v: string) => onInDepth(v === "depth")}
        options={[
          { value: "depth", label: p("depth") },
          { value: "plane", label: p("plane") },
        ]}
      />
      <ToggleGroup
        label={p("pairs")}
        labelPlacement="above"
        size="sm"
        value={String(repeats)}
        onChange={(v: string) => onRepeats(Number(v))}
        options={REPEATS.map((n) => ({ value: String(n), label: String(KINDS * n) }))}
      />
    </div>
  );
}

/** The line's figures, and how many answers were wrong. */
function Found({ found, answers }: { found: Line | null; answers: readonly Answer[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.mentalrotation.run.${key}`, values);
  const wrong = answers.filter((answer) => !answer.right).length;
  return (
    <Figures
      tiles={[
        { key: "rate", label: p("rate"), value: found?.rate ?? null, digits: 0, unit: p("rate_unit") },
        {
          key: "degree",
          label: p("degree"),
          value: found?.ms_a_degree ?? null,
          digits: 1,
          unit: "ms",
          note: found ? p("error", { ms: formatNumber(found.error_ms, 1, locale) }) : undefined,
        },
        { key: "start", label: p("start_time"), value: found?.start_s ?? null, digits: 1, unit: "s" },
        {
          key: "wrong",
          label: p("wrong"),
          value: wrong,
          digits: 0,
          note: p("of_all", { all: String(answers.length) }),
        },
      ]}
    />
  );
}

/** The card with the visitor's run. */
export function MentalrotationRun() {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.mentalrotation.run.${key}`, values);
  const { run, setRun, answer } = useRun();
  const [inDepth, setInDepth] = useState(true);
  const [repeats, setRepeats] = useState(REPEATS[0]);
  const { phase, answers, at } = run;
  const on = phase === "gap" || phase === "pair";
  const found = useMemo(() => (phase === "done" ? fit(answers) : null), [phase, answers]);
  const status = useStatus(run, found);

  const start = () =>
    setRun((r) => ({ ...IDLE, seed: r.seed + 1, phase: "gap", trials: session(r.seed + 1, repeats) }));
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed }));

  const progress = !on
    ? p("example")
    : at < PRACTICE
      ? p("practice", { n: String(at + 1), all: String(PRACTICE) })
      : p("progress", { n: String(at - PRACTICE + 1), all: String(KINDS * repeats) });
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
            <Answers waiting={phase !== "pair"} onAnswer={answer} />
          ) : (
            <Choices
              inDepth={inDepth}
              repeats={repeats}
              onInDepth={(next) => {
                setInDepth(next);
                stop();
              }}
              onRepeats={(next) => {
                setRepeats(next);
                stop();
              }}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <PairView
            trial={phase === "pair" ? run.trials[at] : phase === "gap" ? null : EXAMPLE}
            inDepth={inDepth}
            mark={run.mark}
            progress={progress}
          />
          {phase === "done" && (
            <figure className="space-y-1" data-no-dock>
              <RunChart answers={answers} found={found} />
              <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {phase === "done" && <Found found={found} answers={answers} />}
        </div>
      </div>
    </WidgetCard>
  );
}
