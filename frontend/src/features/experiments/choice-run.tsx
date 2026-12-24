/**
 * The visitor's own run on the page "More keys, more thinking time": blocks of one, two, four and eight lamps,
 * a press for every lamp that lights by a button or a digit key, and at the end the line through the
 * middle times with how sure its slope is.
 *
 * Apart from `choice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The times stay in
 * this component's memory: nothing is stored and nothing is sent, and the page says so. A lit lamp waits
 * as long as the visitor likes, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Cpu } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { RunView, type Panel } from "./choice-views";
import { IconAction } from "./play-controls";
import {
  ANTICIPATED_MS,
  EXHIBIT_SEED,
  PRACTICE,
  REPEATS,
  compare,
  session,
  take,
  waitMs,
  type Answer,
  type Chooser,
  type Found,
  type Trial,
} from "./simulate/choice";
import { SIDE } from "./stage";

/** How long a new number of lamps is announced before its first trial, ms. */
const READY_MS = 2000;
/** How long the keys stay after the last press, ms: the finger is still on one, and its click must not land on
 *  the choices that take their place. */
const CLOSING_MS = 600;
/** The panel while no run is on: eight lamps, the third one lit. */
const EXAMPLE = { lamps: 8, lit: 2 } as const;

/** Which key answers a lamp: its own, or the one opposite. */
type Rule = "direct" | "opposite";

/** A run: its trials, which one it is at, whether its lamp is lit, and the counted answers so far. */
interface Run {
  seed: number;
  phase: "idle" | "ready" | "wait" | "lit" | "closing" | "done";
  /** Who answered: the visitor or the model. */
  by: "you" | "model";
  trials: Trial[];
  at: number;
  answers: Answer[];
  /** Presses before their lamp. */
  early: number;
  last: "right" | "wrong" | "early" | null;
}

/** Before the first run: a new one takes the next seed. */
const IDLE: Run = {
  seed: EXHIBIT_SEED - 1,
  phase: "idle",
  by: "you",
  trials: [],
  at: 0,
  answers: [],
  early: 0,
  last: null,
};

/** The key that answers a trial's lamp: its own, or the one opposite, through the middle of them all. */
const answering = ({ lamp, lamps }: Trial, rule: Rule) => (rule === "opposite" ? lamps - 1 - lamp : lamp);

/** The run after `key` was pressed, `ms` after its lamp was on the screen (`null`: it was not yet). */
function pressed(run: Run, key: number, ms: number | null, rule: Rule): Run {
  if (run.phase !== "wait" && run.phase !== "lit") return run;
  if (run.phase === "wait" || ms === null || ms < ANTICIPATED_MS) {
    return { ...run, phase: "wait", early: run.early + 1, last: "early" };
  }
  const trial = run.trials[run.at];
  const right = key === answering(trial, rule);
  const at = run.at + 1;
  const next = run.trials[at];
  return {
    ...run,
    at,
    phase: !next ? "closing" : next.lamps === trial.lamps ? "wait" : "ready",
    answers: trial.counts ? [...run.answers, { lamps: trial.lamps, right, ms }] : run.answers,
    last: right ? "right" : "wrong",
  };
}

/** The trial a run is at, the last one once it is over. */
const current = (run: Run): Trial => run.trials[Math.min(run.at, run.trials.length - 1)];

