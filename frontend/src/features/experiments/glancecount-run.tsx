/**
 * The visitor's own test on the page "At a glance": a card flashes 1 to 15 dots for a fifth of a second, a pattern
 * covers them, he says how many there were and is told; every answer is a point beside the card.
 *
 * Apart from `glancecount-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The answers stay in this
 * component's memory: nothing is stored and nothing is sent, and the page says so. Nothing flashes before he starts, every
 * card waits for his answer and more than two seconds lie between two flashes (WCAG 2.2, 2.3.1: three a second at most).
 * A card the screen left standing for too long is not counted: it could be counted.
 */

import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { WidgetCard } from "@/shared/ui/widget";
import { CardView, MOST_SAID, type Face } from "./glancecount-views";
import { IconAction } from "./play-controls";
import { COUNTS, FLASH_MS, session, tally, type Answer } from "./simulate/glancecount";
import { SIDE } from "./stage";

/** The first card's seed, the year the word subitizing is from; every card takes the next one. */
const FIRST_SEED = 1949;
/** The cross before the dots, the pattern after them, and how long the right number stands there, ms. */
const LEAD_MS = 900;
const MASK_MS = 250;
const TOLD_MS = 1500;
/** A frame that comes this much too early counts as on time: 200 ms are twelve frames of a sixtieth, or nearly. */
const EARLY_MS = 4;
/** Dots that stood so much too long are not counted. */
const LATE_MS = 100;
/** With fewer answers than this to few dots, or to many, nothing is said about them. */
const LEAST = 4;

/** A run: its numbers, which one it is at and that card's seed. `answers` are those of all runs since the last wiping. */
interface Run {
  phase: "idle" | "lead" | "dots" | "mask" | "answer" | "told";
  numbers: readonly number[];
  at: number;
  seed: number;
  /** Whether the card before this one was dropped. */
  dropped: boolean;
  answers: readonly Answer[];
}

const IDLE: Run = { phase: "idle", numbers: [], at: 0, seed: FIRST_SEED, dropped: false, answers: [] };

/** How long a phase with a clock lasts, ms, and the phase after it; the dots' own clock counts frames. */
const TIMED = {
  lead: { ms: LEAD_MS, next: "dots" },
  mask: { ms: MASK_MS, next: "answer" },
  told: { ms: TOLD_MS, next: "lead" },
} as const;

/** The run at its next card, or at rest after the last. */
function onward(run: Run): Run {
  const at = run.at + 1;
  const next = { ...run, at, seed: run.seed + 1, dropped: false };
  return at < run.numbers.length ? { ...next, phase: "lead" } : { ...next, phase: "idle", numbers: [], at: 0 };
}

/** The run and its clock. */
function useRun() {
  const [run, setRun] = useState<Run>(IDLE);
  const { phase, seed } = run;

  useEffect(() => {
    if (phase !== "lead" && phase !== "mask" && phase !== "told") return;
    const { ms, next } = TIMED[phase];
    const over = window.setTimeout(
      () => setRun((r) => (r.phase !== phase ? r : phase === "told" ? onward(r) : { ...r, phase: next })),
      ms,
    );
    return () => window.clearTimeout(over);
  }, [phase, seed]);

  useEffect(() => {
    if (phase !== "dots") return;
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const stood = now - start;
      if (stood > FLASH_MS + LATE_MS) {
        setRun((r) => ({ ...r, phase: "lead", seed: r.seed + 1, dropped: true }));
      } else if (stood >= FLASH_MS - EARLY_MS) {
        setRun((r) => ({ ...r, phase: "mask" }));
      } else {
        frame = window.requestAnimationFrame(step);
      }
    };
    let frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [phase, seed]);

  return { run, setRun };
}

/** What the card shows at this moment of the run. */
function faceOf({ phase, numbers, at, seed, answers }: Run): Face {
  if (phase === "idle") return { kind: "rest" };
  if (phase === "lead") return { kind: "cross" };
  if (phase === "mask") return { kind: "mask", seed };
  if (phase === "answer") return { kind: "ask" };
  const said = phase === "told" ? answers[answers.length - 1].said : null;
  return { kind: "dots", seed, shown: numbers[at], said };
}

/** What the reader is told: how to begin, what to do now, or what his answers say so far. */
function useStatus({ phase, dropped, answers }: Run): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.glancecount.run.status.${key}`, values);
  if (phase === "lead") return s(dropped ? "dropped" : "lead");
  if (phase === "told") {
    const { shown, said } = answers[answers.length - 1];
    return s(shown === said ? "right" : "wrong", { shown: String(shown), said: String(said) });
  }
  if (phase !== "idle") return s(phase === "answer" ? "answer" : "look");
  if (answers.length === 0) return s("idle");
  const [few, many] = tally(answers);
  if (few.flashes < LEAST || many.flashes < LEAST) return s("few");
  return s("found", {
    few_right: String(few.right),
    few_all: String(few.flashes),
    many_right: String(many.right),
    many_all: String(many.flashes),
    off: formatNumber(100 * many.off, 0, locale),
  });
}

/** The answers, 1 to 20. Not `disabled` while a card runs: a pad that greys and comes back flickers. */
function Pad({ ready, onSay }: { ready: boolean; onSay: (said: number) => void }) {
  const { t } = useTranslation();
  return (
    <div
      role="group"
      aria-label={t("experiments.glancecount.run.pad")}
      className="grid touch-manipulation grid-cols-5 gap-2"
    >
      {Array.from({ length: MOST_SAID }, (_, k) => k + 1).map((said) => (
        <Button
          key={said}
          variant="secondary"
          className="h-11 px-0 text-lg select-none"
          aria-disabled={!ready}
          onClick={() => onSay(said)}
        >
          {String(said)}
        </Button>
      ))}
    </div>
  );
}

/** The card with the visitor's test. */
export function GlancecountRun() {
  const { t } = useTranslation();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.glancecount.run.${key}`, values);
  const { run, setRun } = useRun();
  const [count, setCount] = useState<number>(COUNTS[0]);
  const { phase, numbers, at, answers } = run;
  const on = phase !== "idle";
  const face = useMemo(() => faceOf(run), [run]);
  const status = useStatus(run);

  const start = () => setRun((r) => ({ ...r, phase: "lead", numbers: session(r.seed, count), at: 0, dropped: false }));
  // What was answered stays; the card under way is dropped.
  const stop = () => setRun((r) => ({ ...IDLE, seed: r.seed + 1, answers: r.answers }));
  const say = (said: number) =>
    setRun((r) =>
      r.phase === "answer" ? { ...r, phase: "told", answers: [...r.answers, { shown: r.numbers[r.at], said }] } : r,
    );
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
            <Pad ready={phase === "answer"} onSay={say} />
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
            <CardView
              face={face}
              progress={on ? p("progress", { n: String(at + 1), all: String(numbers.length) }) : null}
              answers={answers}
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
