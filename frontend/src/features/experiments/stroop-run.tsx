/**
 * The visitor's own run on the page "It says red and it is blue": the cards one by one, the answers by
 * a button or a digit key, and at the end the two heaps of times with how sure their difference is.
 *
 * Apart from `stroop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The times
 * stay in this component's memory: nothing is stored and nothing is sent, and the page says so. A
 * card waits for its answer as long as the visitor likes, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Cpu } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { IconAction } from "./play-controls";
import {
  CHOICES,
  COUNTS,
  EXHIBIT_SEED,
  PRACTICE,
  compare,
  session,
  take,
  type Answer,
  type Comparison,
  type Reader,
  type Trial,
} from "./simulate/stroop";
import { SIDE } from "./stage";
import { NAMES, RunView, type Look } from "./stroop-views";

/** The empty card between two words, ms. */
const GAP_MS = 500;
/** What the card shows while no run is on: the title's red word in blue, and its likeness in shapes. */
const EXAMPLE: Trial = { word: 0, ink: 1 };

/** A run: its cards, which one it is at, whether that one is shown, and the counted answers so far. */
interface Run {
  seed: number;
  phase: "idle" | "gap" | "card" | "done";
  /** Who answered: the visitor or the model. */
  by: "you" | "model";
  cards: Trial[];
  at: number;
  answers: Answer[];
  mark: "right" | "wrong" | null;
}

/** Before the first run: a new one takes the next seed. */
const IDLE: Run = {
  seed: EXHIBIT_SEED - 1,
  phase: "idle",
  by: "you",
  cards: [],
  at: 0,
  answers: [],
  mark: null,
};

/** The run after `choice` was given `ms` after the card appeared; the practice cards are not kept. */
function answered(run: Run, choice: number, ms: number): Run {
  if (run.phase !== "card") return run;
  const card = run.cards[run.at];
  const right = choice === card.ink;
  const answer: Answer = { fits: card.word === card.ink, right, ms };
  const at = run.at + 1;
  return {
    ...run,
    at,
    phase: at === run.cards.length ? "done" : "gap",
    mark: right ? "right" : "wrong",
    answers: run.at < PRACTICE ? run.answers : [...run.answers, answer],
  };
}

/** The run's clock: a card after every gap, the moment it is on the screen, and an answer to it. */
function useRun() {
  const [run, setRun] = useState<Run>(IDLE);
  const shownAt = useRef<number | null>(null);
  const { phase, at } = run;

  useEffect(() => {
    if (phase !== "gap") return;
    const wait = window.setTimeout(() => setRun((r) => (r.phase === "gap" ? { ...r, phase: "card" } : r)), GAP_MS);
    return () => window.clearTimeout(wait);
  }, [phase, at]);

  // The time counts from the frame that brings the word, not from the state's change.
  useEffect(() => {
    if (phase !== "card") return;
    const frame = window.requestAnimationFrame(() => {
      shownAt.current = performance.now();
    });
    return () => {
      window.cancelAnimationFrame(frame);
      shownAt.current = null;
    };
  }, [phase, at]);

  const answer = useCallback((choice: number) => {
    if (shownAt.current === null) return;
    const ms = performance.now() - shownAt.current;
    shownAt.current = null;
    setRun((r) => answered(r, choice, ms));
  }, []);

  useEffect(() => {
    if (phase !== "card") return;
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement) return;
      const choice = ["1", "2", "3", "4"].indexOf(event.key);
      if (choice >= 0) answer(choice);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [phase, answer]);

  return { run, setRun, answer };
}

/** What the reader is told: how to begin, that a run is on, or what it found and how sure that is. */
function useStatus(run: Run, found: Comparison | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stroop.run.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (!found) return s("running");
  const who = s(run.by);
  if (found.difference_ms === null || found.low_ms === null || found.high_ms === null) return `${who} ${s("few")}`;
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const key = found.low_ms > 0 ? "slower" : found.high_ms < 0 ? "faster" : "unsure";
  // "faster" says the direction in words; the others give the difference with its sign.
  const ms = n(key === "faster" ? -found.difference_ms : found.difference_ms);
  const values = { ms, low: n(found.low_ms), high: n(found.high_ms) };
  return `${who} ${s(key, values)}`;
}

