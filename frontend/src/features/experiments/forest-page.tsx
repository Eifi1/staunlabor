import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Flame, RotateCcw, Shuffle, SkipForward } from "lucide-react";
import { Button, StaticLegend, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/forest";
import { ExhibitFrame } from "./exhibit-frame";
import { ForestComputed, ForestModel, ForestTrick } from "./forest-sections";
import { ForestView } from "./forest-views";
import { HeldAnswer, useHeld, type Held } from "./held";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CHART_FORESTS,
  CHART_SIZES,
  type Fire,
  LATTICES,
  type Lattice,
  MOST_SIZE,
  THRESHOLDS,
  crossingShare,
  fireIn,
  halfPoint,
  plant,
  threshold,
  thresholds,
} from "./simulate/forest";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction, RunPauseButton } from "./play-controls";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.forest",
  widest: {
    "play.burning": { step: "00", burnt: "000" },
  },
};

/** The forest the page plants: its grid, side, density and seed. */
type Forest = { lattice: Lattice; size: number; density: number; seed: number };

/** The smallest forest the slider plants: 2 × 2, the one counted by hand. */
const FEWEST = 2;
/** The fire's pace: a side's width of steps in about three seconds, never
 *  slower than ten steps a second. */
const stepsPerS = (size: number) => Math.max(10, size / 3);
/** The preview: forests planted just above the square grid's threshold, each
 *  burnt out and held a moment, then the next seed's; its still is the first
 *  fire a third of the way through. */
const PREVIEW_DENSITY = 0.6;
const PREVIEW_HOLD_S = 1.5;
/** The chart's densities: 30 % to 90 % in half-percent steps. */
const CHART_DENSITIES = Array.from({ length: 121 }, (_, k) => (60 + k) / 200);
/** The sizes' colours on the chart, the smallest first. */
const SIZE_HUES = [1, 5, 2, 3];

/** The grid a check case names, or `fallback`. */
function settingLattice(value: unknown, fallback: Lattice): Lattice {
  return LATTICES.includes(value as Lattice) ? (value as Lattice) : fallback;
}

/**
 * The forest fire (`experiments.forest`): a forest planted by the seeded
 * generator of the browser port (`simulate/forest.ts`, held to the engine by
 * `simulate.test.ts`), set alight along its left edge and burnt step by step;
 * the crossing chance of many forests against the density, held back until the
 * reader has seen a fire die and one cross. No route.
 */
export function ForestPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.forest;
  const [here, setHere] = useState<Forest | null>(null);
  const [seen, setSeen] = useState({ crossed: false, died: false });
  const held = useHeld();
  const forest: Forest | null = here ?? data ?? null;
  const done = (crossed: boolean) => {
    const next = { crossed: seen.crossed || crossed, died: seen.died || !crossed };
    setSeen(next);
    if (next.crossed && next.died) held.show();
  };
  // A check case's "Set it up": the grid, the side, the density and the seed.
  useCheckSetting("forest", (setting) => {
    if (!forest) return false;
    setHere({
      lattice: settingLattice(setting.lattice, forest.lattice),
      size: Math.round(settingNumber(setting, "size", forest.size)),
      density: settingNumber(setting, "density", forest.density),
      seed: Math.round(settingNumber(setting, "seed", forest.seed)),
    });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="forest"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.forest.at.forest")}</p>
          <p>{t("experiments.forest.at.fire")}</p>
          <p>{t("experiments.forest.at.crossing")}</p>
        </>
      }
      whatHappens={<ForestModel />}
      computed={<ForestComputed />}
      sweetSpot={
        <ForestTrick
          lattice={forest?.lattice ?? "square"}
          density={forest?.density ?? 0.55}
          seed={data?.seed ?? 1957}
        />
      }
    >
      {defaults.isPending || !data || !forest ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ForestPlay forest={forest} held={held} onChange={setHere} onDone={done} />
          <CrossingCard lattice={forest.lattice} density={forest.density} seed={data.seed} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Forest after forest burnt out, each from the next seed. */
export function ForestPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.forest;
  return data ? <ForestPreviewPlay size={data.size} seed={data.seed} paused={paused} /> : <PreviewPending />;
}

/** How long a preview's round lasts: its fire, then the hold. */
const roundSpan = (steps: number, size: number) => steps / stepsPerS(size) + PREVIEW_HOLD_S;

function ForestPreviewPlay({ size, seed, paused }: { size: number; seed: number; paused: boolean }) {
  const fireOf = (round: number) => fireIn(size, "square", plant(size, PREVIEW_DENSITY, (seed + round) >>> 0));
  const [first] = useState(() => fireOf(0).steps);
  // The round on show, where it began and how long it lasts, on the clock.
  const at = useRef({ round: 0, from: 0, clock: first / 3 / stepsPerS(size), span: roundSpan(first, size) });
  const [view, setView] = useState({ round: 0, left: first / 3 / stepsPerS(size) });
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    const a = at.current;
    a.clock += dt;
    while (a.clock - a.from >= a.span) {
      a.from += a.span;
      a.round += 1;
      a.span = roundSpan(fireOf(a.round).steps, size);
    }
    setView({ round: a.round, left: a.clock - a.from });
  });
  const trees = useMemo(() => plant(size, PREVIEW_DENSITY, (seed + view.round) >>> 0), [size, seed, view.round]);
  const fire = useMemo(() => fireIn(size, "square", trees), [size, trees]);
  const step = Math.min(fire.steps, Math.floor(view.left * stepsPerS(size)));
  return (
    <ForestView size={size} lattice="square" trees={trees} times={fire.times} step={step} burning={step < fire.steps} />
  );
}

