/**
 * The visitor's own test on the page of crowding: he looks at the cross, a letter flashes up for a fifth of a second to its
 * left or right, alone or between two neighbours, and he says which it was. With neighbours the spacing shrinks after every
 * right answer and grows after every wrong one, until it swings about his own limit.
 *
 * Apart from `crowding-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). No screen has to be measured: his
 * result is the spacing over the distance from the cross. Letters are shown only on his press and are gone by themselves;
 * his results stay in the page's state: nothing is stored or sent.
 */

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { GLYPHS, TrialBox, type Flash } from "./crowding-views";
import { IconAction } from "./play-controls";
import { BOUMA, TEST_STEPS, trialRatio } from "./simulate/crowding";

/** How long the letters stand: an eye drawn to them starts only after some 200 ms (Wikipedia, "Saccade"). */
const FLASH_MS = 200;
/** How long one waits for them, at least and at most, ms, so that they cannot be foreseen. */
const WAIT_MS = { least: 600, most: 1400 } as const;
/** So many turnings from narrower to wider or back make a result. */
const TURNS = 4;
/** So many steps from an end the limit no longer lies beyond it. */
const CLEAR = 2;

const MODES = ["alone", "flanked"] as const;
type Mode = (typeof MODES)[number];

/** The test so far: what is on, the spacing's step, the turnings, the letters alone, and the last answer. */
interface Run {
  phase: "idle" | "wait" | "flash" | "ask" | "told";
  mode: Mode;
  step: number;
  /** The way the spacing last went: down after a right answer, up after a wrong one. */
  way: -1 | 0 | 1;
  /** The steps at which it turned, or stood at the narrowest or the widest and could go no further. */
  turns: readonly number[];
  /** The end it stood at so, until it has moved on from there by `CLEAR` steps: his limit may lie beyond. */
  stuck: "narrow" | "wide" | null;
  /** Whether the first answer was wrong and passed over. */
  slipped: boolean;
  /** Letters shown alone, and how many of them were right. */
  alone: { shown: number; right: number };
  flash: Flash;
  right: boolean;
  wait_ms: number;
  /** The frame the letters were asked for at, ms. */
  began: number | null;
}

const IDLE: Run = {
  phase: "idle",
  mode: "alone",
  step: TEST_STEPS[1],
  way: 0,
  turns: [],
  stuck: null,
  slipped: false,
  alone: { shown: 0, right: 0 },
  flash: { letter: "", flankers: [], side: 1 },
  right: false,
  wait_ms: 0,
  began: null,
};

/** The end the test stands at beyond which `step` would lie, or the one it stood at before if it is not yet clear of it. */
function endAt(run: Run, step: number): Run["stuck"] {
  if (step < TEST_STEPS[0]) return "narrow";
  if (step > TEST_STEPS[1]) return "wide";
  if (run.stuck === null) return null;
  return Math.abs(step - TEST_STEPS[run.stuck === "narrow" ? 0 : 1]) < CLEAR ? run.stuck : null;
}

/** The test after an answer. Alone it is counted; with neighbours the spacing goes a step narrower or wider, and a turning
 *  is kept where the way changes or the end is reached. The test begins at the widest, so one wrong answer at the very start
 *  is passed over: it would count as an end reached and pull the mean up for good. */
function answered(run: Run, letter: string): Run {
  if (run.phase !== "ask") return run;
  const right = letter === run.flash.letter;
  const told = { ...run, phase: "told", right } as const;
  if (run.mode === "alone")
    return { ...told, alone: { shown: run.alone.shown + 1, right: run.alone.right + (right ? 1 : 0) } };
  if (!right && run.way === 0 && !run.slipped) return { ...told, slipped: true };
  const way = right ? -1 : 1;
  const step = run.step + way;
  const beyond = step < TEST_STEPS[0] || step > TEST_STEPS[1];
  const turned = beyond || (run.way !== 0 && way !== run.way);
  return {
    ...told,
    way,
    stuck: endAt(run, step),
    turns: turned ? [...run.turns, run.step] : run.turns,
    step: beyond ? run.step : step,
  };
}

/** The visitor's own factor: the spacing at the mean of the turnings, once there are enough. */
function settled(run: Run): number | null {
  if (run.turns.length < TURNS) return null;
  return trialRatio(run.turns.reduce((sum, step) => sum + step, 0) / run.turns.length);
}

