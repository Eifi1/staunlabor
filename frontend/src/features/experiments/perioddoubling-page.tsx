import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PerioddoublingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/perioddoubling";
import { ExhibitFrame } from "./exhibit-frame";
import { PerioddoublingComputed, PerioddoublingModel, PerioddoublingTrick } from "./perioddoubling-sections";
import { TreeView, YearsView, type Section } from "./perioddoubling-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { beat as beatOf, course, KNOB, MOST_BEAT, type Beat } from "./simulate/perioddoubling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The parts of the tree the page shows: all of it, its forks, the window with the beat of three, and one of that window's three branches. */
type Part = "whole" | "forks" | "window" | "branch";
const PARTS: readonly Part[] = ["whole", "forks", "window", "branch"];
const SECTIONS: Readonly<Record<Part, Section>> = {
  whole: {
    growth: KNOB,
    share: [0, 1],
    growthTicks: [2.4, 2.8, 3.2, 3.6, 4],
    growthDigits: 1,
    shareTicks: [0, 0.25, 0.5, 0.75, 1],
    step: 0.001,
    stride: 0.02,
  },
  forks: {
    growth: [3.44, 3.58],
    share: [0.3, 0.92],
    growthTicks: [3.44, 3.48, 3.52, 3.56],
    growthDigits: 2,
    shareTicks: [0.4, 0.6, 0.8],
    step: 0.0001,
    stride: 0.002,
  },
  window: {
    growth: [3.82, 3.86],
    share: [0, 1],
    growthTicks: [3.82, 3.83, 3.84, 3.85, 3.86],
    growthDigits: 2,
    shareTicks: [0, 0.25, 0.5, 0.75, 1],
    step: 0.0001,
    stride: 0.0005,
  },
  branch: {
    growth: [3.828, 3.857],
    share: [0.43, 0.57],
    growthTicks: [3.83, 3.84, 3.85],
    growthDigits: 2,
    shareTicks: [0.45, 0.5, 0.55],
    step: 0.0001,
    stride: 0.0005,
  },
};

/** How long the knob rests at a place while it turns by itself, s: on the page three places a second, so that nothing flickers faster. */
const REST_S = 1 / 3;
const PREVIEW_REST_S = 1 / 8;
/** How long the preview rests at the knob's end, s. */
const PREVIEW_HOLD_S = 2;

const WIDE = { beat: "00", low: "00.0", high: "00.0" };
const ROOM: Room = {
  at: "experiments.perioddoubling.play.status",
  widest: { one: WIDE, two: WIDE, many: WIDE, long: WIDE, none: WIDE },
};

/** The growth factor as the page sets it: inside the part shown, with four decimals. */
const inside = ([from, to]: readonly [number, number], growth: number) =>
  Math.round(10_000 * Math.min(to, Math.max(from, growth))) / 10_000;

/**
 * One knob between beat and chaos (`experiments.perioddoubling`): insects year after year, the beat they settle on for every place of the knob,
 * and the tree this draws, from the browser port (`simulate/perioddoubling.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function PerioddoublingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.perioddoubling as PerioddoublingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="perioddoubling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.perioddoubling.at.task")}</p>
          <p>{t("experiments.perioddoubling.at.page")}</p>
        </>
      }
      whatHappens={<PerioddoublingModel />}
      computed={<PerioddoublingComputed />}
      sweetSpot={<PerioddoublingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PerioddoublingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The knob turns by itself along the whole tree, for the overview. */
export function PerioddoublingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.perioddoubling as PerioddoublingRequest | undefined;
  return start ? <PerioddoublingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits. A course without a beat whose differences still shrink has one that is too long to be looked for. */
function phaseOf(beat: Beat): string {
  if (beat.years === 0) return beat.spread < 1 ? "long" : "none";
  if (beat.years > 2) return "many";
  return beat.years === 2 ? "two" : "one";
}

