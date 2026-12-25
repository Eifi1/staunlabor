/**
 * The visitor's own test on the page "The blind moment": rows of letters, ten signs a second, two digits in each, which
 * he names afterwards; then how often he had the second one, by how many signs it came after the first.
 *
 * Apart from `attentionblink-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The answers stay in
 * this component's memory: nothing is stored and nothing is sent, and the page says so. Nothing moves before he starts,
 * every row waits for his answer, and Stop ends the run at any moment. The signs change in place, in a spot smaller than
 * WCAG's (`SIGN_SIZE`). A row in which the screen left a sign out is not counted: it may have been a digit.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { WidgetCard } from "@/shared/ui/widget";
import { RunView, type Face } from "./attentionblink-views";
import { IconAction } from "./play-controls";
import {
  COUNTS,
  DIGITS,
  row,
  session,
  span,
  tally,
  type Answer,
  type Row,
  type Tally,
} from "./simulate/attentionblink";
import { SIDE } from "./stage";

/** A sign's change every so many ms. */
const TEST_PACE_MS = 100;
/** The first row's seed; every row takes the next one, and a run's order of gaps that of its first row. */
const FIRST_SEED = 1992;
/** The cross before a row, and how long the right digits stand there, ms. */
const LEAD_MS = 900;
const TOLD_MS = 1500;
/** A frame that comes this much too early counts as on time: ten a second are six frames of a sixtieth, or nearly. */
const EARLY_MS = 4;
/** With fewer rows than this at a gap nothing is said about it. */
const LEAST_ROWS = 4;

/** A run: its rows' gaps, which one it is at, that row's seed and how far it has come, and the digits typed. `answers`
 *  are those of all runs since the last wiping. */
interface Run {
  phase: "idle" | "lead" | "row" | "answer" | "told";
  gaps: readonly number[];
  at: number;
  seed: number;
  sign: number;
  typed: readonly string[];
  /** Whether the row before this one was dropped. */
  dropped: boolean;
  answers: readonly Answer[];
}

const IDLE: Run = {
  phase: "idle",
  gaps: [],
  at: 0,
  seed: FIRST_SEED,
  sign: 0,
  typed: [],
  dropped: false,
  answers: [],
};

/** The run at its next row, or at rest after the last. */
function onward(run: Run): Run {
  const at = run.at + 1;
  const next = { ...run, at, seed: run.seed + 1, sign: 0, typed: [], dropped: false };
  return at < run.gaps.length ? { ...next, phase: "lead" } : { ...next, phase: "idle", gaps: [], at: 0 };
}

/** The run's row, told by its seed; `null` at rest. */
const rowOf = (run: Run): Row | null => (run.phase === "idle" ? null : row(run.seed, run.gaps[run.at]));

/** The run with `digit` typed; with the second one the row is answered. The two are never the same. */
function typedOn(run: Run, digit: string): Run {
  const shown = rowOf(run);
  if (run.phase !== "answer" || !shown || run.typed.includes(digit)) return run;
  const typed = [...run.typed, digit];
  if (typed.length < 2) return { ...run, typed };
  const { signs, first, gap } = shown;
  const answer = { gap, first: typed.includes(signs[first]), second: typed.includes(signs[first + gap]) };
  return { ...run, phase: "told", typed, answers: [...run.answers, answer] };
}