/** The test at the frame `now`: the wait, the letters for their fifth of a second, then the question. */
function stepped(run: Run, now: number): Run {
  if (run.began === null) return { ...run, began: now };
  const into = now - run.began;
  if (run.phase === "wait" && into >= run.wait_ms) return { ...run, phase: "flash", began: now };
  if (run.phase === "flash" && into >= FLASH_MS) return { ...run, phase: "ask" };
  return run;
}

const drawn = (from: readonly string[]) => from[Math.floor(Math.random() * from.length)];

/** Another letter, on either side; its neighbours are two others. */
function next(run: Run): Run {
  const letter = drawn(GLYPHS);
  const inner = drawn(GLYPHS.filter((glyph) => glyph !== letter));
  const outer = drawn(GLYPHS.filter((glyph) => glyph !== letter && glyph !== inner));
  return {
    ...run,
    phase: "wait",
    began: null,
    flash: { letter, flankers: run.mode === "alone" ? [] : [inner, outer], side: Math.random() < 0.5 ? -1 : 1 },
    wait_ms: WAIT_MS.least + Math.random() * (WAIT_MS.most - WAIT_MS.least),
  };
}

/** What the visitor is told: how to begin, to keep looking at the cross, to answer, or whether he was right. */
function useStatus(run: Run, mine: number | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.crowding.test.status.${key}`, values);
  if (run.phase === "idle") return s("idle");
  if (run.phase === "wait" || run.phase === "flash") return s("look");
  if (run.phase === "ask") return s(run.mode === "alone" ? "ask_alone" : "ask_flanked");
  const letter = run.flash.letter;
  if (run.mode === "alone" || mine === null) return s(run.right ? "right" : "wrong", { letter });
  return s(run.stuck ?? "result", { letter, mine: formatNumber(mine, 2, locale) });
}

/** The box, the answers and the results; `onMine` takes the visitor's own factor to the rows below. */
export function CrowdingTrial({ onMine }: { onMine: (mine: number | null) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.crowding.test.${key}`);
  const [run, setRun] = useState<Run>(IDLE);
  useFrameLoop(run.phase === "wait" || run.phase === "flash", (_dt, now) => setRun((r) => stepped(r, now)));
  const mine = settled(run);
  const status = useStatus(run, mine);
  const busy = run.phase === "wait" || run.phase === "flash" || run.phase === "ask";
  const answer = (letter: string) => {
    const told = answered(run, letter);
    setRun(told);
    onMine(settled(told));
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <IconAction
          icon={RotateCcw}
          variant="secondary"
          label={p("reset")}
          disabled={run.phase === "idle"}
          onClick={() => {
            setRun({ ...IDLE, mode: run.mode });
            onMine(null);
          }}
        />
      }
    >
      <ToggleGroup
        label={p("mode")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={run.mode}
        // A letter on its way is dropped: it was asked for in the other way.
        onChange={(mode: Mode) => setRun((r) => ({ ...r, mode, phase: "idle" }))}
        options={MODES.map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
      />
      <div className="mx-auto w-full max-w-2xl">
        <TrialBox flash={run.phase === "flash" ? run.flash : null} step={run.step} />
      </div>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => setRun(next(run))}>
          {p(run.phase === "idle" ? "start" : "again")}
        </Button>
      </div>
      <div role="group" aria-label={p("answers")} className="grid max-w-md grid-cols-5 gap-2">
        {GLYPHS.map((letter) => (
          <Button
            key={letter}
            size="sm"
            variant="secondary"
            disabled={run.phase !== "ask"}
            onClick={() => answer(letter)}
          >
            {letter}
          </Button>
        ))}
      </div>
      <Figures
        tiles={[
          { key: "right", label: p("right_tile"), value: run.alone.shown ? run.alone.right : null, digits: 0 },
          { key: "shown", label: p("shown_tile"), value: run.alone.shown, digits: 0 },
          { key: "now", label: p("now_tile"), value: trialRatio(run.step), digits: 2 },
          { key: "mine", label: p("mine_tile"), value: mine, digits: 2 },
          { key: "rule", label: p("rule_tile"), value: BOUMA, digits: 2 },
        ]}
      />
    </WidgetCard>
  );
}