function useStatus(beat: Beat): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const words: Record<string, string> = {
    beat: String(beat.years || MOST_BEAT),
    low: formatNumber(100 * beat.low, 1, locale),
    high: formatNumber(100 * beat.high, 1, locale),
  };
  return t(`experiments.perioddoubling.play.status.${phaseOf(beat)}`, words);
}

/** The beat, the least and the most insects in the long run, and what a tiny difference grows by in a year. */
function BeatTiles({ beat }: { beat: Beat }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit?: string): Tile => ({
    key,
    label: t(`experiments.perioddoubling.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("beat", beat.years || null, 0),
        tile("spread", beat.spread, 2),
        tile("low", 100 * beat.low, 1, "%"),
        tile("high", 100 * beat.high, 1, "%"),
      ]}
    />
  );
}

/** Turns the knob click by click to the end of the part shown; on the overview again and again. */
function useTurning(
  [from, to]: readonly [number, number],
  stride: number,
  { growth, onGrowth }: { growth: number; onGrowth: (growth: number) => void },
  { preview = false, paused = false }: PreviewMode,
) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const rested = useRef(0);
  const done = growth >= to;
  useFrameLoop(running, (dt) => {
    rested.current += dt;
    const rest = preview ? PREVIEW_REST_S : REST_S;
    if (rested.current < (done && preview ? PREVIEW_HOLD_S : rest)) return;
    rested.current = 0;
    if (!done) onGrowth(growth + stride);
    else if (preview) onGrowth(from);
    else setRunning(false);
  });
  /** Runs or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    rested.current = 0;
    if (on && done) onGrowth(from);
    setRunning(on);
  };
  return { running, setRunning, run, done };
}

function PerioddoublingPlay({
  start,
  preview = false,
  paused = false,
}: { start: PerioddoublingRequest } & PreviewMode) {
  const { t } = useTranslation();
  const [growth, setGrowth] = useState(start.growth);
  const [part, setPart] = useState<Part>("whole");
  const section = SECTIONS[part];
  const set = (next: number) => setGrowth(inside(section.growth, next));
  const { running, setRunning, run, done } = useTurning(
    section.growth,
    section.stride,
    { growth, onGrowth: set },
    { preview, paused },
  );
  const beat = useMemo(() => beatOf({ growth }), [growth]);
  const years = useMemo(() => course({ growth }), [growth]);
  const status = useStatus(beat);

  /** What the reader sets stops the turning, or the next click of the knob would overwrite it. */
  const place = (next: number) => {
    setRunning(false);
    set(next);
  };
  const show = (next: Part) => {
    setRunning(false);
    setPart(next);
    setGrowth(inside(SECTIONS[next].growth, growth));
  };

  // A check case's "Set it up": its growth factor, on the whole tree.
  useCheckSetting("perioddoubling", (setting) => {
    if (preview) return false;
    setRunning(false);
    setPart("whole");
    setGrowth(inside(KNOB, settingNumber(setting, "growth", growth)));
    return true;
  });

  const tree = <TreeView section={section} growth={growth} beat={beat} onGrowth={preview ? undefined : place} />;
  if (preview) return tree;

  const p = (key: string) => t(`experiments.perioddoubling.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={growth !== start.growth && !done} onRunningChange={run} />
          <RestartButton onClick={() => set(section.growth[0])} onRunningChange={run} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("part")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={part}
            onChange={show}
            options={PARTS.map((name) => ({ value: name, label: p(`parts.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {tree}
            <figcaption className="text-center text-caption text-muted">
              {p("caption_tree")} {part !== "whole" && p(`caption_${part}`)}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <YearsView years={years} beat={beat} />
            <figcaption className="text-center text-caption text-muted">{p("caption_years")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          {/* The clock moves this slider, so a reader who types in its field stops it first. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("growth")}
              unit=""
              value={growth}
              min={section.growth[0]}
              max={section.growth[1]}
              step={section.step}
              digits={4}
              hint={p("growth_hint")}
              onChange={place}
            />
          </div>
          <BeatTiles beat={beat} />
        </div>
      </div>
    </WidgetCard>
  );
}