/** The run's clock: an announcement before each block, a wait before each lamp, and the presses. */
function useRun(rule: Rule) {
  const [run, setRun] = useState<Run>(IDLE);
  const shownAt = useRef<number | null>(null);
  const { phase, at, early, seed, trials } = run;
  const count = trials.length;

  useEffect(() => {
    if (phase !== "ready" && phase !== "closing") return;
    const next = phase === "ready" ? "wait" : "done";
    const over = window.setTimeout(
      () => setRun((r) => (r.phase === phase ? { ...r, phase: next, last: null } : r)),
      phase === "ready" ? READY_MS : CLOSING_MS,
    );
    return () => window.clearTimeout(over);
  }, [phase, at]);

  useEffect(() => {
    if (phase !== "wait") return;
    // After a false start the lamp waits anew, for another drawn time.
    const wait = waitMs(seed, at + early * count);
    const lights = window.setTimeout(() => setRun((r) => (r.phase === "wait" ? { ...r, phase: "lit" } : r)), wait);
    return () => window.clearTimeout(lights);
  }, [phase, at, early, seed, count]);

  // The time counts from the frame that brings the light, not from the state's change.
  useEffect(() => {
    if (phase !== "lit") return;
    const frame = window.requestAnimationFrame(() => {
      shownAt.current = performance.now();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      shownAt.current = null;
    };
  }, [phase, at]);

  const press = useCallback(
    (key: number) => {
      const ms = shownAt.current === null ? null : performance.now() - shownAt.current;
      setRun((r) => pressed(r, key, ms, rule));
    },
    [rule],
  );

  const on = phase !== "idle" && phase !== "done";
  const lamps = on ? current(run).lamps : 0;
  useEffect(() => {
    if (!on) return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      // By the key's place, so that a French keyboard needs no Shift.
      const digit = /^(?:Digit|Numpad)([1-8])$/.exec(event.code);
      if (digit && Number(digit[1]) <= lamps) press(Number(digit[1]) - 1);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [on, lamps, press]);

  return { run, setRun, press, on, lamps };
}

/** What the reader is told: how to begin, that a run is on, or what it found and how sure that is. */
function useStatus(run: Run, found: Found | null, rule: Rule): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.choice.run.status.${key}`, values);
  if (run.phase === "idle") return s(`idle_${rule}`);
  if (!found) return s(`running_${rule}`);
  const who = s(run.by);
  if (found.line === null || found.low_ms === null || found.high_ms === null) return `${who} ${s("few")}`;
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const key = found.low_ms > 0 ? "slower" : found.high_ms < 0 ? "faster" : "unsure";
  // "faster" says the direction in words; the others give the slope with its sign.
  const ms = n(key === "faster" ? -found.line.bit_ms : found.line.bit_ms);
  return `${who} ${s(key, { ms, low: n(found.low_ms), high: n(found.high_ms) })}`;
}

/** The keys, as many as there are lamps and laid out like them. A press counts as the finger comes down. */
function Keys({ lamps, onPress }: { lamps: number; onPress: (key: number) => void }) {
  const { t } = useTranslation();
  const columns = lamps === 1 ? "grid-cols-1" : lamps === 2 ? "grid-cols-2" : "grid-cols-4";
  return (
    <div
      role="group"
      aria-label={t("experiments.choice.run.keys")}
      className={`grid touch-manipulation gap-2 ${columns}`}
    >
      {Array.from({ length: lamps }, (_, key) => (
        <Button
          key={key}
          variant="secondary"
          className="h-14 text-lg select-none"
          onPointerDown={(event) => {
            if (event.button === 0) onPress(key);
          }}
          // A click without a pointer: Enter, Space or a screen reader's press.
          onClick={(event) => {
            if (event.detail === 0) onPress(key);
          }}
        >
          {String(key + 1)}
        </Button>
      ))}
    </div>
  );
}

/** Which key belongs to a lamp, and how many trials count at each number of lamps. */
function Choices({
  rule,
  repeats,
  onRule,
  onRepeats,
}: {
  rule: Rule;
  repeats: number;
  onRule: (rule: Rule) => void;
  onRepeats: (repeats: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.choice.run.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("rule")}
        labelPlacement="above"
        size="sm"
        value={rule}
        onChange={(v: Rule) => onRule(v)}
        options={[
          { value: "direct", label: p("rule_direct") },
          { value: "opposite", label: p("rule_opposite") },
        ]}
      />
      <ToggleGroup
        label={p("repeats")}
        labelPlacement="above"
        size="sm"
        value={String(repeats)}
        onChange={(v: string) => onRepeats(Number(v))}
        options={REPEATS.map((n) => ({ value: String(n), label: String(n) }))}
      />
    </div>
  );
}

/** The four middle times, the slope with its span, and the false starts. */
function FoundFigures({ found, early }: { found: Found; early: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.choice.run.${key}`, values);
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const middles = found.blocks.map(({ lamps, right, wrong, median_ms }) => ({
    key: `lamps-${lamps}`,
    label: p("lamps_tile", { n: String(lamps) }),
    value: median_ms,
    digits: 0,
    unit: "ms",
    note: p("wrong", { wrong: String(wrong), all: String(right + wrong) }),
  }));
  const span =
    found.low_ms !== null && found.high_ms !== null
      ? p("span", { low: n(found.low_ms), high: n(found.high_ms) })
      : undefined;
  return (
    <Figures
      tiles={[
        ...middles,
        { key: "slope", label: p("slope_tile"), value: found.line?.bit_ms ?? null, digits: 0, unit: "ms", note: span },
        { key: "early", label: p("early_tile"), value: early, digits: 0, unit: "", note: p("early_note") },
      ]}
    />
  );
}

