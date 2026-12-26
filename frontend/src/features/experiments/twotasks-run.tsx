/**
 * The visitor's own run on the page about two things at once: five rounds of digits, the answers by two buttons or the arrow keys, and at
 * the end three heaps of times with what a new question and a mixed round cost, and how sure that is.
 *
 * Apart from `twotasks-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The times stay in this component's memory:
 * nothing is stored and nothing is sent, and the page says so. Every round waits for its start and every card for its answer, as long
 * as the visitor likes, and Stop ends the run at any moment.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import {
  COUNTS,
  EXHIBIT_SEED,
  answerTo,
  compare,
  session,
  type Answer,
  type Card,
  type Comparison,
  type Difference,
  type Heap,
} from "./simulate/twotasks";
import { SIDE } from "./stage";
import { QUESTIONS, RunView } from "./twotasks-views";

/** The empty places between two cards, ms. */
const GAP_MS = 400;
/** The block in which the questions change, and how many blocks there are. */
const MIXED = 2;
const BLOCKS = 5;
/** What the drawing shows while no run is on. */
const EXAMPLE = 7;
/** The keys that answer: the left button's and the right one's. */
const KEYS: readonly (readonly string[])[] = [
  ["ArrowLeft", "1"],
  ["ArrowRight", "2"],
];

/** A run: its cards, which one it is at, and the counted answers so far; "ready" waits for the visitor before a round. */
interface Run {
  seed: number;
  phase: "idle" | "ready" | "gap" | "card" | "done";
  cards: Card[];
  at: number;
  answers: Answer[];
  mark: "right" | "wrong" | null;
}

/** Before the first run: a new one takes the next seed. */
const IDLE: Run = { seed: EXHIBIT_SEED - 1, phase: "idle", cards: [], at: 0, answers: [], mark: null };