/** The forest as set, its fire lit or not, and its controls beside it. */
function ForestPlay({
  forest,
  held,
  onChange,
  onDone,
}: {
  forest: Forest;
  held: Held;
  onChange: (next: Forest) => void;
  onDone: (crossed: boolean) => void;
}) {
  const { t } = useTranslation();
  const { lattice, size, density, seed } = forest;
  const trees = useMemo(() => plant(size, density, seed), [size, density, seed]);
  const fire = useMemo(() => fireIn(size, lattice, trees), [size, lattice, trees]);
  // The fire belongs to the forest it was lit in: any change plants another, unlit.
  const key = `${lattice} ${size} ${density} ${seed}`;
  const [litIn, setLitIn] = useState<string | null>(null);
  const clock = useRef(0);
  const [step, setStep] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const lit = litIn === key;
  const out = lit && step >= fire.steps;
  const finish = () => {
    setStep(fire.steps);
    onDone(fire.crossed);
  };
  useFrameLoop(running && lit && !out, (dt) => {
    clock.current += dt * stepsPerS(size);
    const next = Math.floor(clock.current);
    if (next >= fire.steps) finish();
    else if (next !== step) setStep(next);
  });
  // Lit, it burns from the first step; under reduced motion, or with no tree
  // on the edge, it is out at once.
  const light = () => {
    setLitIn(key);
    clock.current = 0;
    if (startsRunning() && fire.steps > 1) {
      setStep(0);
      setRunning(true);
    } else finish();
  };
  return (
    <WidgetCard
      title={t("experiments.forest.play.title")}
      hint={t("experiments.forest.play.hint")}
      actions={
        <>
          {/* Once lit, the press starts the fire again from the start: Restart's ↺. */}
          {lit ? (
            <IconAction icon={RotateCcw} label={t("experiments.forest.play.again")} onClick={light} />
          ) : (
            <Button size="sm" onClick={light}>
              <Flame className="size-4" aria-hidden />
              {t("experiments.forest.play.light")}
            </Button>
          )}
          {lit && !out && <RunPauseButton running={running} onRunningChange={setRunning} />}
          {lit && !out && (
            <Button variant="secondary" size="sm" onClick={finish}>
              <SkipForward className="size-4" aria-hidden />
              {t("experiments.forest.play.out")}
            </Button>
          )}
          <IconAction
            icon={Shuffle}
            label={t("experiments.forest.play.new")}
            variant="secondary"
            onClick={() => onChange({ ...forest, seed: (seed + 1) >>> 0 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.forest.play.lattice")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={lattice}
            onChange={(v: string) => onChange({ ...forest, lattice: v as Lattice })}
            options={LATTICES.map((l) => ({ value: l, label: t(`experiments.forest.play.${l}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ForestView
              size={size}
              lattice={lattice}
              trees={trees}
              times={fire.times}
              step={lit ? step : null}
              burning={lit && !out}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.forest.play.caption", { size, count: fire.trees })}
            </figcaption>
          </figure>
          <ForestStatus lit={lit} out={out} step={step} fire={fire} />
        </div>
        <div className={SIDE.column}>
          <ForestControls forest={forest} onChange={onChange} />
          <ForestFigures forest={forest} lit={lit} step={step} fire={fire} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The burnt trees and the step a fire on show has reached. */
function burntBy(times: readonly number[], step: number): number {
  let burnt = 0;
  for (const time of times) if (time >= 0 && time <= step) burnt += 1;
  return burnt;
}

/** The line under the forest: waiting, burning, or how the fire ended. */
function ForestStatus({ lit, out, step, fire }: { lit: boolean; out: boolean; step: number; fire: Fire }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const share = formatNumber(100 * fire.share, 1, locale);
  const text = !lit
    ? t("experiments.forest.play.waiting")
    : !out
      ? t("experiments.forest.play.burning", { step: step + 1, burnt: burntBy(fire.times, step), count: fire.trees })
      : t(fire.crossed ? "experiments.forest.play.crossed" : "experiments.forest.play.died", {
          steps: fire.steps,
          share,
        });
  return <StatusLine room={ROOM}>{text}</StatusLine>;
}

/** The forest's density and side. */
function ForestControls({ forest, onChange }: { forest: Forest; onChange: (next: Forest) => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-4">
      <SliderField
        label={t("experiments.forest.density")}
        unit="%"
        value={100 * forest.density}
        min={0}
        max={100}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ ...forest, density: Math.min(1, Math.max(0, v / 100)) })}
      />
      <SliderField
        label={t("experiments.forest.play.size")}
        unit=""
        value={forest.size}
        min={FEWEST}
        max={MOST_SIZE}
        step={1}
        digits={0}
        onChange={(v) => onChange({ ...forest, size: Math.min(MOST_SIZE, Math.max(FEWEST, Math.round(v))) })}
      />
    </div>
  );
}

/** The trees, the burnt share and the steps so far; the forest's own crossing
 *  density held with the answer, which it is. */
function ForestFigures({
  forest,
  lit,
  step,
  fire,
  held,
}: {
  forest: Forest;
  lit: boolean;
  step: number;
  fire: Fire;
  held: Held;
}) {
  const { t } = useTranslation();
  const { lattice, size, seed } = forest;
  const own = useMemo(() => threshold(size, lattice, seed), [size, lattice, seed]);
  const burnt = lit ? burntBy(fire.times, step) : 0;
  return (
    <>
      <Figures
        tiles={[
          { key: "trees", label: t("experiments.forest.figures.trees"), value: fire.trees, digits: 0 },
          {
            key: "burnt",
            label: t("experiments.forest.figures.burnt"),
            value: fire.trees ? (100 * burnt) / fire.trees : 0,
            digits: 1,
          },
          {
            key: "steps",
            label: t("experiments.forest.figures.steps"),
            value: lit ? Math.min(step + 1, fire.steps) : 0,
            digits: 0,
          },
          {
            key: "own",
            label: t("experiments.forest.figures.own"),
            value: 100 * own,
            digits: 2,
            held: !held.shown,
          },
        ]}
      />
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">{t("experiments.forest.play.expected")}</p>
      </HeldAnswer>
    </>
  );
}

/** The share of 400 forests of each size crossing against the density, the
 *  threshold and the density as set marked: held with the answer, which it is. */
function CrossingCard({
  lattice,
  density,
  seed,
  held,
}: {
  lattice: Lattice;
  density: number;
  seed: number;
  held: Held;
}) {
  const { t } = useTranslation();
  return (
    <WidgetCard
      title={t("experiments.forest.chance.title")}
      hint={t("experiments.forest.chance.hint", { forests: CHART_FORESTS })}
    >
      {held.shown ? (
        <CrossingChart lattice={lattice} density={density} seed={seed} />
      ) : (
        // One way to the answer on the page, the play card's.
        <p className="text-sm text-secondary">{t("experiments.frame.held")}</p>
      )}
    </WidgetCard>
  );
}

function CrossingChart({ lattice, density, seed }: { lattice: Lattice; density: number; seed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const runs = useMemo(
    () => CHART_SIZES.map((size) => thresholds(size, lattice, CHART_FORESTS, seed)),
    [lattice, seed],
  );
  const rows = useMemo(
    () =>
      CHART_DENSITIES.map((p) => {
        const row: Record<string, number> = { x: 100 * p };
        CHART_SIZES.forEach((size, k) => (row[`s${size}`] = 100 * crossingShare(runs[k], p)));
        return row;
      }),
    [runs],
  );
  const series = CHART_SIZES.map((size, k) => ({
    key: `s${size}`,
    label: t("experiments.forest.chance.size", { size }),
    color: hue(SIZE_HUES[k]),
  }));
  const pc = 100 * THRESHOLDS[lattice];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        references={[
          { axis: "x", value: pc, label: "p_c" },
          // Named only where its name cannot cover the threshold's.
          {
            axis: "x",
            value: 100 * density,
            label: Math.abs(100 * density - pc) > 5 ? t("experiments.forest.chance.now") : undefined,
            dash: 2,
          },
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.forest.chance.value"),
            domain: [0, 100],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{ key: "x", title: t("experiments.forest.density_axis"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p className="text-sm text-secondary">
        {t("experiments.forest.chance.half", {
          size: CHART_SIZES[CHART_SIZES.length - 1],
          half: formatNumber(100 * halfPoint(runs[runs.length - 1]), 1, locale),
          pc: formatNumber(pc, 2, locale),
        })}
      </p>
    </>
  );
}
