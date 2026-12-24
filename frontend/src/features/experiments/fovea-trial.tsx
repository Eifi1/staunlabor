/**
 * The visitor's own test on the page of sharp seeing: the screen measured against a bank card, then
 * one letter after the other beside a cross, each for a fifth of a second, smaller after every right
 * answer and larger after every wrong one, until it swings about the size he can just read.
 *
 * Apart from `fovea-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). A letter is
 * shown only on his press and is gone by itself; his results stay in the page's state: nothing is
 * stored or sent. The card's rectangle, its measure and its words are the blind spot's page's.
 */

import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CardRectangle } from "./blindspot-views";
import { GLYPHS, LARGEST, TestBox, boxWidthMm, type Mine } from "./fovea-views";
import { guessedCardPx, mmPerPx } from "./simulate/blindspot";
import { DISTANCES_CM, LINEAR_DEG, acuity, onPageMm, thresholdArcmin } from "./simulate/fovea";

const CARD_PX = { lowest: 150, highest: 1000 } as const;
const ANGLE = { lowest: 1, highest: LINEAR_DEG, step: 0.5 } as const;
/** How long a letter stands: an eye drawn to it starts only after some 200 ms (Wikipedia, "Saccade"). */
const FLASH_MS = 200;
/** How long one waits for it, at least and at most, ms, so that it cannot be foreseen. */
const WAIT_MS = { least: 600, most: 1400 } as const;
/** The letter's size in tenths of a power of ten over the model's threshold: the start and the ends. */
const STEP = { start: 4, smallest: -7, largest: Math.round(10 * Math.log10(LARGEST)) } as const;
/** So many turnings from smaller to larger or back make a result. */
const TURNS = 4;

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));

/** The test so far: what is on, the size's step, the turnings, and the last letter with its answer. */
interface Run {
  phase: "idle" | "wait" | "flash" | "ask" | "told";
  step: number;
  /** The way the size last went: down after a right answer, up after a wrong one. */
  way: -1 | 0 | 1;
  /** The steps at which it turned. */
  turns: readonly number[];
  letter: string;
  right: boolean;
  wait_ms: number;
  /** The frame the letter was asked for at, ms. */
  began: number | null;
}

const IDLE: Run = {
  phase: "idle",
  step: STEP.start,
  way: 0,
  turns: [],
  letter: "",
  right: false,
  wait_ms: 0,
  began: null,
};

/** The test after an answer: smaller or larger by a step, and a turning kept where the way changes. */
function answered(run: Run, letter: string): Run {
  if (run.phase !== "ask") return run;
  const right = letter === run.letter;
  const way = right ? -1 : 1;
  return {
    ...run,
    phase: "told",
    right,
    way,
    turns: run.way !== 0 && way !== run.way ? [...run.turns, run.step] : run.turns,
    step: clamp(run.step + way, STEP.smallest, STEP.largest),
  };
}

/** The size one can just read, arc minutes: the mean of the turnings, once there are enough. */
function settled(run: Run, angle: number): number | null {
  if (run.turns.length < TURNS) return null;
  const mean = run.turns.reduce((sum, step) => sum + step, 0) / run.turns.length;
  return thresholdArcmin(angle) * 10 ** (mean / 10);
}

/** The test at the frame `now`: the wait, the letter for its fifth of a second, then the question. */
function stepped(run: Run, now: number): Run {
  if (run.began === null) return { ...run, began: now };
  const into = now - run.began;
  if (run.phase === "wait" && into >= run.wait_ms) return { ...run, phase: "flash", began: now };
  if (run.phase === "flash" && into >= FLASH_MS) return { ...run, phase: "ask" };
  return run;
}

const next = (run: Run): Run => ({
  ...run,
  phase: "wait",
  began: null,
  letter: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
  wait_ms: WAIT_MS.least + Math.random() * (WAIT_MS.most - WAIT_MS.least),
});

/** The width of `box` in CSS pixels, followed as it changes; 0 until measured. */
function useWidthPx(box: HTMLElement | null): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!box || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => setWidth(box.clientWidth));
    observer.observe(box);
    return () => observer.disconnect();
  }, [box]);
  return width;
}

/** The angle asked for, or the largest whose letter still fits `widthMm`. */
function fittingAngle(asked: number, distanceCm: number, widthMm: number): number {
  let angle = asked;
  while (angle > ANGLE.lowest && boxWidthMm(angle, distanceCm) > widthMm)
    angle = Math.max(ANGLE.lowest, angle - ANGLE.step);
  return angle;
}

