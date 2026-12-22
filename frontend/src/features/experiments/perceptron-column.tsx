/**
 * What stands beside the plane of the machine that learns from its mistakes:
 * `PerceptronColumn`, the controls of the board chosen, the size of the step,
 * the status and the figures.
 *
 * Apart from `perceptron-page.tsx`, which holds the state and the play, for the
 * size limits (Marcel, 2026-12-11). Every number is the port's
 * (`simulate/perceptron.ts`).
 */

import { useTranslation } from "react-i18next";
import { Dices, Eraser } from "lucide-react";
import { Button, Switch, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PerceptronRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures } from "@/shared/ui/widget";
import {
  FRESH,
  LEAST_DOTS,
  LEAST_GAP,
  MOST_DOTS,
  MOST_GAP,
  MOST_OWN,
  done,
  rightOn,
  type Board,
  type Dot,
  type Lesson,
} from "./simulate/perceptron";

type Say = (key: string, o?: Record<string, string>) => string;

/** What the page knows of the machine and its board. */
interface Taught {
  at: Board;
  lesson: Lesson;
  /** The most mistakes possible from the start, or null if no line parts the kinds. */
  limit: number | null;
  /** The dots never taught, on the rule board. */
  unseen: readonly Dot[] | null;
  /** The two layers set by hand, on the corners. */
  two: boolean;
  running: boolean;
}

/** From how many rounds without a line on the reader is told that there is none. */
const PATIENCE = 3;

/** What the reader is told: how far the machine is, or what it just did. */
function statusOf(say: Say, { at, lesson, limit, two, running }: Taught, locale: string): string {
  const n = (v: number) => formatNumber(v, 0, locale);
  const words = { n: n(at.dots.length), m: n(lesson.mistakes), looks: n(lesson.looks), k: n(lesson.streak) };
  if (two) return say("two");
  if (!at.dots.length) return say("empty");
  if (done(at, lesson)) return say("done", words);
  if (!limit && lesson.rounds > PATIENCE) return say("endless", words);
  if (running && lesson.looks) return say("running", words);
  if (!lesson.looks) return say("start");
  if (lesson.last === null) return say("joined");
  if (!lesson.missed) return say("right", words);
  return say(at.dots[lesson.last][2] > 0 ? "missed_circle" : "missed_square");
}

/** The settings of the rule board: how many dots, how far they stay from the rule, a new one, and whether it is drawn. */
function RuleControls({
  setup,
  onSetup,
  reveal,
  onReveal,
}: {
  setup: PerceptronRequest;
  onSetup: (next: PerceptronRequest) => void;
  reveal: boolean;
  onReveal: (on: boolean) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.perceptron.play.${key}`);
  const within = (v: number, least: number, most: number) => Math.min(most, Math.max(least, v));
  return (
    <>
      <SliderField
        label={p("dots")}
        unit=""
        value={setup.n}
        min={LEAST_DOTS}
        max={MOST_DOTS}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, n: within(Math.round(v), LEAST_DOTS, MOST_DOTS) })}
      />
      <SliderField
        label={p("gap")}
        unit=""
        value={setup.gap}
        min={LEAST_GAP}
        max={MOST_GAP}
        step={0.05}
        digits={2}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ ...setup, gap: within(v, LEAST_GAP, MOST_GAP) })}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, seed: (setup.seed + 1) % 2 ** 32 })}>
          <Dices className="size-4" aria-hidden />
          {p("new_rule")}
        </Button>
        <Switch label={p("reveal")} checked={reveal} onCheckedChange={onReveal} />
      </div>
    </>
  );
}

/** The settings of the reader's own board: which kind the next dot is, one thrown by chance, and none at all. */
function OwnControls({
  count,
  brush,
  onBrush,
  onThrow,
  onWipe,
}: {
  count: number;
  brush: 1 | -1;
  onBrush: (kind: 1 | -1) => void;
  onThrow: () => void;
  onWipe: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.perceptron.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("play.brush")}
        labelPlacement="above"
        size="sm"
        value={brush > 0 ? "circle" : "square"}
        onChange={(kind: string) => onBrush(kind === "circle" ? 1 : -1)}
        options={(["circle", "square"] as const).map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" disabled={count >= MOST_OWN} onClick={onThrow}>
          <Dices className="size-4" aria-hidden />
          {p("play.throw")}
        </Button>
        <Button variant="secondary" size="sm" disabled={!count} onClick={onWipe}>
          <Eraser className="size-4" aria-hidden />
          {p("play.wipe")}
        </Button>
      </div>
    </>
  );
}

interface ColumnProps extends Taught {
  setup: PerceptronRequest;
  onSetup: (next: PerceptronRequest) => void;
  /** The step alone, which leaves the lesson as it is. */
  onStep: (step: number) => void;
  reveal: boolean;
  onReveal: (on: boolean) => void;
  onTwo: (on: boolean) => void;
  own: { brush: 1 | -1; onBrush: (kind: 1 | -1) => void; onThrow: () => void; onWipe: () => void };
}

export function PerceptronColumn({ setup, onSetup, onStep, reveal, onReveal, onTwo, own, ...taught }: ColumnProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.perceptron.play.${key}`, o);
  const { at, two } = taught;
  return (
    <>
      {setup.board === "rule" && <RuleControls setup={setup} onSetup={onSetup} reveal={reveal} onReveal={onReveal} />}
      {setup.board === "own" && <OwnControls count={at.dots.length} {...own} />}
      {setup.board === "corners" && (
        <ToggleGroup
          label={p("layers")}
          labelPlacement="above"
          size="sm"
          value={two ? "two" : "one"}
          onChange={(v: string) => onTwo(v === "two")}
          options={(["one", "two"] as const).map((v) => ({ value: v, label: p(`layer_${v}`) }))}
        />
      )}
      {!two && (
        <SliderField
          label={p("step")}
          unit=""
          value={setup.step}
          min={0.1}
          max={2}
          step={0.1}
          digits={1}
          hint={p("step_hint")}
          onChange={(v) => onStep(Math.min(2, Math.max(0.1, v)))}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), taught, locale)}
      </p>
      {!two && <PerceptronFigures {...taught} />}
    </>
  );
}

/** The mistakes and the most there can be, the dots shown, those that stand wrong, and the dots never taught. */
function PerceptronFigures({ at, lesson, limit, unseen }: Taught) {
  const { t } = useTranslation();
  const f = (key: string, o?: Record<string, string>) => t(`experiments.perceptron.figures.${key}`, o);
  const locale = useLocale();
  return (
    <Figures
      tiles={[
        { key: "mistakes", label: f("mistakes"), value: lesson.mistakes, digits: 0 },
        {
          key: "limit",
          label: f("limit"),
          // A whole number of mistakes: 2.0000000000000004 allows two.
          value: limit === null ? null : Math.floor(limit + 1e-9),
          digits: 0,
          note: limit === null && at.dots.length ? f("limit_none") : undefined,
        },
        { key: "looks", label: f("looks"), value: lesson.looks, digits: 0 },
        {
          key: "wrong",
          label: f("wrong"),
          value: at.dots.length - rightOn(at, lesson.weights, at.dots),
          digits: 0,
          note: f("of", { n: formatNumber(at.dots.length, 0, locale) }),
        },
        ...(unseen
          ? [
              {
                key: "fresh",
                label: f("fresh"),
                value: (100 * rightOn(at, lesson.weights, unseen)) / FRESH,
                digits: 1,
                unit: "%",
                note: f("fresh_note"),
              },
            ]
          : []),
      ]}
    />
  );
}