/** The run's clock and the keyboard. */
function useRun() {
  const [run, setRun] = useState<Run>(IDLE);
  const { phase, seed } = run;
  const length = rowOf(run)?.signs.length ?? 0;

  useEffect(() => {
    if (phase !== "lead" && phase !== "told") return;
    const over = window.setTimeout(
      () => setRun((r) => (r.phase !== phase ? r : phase === "lead" ? { ...r, phase: "row", sign: 0 } : onward(r))),
      phase === "lead" ? LEAD_MS : TOLD_MS,
    );
    return () => window.clearTimeout(over);
  }, [phase, seed]);

  useEffect(() => {
    if (phase !== "row") return;
    let start: number | null = null;
    let last = 0;
    const step = (now: number) => {
      start ??= now;
      const sign = Math.floor((now - start + EARLY_MS) / TEST_PACE_MS);
      if (sign > last + 1) {
        setRun((r) => ({ ...r, phase: "lead", seed: r.seed + 1, sign: 0, dropped: true }));
        return;
      }
      if (sign > last) {
        last = sign;
        setRun((r) => (sign < length ? { ...r, sign } : { ...r, phase: "answer" }));
      }
      if (sign < length) frame = window.requestAnimationFrame(step);
    };
    let frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [phase, seed, length]);

  const type = useCallback((digit: string) => setRun((r) => typedOn(r, digit)), []);
  useEffect(() => {
    if (phase !== "answer") return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      // By the key's place, so that a French keyboard needs no Shift.
      const digit = /^(?:Digit|Numpad)([2-9])$/.exec(event.code);
      if (digit) type(digit[1]);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [phase, type]);

  return { run, setRun, type };
}

/** What the card shows at this moment of the run. */
function faceOf(run: Run): Face {
  const shown = rowOf(run);
  if (!shown) return { kind: "sign", text: "7" };
  if (run.phase === "lead") return { kind: "sign", text: "+" };
  if (run.phase === "row") return { kind: "sign", text: shown.signs[run.sign] };
  if (run.phase === "answer") return { kind: "typed", typed: run.typed };
  const digits = [shown.signs[shown.first], shown.signs[shown.first + shown.gap]];
  return { kind: "told", digits: digits.map((digit) => ({ digit, named: run.typed.includes(digit) })) };
}

/** What the answers say of the second digit three signs on against eight, and whether chance could do it too. */
function verdictOf([, near, far]: readonly Tally[]): "few" | "clear" | "reversed" | "open" {
  if (near.rows < LEAST_ROWS || far.rows < LEAST_ROWS) return "few";
  const [nearLow, nearHigh] = span(near.both, near.rows);
  const [farLow, farHigh] = span(far.both, far.rows);
  if (nearHigh < farLow) return "clear";
  return nearLow > farHigh ? "reversed" : "open";
}

/** What the reader is told: how to begin, what to do now, or what his answers say so far. */
function useStatus(run: Run, tallies: readonly Tally[]): string {
  const { t } = useTranslation();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.attentionblink.run.status.${key}`, values);
  const { phase, answers } = run;
  if (phase === "lead") return s(run.dropped ? "dropped" : "lead");
  if (phase === "told") {
    const { first, second } = answers[answers.length - 1];
    return s(first && second ? "both" : first || second ? "one" : "neither");
  }
  if (phase !== "idle") return s(phase);
  if (answers.length === 0) return s("idle");
  const verdict = verdictOf(tallies);
  if (verdict === "few") return s("few");
  const [, near, far] = tallies;
  const found = s("found", {
    near: String(near.both),
    near_rows: String(near.rows),
    far: String(far.both),
    far_rows: String(far.rows),
  });
  return `${found} ${s(verdict)}`;
}

/** The eight digits. Not `disabled` while a row runs: a pad that greys and comes back flickers. */
function Pad({ ready, onType }: { ready: boolean; onType: (digit: string) => void }) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("experiments.attentionblink.run.pad")}
      className="grid touch-manipulation grid-cols-4 gap-2"
    >
      {[...DIGITS].map((digit) => (
        <Button
          key={digit}
          variant="secondary"
          className="h-12 px-0 text-lg select-none"
          aria-disabled={!ready}
          onClick={() => onType(digit)}
        >
          {digit}
        </Button>
      ))}
    </div>
  );
}

/** The card with the visitor's test. */
export function AttentionblinkRun() {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.attentionblink.run.${key}`, values);
  const { run, setRun, type } = useRun();
  const [count, setCount] = useState<number>(COUNTS[0]);
  const { phase, answers, gaps, at } = run;
  const on = phase !== "idle";
  const tallies = useMemo(() => tally(answers), [answers]);
  const status = useStatus(run, tallies);

  const start = () => setRun((r) => ({ ...r, phase: "lead", gaps: session(r.seed, count), at: 0, dropped: false }));
  // What was answered stays; the row under way is dropped.
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed + 1, answers: r.answers }));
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
                onClick={() => setRun((r) => ({ ...IDLE, seed: r.seed }))}
              />
            )}
          </>
        )
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {on ? (
            <Pad ready={phase === "answer"} onType={type} />
          ) : (
            <ToggleGroup
              label={p("count")}
              labelPlacement="above"
              size="sm"
              value={String(count)}
              onChange={(next: string) => setCount(Number(next))}
              options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView
              face={faceOf(run)}
              progress={on ? p("progress", { n: String(at + 1), all: String(gaps.length) }) : null}
              tallies={tallies}
            />
            {/* While a run is on, only the pad stands under the card. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