/** First the screen measured: the rectangle matched to a bank card held against it. */
function MeasureCard({ px, measured, onPx }: { px: number; measured: boolean; onPx: (px: number) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.blindspot.calibrate.${key}`);
  const [upright, setUpright] = useState(false);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const boxPx = useWidthPx(box);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div ref={setBox} className="overflow-x-auto py-1">
        <CardRectangle px={px} mmPerPx={mmPerPx(px)} upright={upright} />
      </div>
      <p className={`text-sm font-medium ${measured ? "text-primary" : "text-warning"}`} role="status">
        {c(measured ? "measured" : "guess")}
      </p>
      {!upright && boxPx > 0 && px > boxPx && <p className="text-sm text-secondary">{c("wide")}</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("size")}
          unit="px"
          value={px}
          min={CARD_PX.lowest}
          max={CARD_PX.highest}
          step={1}
          digits={0}
          hint={c("size_hint")}
          onChange={(v) => onPx(clamp(v, CARD_PX.lowest, CARD_PX.highest))}
        />
        <ToggleGroup
          label={c("orientation")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={upright ? "upright" : "lying"}
          onChange={(v: string) => setUpright(v === "upright")}
          options={["lying", "upright"].map((v) => ({ value: v, label: c(v) }))}
        />
      </div>
    </WidgetCard>
  );
}

/** What the visitor is told: how to begin, to keep looking at the cross, to answer, or whether he was right. */
function useStatus(run: Run, just: number | null, angle: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.fovea.test.status.${key}`, values);
  if (run.phase === "told" && just !== null)
    return s("result", {
      letter: run.letter,
      mine: formatNumber(just, 0, locale),
      model: formatNumber(thresholdArcmin(angle), 0, locale),
      angle: formatNumber(angle, 1, locale),
    });
  if (run.phase === "told") return s(run.right ? "right" : "wrong", { letter: run.letter });
  return s(run.phase === "wait" || run.phase === "flash" ? "look" : run.phase);
}

/** The letters shown one by one at `angle`, at true size, and the visitor's answers. */
function LetterTest({
  angle,
  distanceCm,
  scale,
  onMine,
}: {
  angle: number;
  distanceCm: number;
  scale: number;
  onMine: (mine: Mine) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fovea.test.${key}`);
  const [run, setRun] = useState<Run>(IDLE);
  useFrameLoop(run.phase === "wait" || run.phase === "flash", (_dt, now) => setRun((r) => stepped(r, now)));
  const just = settled(run, angle);
  const status = useStatus(run, just, angle);
  const busy = run.phase === "wait" || run.phase === "flash" || run.phase === "ask";
  const answer = (letter: string) => {
    const told = answered(run, letter);
    setRun(told);
    const arcmin = settled(told, angle);
    if (told !== run && arcmin !== null) onMine({ angle, arcmin });
  };
  return (
    <>
      <div className="overflow-x-auto py-1">
        <TestBox
          angle={angle}
          distanceCm={distanceCm}
          heightMm={onPageMm((thresholdArcmin(angle) * 10 ** (run.step / 10)) / 60, distanceCm)}
          letter={run.phase === "flash" ? run.letter : null}
          mmPerPx={scale}
        />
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
    </>
  );
}

/** The measuring and the test, with the angle and the distance they stand at. */
export function FoveaTrial({
  angle,
  distanceCm,
  onAngle,
  onDistance,
  onMine,
}: {
  angle: number;
  distanceCm: number;
  onAngle: (angle: number) => void;
  onDistance: (cm: number) => void;
  onMine: (mine: Mine) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.fovea.test.${key}`, values);
  const [card, setCard] = useState({ px: guessedCardPx(), measured: false });
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const boxPx = useWidthPx(box);
  const scale = mmPerPx(card.px);
  const shown = boxPx > 0 ? fittingAngle(angle, distanceCm, boxPx * scale) : angle;
  const least = thresholdArcmin(angle);
  return (
    <>
      <MeasureCard px={card.px} measured={card.measured} onPx={(px) => setCard({ px, measured: true })} />
      <WidgetCard title={p("title")} hint={p("hint")}>
        <div ref={setBox} className="space-y-4">
          {/* Another place or another screen is another test: it begins anew. */}
          <LetterTest
            key={`${shown}-${distanceCm}-${card.px}`}
            angle={shown}
            distanceCm={distanceCm}
            scale={scale}
            onMine={onMine}
          />
        </div>
        {shown < angle && (
          <p className="text-sm text-secondary">{p("clamped", { angle: formatNumber(shown, 1, locale) })}</p>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SliderField
            label={p("angle")}
            unit="°"
            value={angle}
            min={ANGLE.lowest}
            max={ANGLE.highest}
            step={ANGLE.step}
            digits={1}
            hint={p("angle_hint")}
            onChange={(v) => onAngle(clamp(v, ANGLE.lowest, ANGLE.highest))}
          />
          <SliderField
            label={p("distance")}
            unit="cm"
            value={distanceCm}
            min={DISTANCES_CM[0]}
            max={DISTANCES_CM[1]}
            step={1}
            digits={0}
            hint={p("distance_hint")}
            onChange={(v) => onDistance(clamp(v, DISTANCES_CM[0], DISTANCES_CM[1]))}
          />
        </div>
        {/* For the angle asked for, also where the letter has to stand nearer: the heading names it. */}
        <Figures
          title={p("figures", { angle: formatNumber(angle, 1, locale) })}
          tiles={[
            { key: "least", label: p("least_tile"), value: least, digits: 1, unit: "′" },
            { key: "high", label: p("high_tile"), value: onPageMm(least / 60, distanceCm), digits: 1, unit: "mm" },
            { key: "acuity", label: p("acuity_tile"), value: 100 * acuity(angle), digits: 0, unit: "%" },
          ]}
        />
      </WidgetCard>
    </>
  );
}