/** The four answers, each with its key: words in plain ink, so that the colour has to be named. */
function Answers({ look, disabled, onAnswer }: { look: Look; disabled: boolean; onAnswer: (choice: number) => void }) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("experiments.stroop.run.answers")}
      className="grid grid-cols-2 gap-2 sm:grid-cols-4"
    >
      {Array.from({ length: CHOICES }, (_, choice) => (
        // Not `disabled` between two cards: a button that greys and comes back flickers, and loses the focus.
        <Button key={choice} variant="secondary" aria-disabled={disabled} onClick={() => onAnswer(choice)}>
          {`${choice + 1} ${t(`experiments.stroop.names.${NAMES[look][choice]}`)}`}
        </Button>
      ))}
    </div>
  );
}

/** Colours or shapes, and how many cards. */
function Choices({
  look,
  count,
  onLook,
  onCount,
}: {
  look: Look;
  count: number;
  onLook: (look: Look) => void;
  onCount: (count: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.stroop.run.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("look")}
        labelPlacement="above"
        size="sm"
        value={look}
        onChange={(v: Look) => onLook(v)}
        options={[
          { value: "colour", label: p("look_colour") },
          { value: "shape", label: p("look_shape") },
        ]}
      />
      <ToggleGroup
        label={p("count")}
        labelPlacement="above"
        size="sm"
        value={String(count)}
        onChange={(v: string) => onCount(Number(v))}
        options={COUNTS.map((n) => ({ value: String(n), label: String(n) }))}
      />
    </div>
  );
}

/** The two middle times, their difference with its span, and the wrong answers. */
function Found({ found }: { found: Comparison }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.stroop.run.${key}`, values);
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const wrong = (right: number, missed: number) => p("wrong", { wrong: String(missed), all: String(right + missed) });
  return (
    <Figures
      tiles={[
        {
          key: "fits",
          label: p("fits_tile"),
          value: found.fits_ms,
          digits: 0,
          unit: "ms",
          note: wrong(found.fits_right, found.fits_wrong),
        },
        {
          key: "clash",
          label: p("clash_tile"),
          value: found.clash_ms,
          digits: 0,
          unit: "ms",
          note: wrong(found.clash_right, found.clash_wrong),
        },
        {
          key: "difference",
          label: p("difference_tile"),
          value: found.difference_ms,
          digits: 0,
          unit: "ms",
          note:
            found.low_ms !== null && found.high_ms !== null
              ? p("span", { low: n(found.low_ms), high: n(found.high_ms) })
              : undefined,
        },
      ]}
    />
  );
}

/** The card with the run: the visitor's, or the model's with the settings of the card below. */
export function StroopRun({ reader }: { reader: Reader }) {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.stroop.run.${key}`, values);
  const { run, setRun, answer } = useRun();
  const [look, setLook] = useState<Look>("colour");
  const [count, setCount] = useState<number>(COUNTS[0]);
  const { phase, answers, seed, at } = run;
  const on = phase === "gap" || phase === "card";
  const found = useMemo(() => (phase === "done" ? compare(answers, seed) : null), [phase, answers, seed]);
  const status = useStatus(run, found);

  const start = () => setRun((r) => ({ ...IDLE, seed: r.seed + 1, phase: "gap", cards: session(r.seed + 1, count) }));
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed }));
  const model = () =>
    setRun((r) => ({
      ...IDLE,
      seed: r.seed + 1,
      phase: "done",
      by: "model",
      answers: take(reader, r.seed + 1, count),
    }));

  const progress =
    at < PRACTICE
      ? p("practice", { n: String(at + 1), all: String(PRACTICE) })
      : p("progress", { n: String(at - PRACTICE + 1), all: String(count) });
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
            <Answers look={look} disabled={phase !== "card"} onAnswer={answer} />
          ) : (
            <Choices
              look={look}
              count={count}
              onLook={(next) => {
                setLook(next);
                stop();
              }}
              onCount={(next) => {
                setCount(next);
                stop();
              }}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView
              look={look}
              card={phase === "gap" ? null : phase === "card" ? run.cards[at] : EXAMPLE}
              mark={run.mark}
              answers={answers}
              progress={on ? progress : null}
            />
            {/* While a run is on, only the answers stand under the card. */}
            {!on && <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>}
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          {found && <Found found={found} />}
        </div>
      </div>
    </WidgetCard>
  );
}