/** Where a run is and what became of the last press, in words. */
function useProgress(run: Run, repeats: number): { at: string; last: string } | null {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.choice.run.${key}`, values);
  const { phase, at, last } = run;
  if (phase === "idle" || phase === "done") return null;
  const n = String(current(run).lamps);
  if (phase === "closing") return { at: "", last: last ? p(`last_${last}`) : "" };
  if (phase === "ready") return { at: p("ready", { n }), last: "" };
  const k = at % (PRACTICE + repeats);
  const where =
    k < PRACTICE
      ? p("practice", { n, k: String(k + 1), all: String(PRACTICE) })
      : p("progress", { n, k: String(k - PRACTICE + 1), all: String(repeats) });
  return { at: where, last: phase === "wait" && last ? p(`last_${last}`) : "" };
}

/** What the panel shows: the run's lamps, or the example between runs. */
function panelOf(run: Run, rule: Rule): Panel {
  const digits = rule === "direct";
  if (run.phase === "idle" || run.phase === "done") return { ...EXAMPLE, digits };
  const { lamps, lamp } = current(run);
  return { lamps, lit: run.phase === "lit" ? lamp : null, digits };
}

/** The card with the run: the visitor's, or the model's with the line of the card below. */
export function ChoiceRun({ chooser }: { chooser: Chooser }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.choice.run.${key}`);
  const [rule, setRule] = useState<Rule>("direct");
  const [repeats, setRepeats] = useState<number>(REPEATS[0]);
  const { run, setRun, press, on, lamps } = useRun(rule);
  const { phase, answers, seed } = run;
  const found = useMemo(() => (phase === "done" ? compare(answers, seed) : null), [phase, answers, seed]);
  const status = useStatus(run, found, rule);
  const progress = useProgress(run, repeats);

  const start = () =>
    setRun((r) => ({ ...IDLE, seed: r.seed + 1, phase: "ready", trials: session(r.seed + 1, repeats) }));
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed }));
  const model = () =>
    setRun((r) => ({
      ...IDLE,
      seed: r.seed + 1,
      phase: "done",
      by: "model",
      answers: take(chooser, r.seed + 1, repeats),
    }));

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
            <Keys lamps={lamps} onPress={press} />
          ) : (
            <Choices
              rule={rule}
              repeats={repeats}
              onRule={(next) => {
                setRule(next);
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
          <figure className="space-y-1">
            <RunView panel={panelOf(run, rule)} answers={answers} found={found} progress={progress} />
            {/* While a run is on, only the keys stand under the lamps. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {found && <FoundFigures found={found} early={run.early} />}
        </div>
      </div>
    </WidgetCard>
  );
}