/** The run after `key` was pressed `ms` after the card appeared; a round's first card is not kept. */
function answered(run: Run, key: number, ms: number): Run {
  if (run.phase !== "card") return run;
  const card = run.cards[run.at];
  const right = key === answerTo(card.digit, card.question);
  const next = run.cards[run.at + 1];
  return {
    ...run,
    at: run.at + 1,
    phase: !next ? "done" : next.block === card.block ? "gap" : "ready",
    mark: right ? "right" : "wrong",
    answers: card.kind === "first" ? run.answers : [...run.answers, { kind: card.kind, right, ms }],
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

  // The time counts from the frame that brings the digit, not from the state's change.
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

  const answer = useCallback((key: number) => {
    if (shownAt.current === null) return;
    const ms = performance.now() - shownAt.current;
    shownAt.current = null;
    setRun((r) => answered(r, key, ms));
  }, []);

  useEffect(() => {
    if (phase !== "card" && phase !== "gap") return;
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement) return;
      const key = KEYS.findIndex((names) => names.includes(event.key));
      if (key < 0) return;
      // Between two cards too: the arrows would otherwise move the page.
      event.preventDefault();
      if (!event.repeat) answer(key);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [phase, answer]);

  return { run, setRun, answer };
}

/** What one difference says: longer, shorter or not to be told, with its span. */
function useDifference() {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (ms: number) => formatNumber(ms, 0, locale);
  return (which: "switching" | "mixing", found: Difference) => {
    const key = found.low_ms > 0 ? "slower" : found.high_ms < 0 ? "faster" : "unsure";
    const ms = n(key === "faster" ? -found.ms : found.ms);
    return t(`experiments.twotasks.run.status.${which}_${key}`, { ms, low: n(found.low_ms), high: n(found.high_ms) });
  };
}

/** What the reader is told: how to begin, what the next round asks, or what the run found and how sure that is. */
function useStatus(run: Run, found: Comparison | null): string {
  const { t } = useTranslation();
  const says = useDifference();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.twotasks.run.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (run.phase === "ready") {
    const { block, question } = run.cards[run.at];
    if (block === MIXED) return s("ready_mixed");
    return s("ready_alone", { question: t(`experiments.twotasks.questions.${QUESTIONS[question]}`) });
  }
  if (!found) return s("running");
  if (!found.switching || !found.mixing) return s("few");
  return `${says("switching", found.switching)} ${says("mixing", found.mixing)}`;
}

/** The two keys, each with what it means to either question. */
function Answers({ disabled, onAnswer }: { disabled: boolean; onAnswer: (key: number) => void }) {
  const { t } = useTranslation();
  const word = (key: string) => t(`experiments.twotasks.keys.${key}`);
  return (
    <div role="group" aria-label={t("experiments.twotasks.run.answers")} className="grid grid-cols-2 gap-2">
      {(["left", "right"] as const).map((side, key) => (
        // Not `disabled` between two cards: a button that greys and comes back flickers, and loses the focus.
        <Button key={side} variant="secondary" aria-disabled={disabled} onClick={() => onAnswer(key)}>
          {`${word(`${side}_size`)} · ${word(`${side}_parity`)}`}
        </Button>
      ))}
    </div>
  );
}

/** The three middle times with their mistakes, and the two costs with their spans. */
function Found({ found }: { found: Comparison }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.twotasks.run.${key}`, values);
  const n = (ms: number) => formatNumber(ms, 0, locale);
  const heap = (key: "alone" | "same" | "new", { right, wrong, ms }: Heap) => ({
    key,
    label: p(`${key}_tile`),
    value: ms,
    digits: 0,
    unit: "ms",
    note: p("wrong", { wrong: String(wrong), all: String(right + wrong) }),
  });
  const cost = (key: "switching" | "mixing", difference: Difference | null) => ({
    key,
    label: p(`${key}_tile`),
    value: difference?.ms ?? null,
    digits: 0,
    unit: "ms",
    note: difference ? p("span", { low: n(difference.low_ms), high: n(difference.high_ms) }) : undefined,
  });
  return (
    <Figures
      tiles={[
        heap("alone", found.alone),
        heap("same", found.same),
        heap("new", found.new),
        cost("switching", found.switching),
        cost("mixing", found.mixing),
      ]}
    />
  );
}

/** Which question stands in either row, which place is taken, and the words under them. */
function useScene(run: Run, count: number) {
  const { t } = useTranslation();
  const p = (key: string, values: Record<string, string>) => t(`experiments.twotasks.run.${key}`, values);
  const { phase, at, cards } = run;
  if (phase === "idle" || phase === "done") {
    return { rows: [0, 1] as const, place: 0, digit: EXAMPLE, mark: null, progress: null };
  }
  const card = cards[at];
  const block = { n: String(card.block + 1), all: String(BLOCKS) };
  const inBlock = at - cards.findIndex((c) => c.block === card.block);
  const size = card.block === MIXED ? count : count / 4;
  const progress =
    phase === "ready"
      ? p("round", block)
      : inBlock === 0
        ? p("warm_up", block)
        : p("progress", { n: String(inBlock), all: String(size) });
  return {
    rows: card.block === MIXED ? ([0, 1] as const) : ([card.question, card.question] as const),
    // Between two cards the sign stands where the answered one stood.
    place: phase === "gap" && inBlock > 0 ? inBlock - 1 : inBlock,
    digit: phase === "card" ? card.digit : null,
    mark: phase === "gap" && inBlock > 0 ? run.mark : null,
    progress,
  };
}

/** The card with the visitor's run. */
export function TwotasksRun() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twotasks.run.${key}`);
  const { run, setRun, answer } = useRun();
  const [count, setCount] = useState<number>(COUNTS[0]);
  const { phase, answers, seed } = run;
  const on = phase === "ready" || phase === "gap" || phase === "card";
  const found = useMemo(() => (phase === "done" ? compare(answers, seed) : null), [phase, answers, seed]);
  const status = useStatus(run, found);
  const scene = useScene(run, count);

  const start = () => setRun((r) => ({ ...IDLE, seed: r.seed + 1, phase: "ready", cards: session(r.seed + 1, count) }));
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed }));
  const goOn = () => setRun((r) => (r.phase === "ready" ? { ...r, phase: "gap", mark: null } : r));

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button size="sm" variant={on ? "secondary" : undefined} onClick={on ? stop : start}>
          {p(on ? "stop" : "start")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          {phase === "ready" ? (
            <Button onClick={goOn}>{p("go_on")}</Button>
          ) : on ? (
            <Answers disabled={phase !== "card"} onAnswer={answer} />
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
              options={COUNTS.map((n) => ({ value: String(n), label: String(2 * n + BLOCKS) }))}
            />
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RunView {...scene} answers={answers} />
            {/* While a run is on, only the answers stand under the drawing. */}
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
