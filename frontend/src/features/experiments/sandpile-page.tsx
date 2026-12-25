import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SandpileRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sandpile";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { GridView, LevelChart, SizesChart } from "./sandpile-grid-views";
import { useGridRun, type GridRun, type GridShown } from "./sandpile-run";
import { SandpileComputed, SandpileModel, SandpileTrick } from "./sandpile-sections";
import { HeapView, length, SlopeChart, TALLEST_M } from "./sandpile-views";
import {
  ENDLESS_LEVEL,
  ENDLESS_TAU,
  figures,
  FILL,
  fitted,
  FLATTEST_DEG,
  LOWEST_M,
  meanTopplings,
  SAND_DEG,
  STEEPEST_DEG,
  WET_PA,
  type Heap,
  type HeapFigures,
} from "./simulate/sandpile";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type View = SandpileRequest["view"];

/** The most grip the slider gives, Pa: a wall of about half a metre. */
const MOST_GRIP_PA = 2000;
/** Poured from this height on, twice as high after so many seconds. */
const POUR_FROM_M = 0.05;
const DOUBLE_S = 1.5;
/** The grid's sides on offer. */
const SIDES = [10, 30, 60] as const;
/** The clock fills an empty grid in so many seconds; then so many grains a second, few enough to
 *  see each one's slide. The grid is drawn anew so many times a second. */
const FILL_S = 9;
const GRAINS_S = 12;
const DRAWS_S = 20;
/** Grains a press adds to a full grid. */
const MORE = 1000;
/** The preview: how long the finished heap stands, s. */
const PREVIEW_REST_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const poured = (from: number, seconds: number) => Math.min(TALLEST_M, from * 2 ** (seconds / DOUBLE_S));

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * The heap that gets no steeper (`experiments.sandpile`): sand poured dry or wet, its slope
 * the engine's, and the grid of Bak, Tang and Wiesenfeld, on which one grain sets off a
 * slide of any size. From the browser port (`simulate/sandpile.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SandpilePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sandpile as SandpileRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="sandpile"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sandpile.at.heap")}</p>
          <p>{t("experiments.sandpile.at.play")}</p>
        </>
      }
      whatHappens={<SandpileModel />}
      computed={<SandpileComputed />}
      sweetSpot={<SandpileTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SandpilePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A heap poured until it is ten metres high, dry and wet in turn, for the overview. */
export function SandpilePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sandpile as SandpileRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const pouring = DOUBLE_S * Math.log2(TALLEST_M / POUR_FROM_M);
  const round = pouring + PREVIEW_REST_S;
  const at = clock % round;
  const heap: Heap = {
    repose_deg: start.repose_deg,
    height_m: poured(POUR_FROM_M, at),
    cohesion_pa: Math.floor(clock / round) % 2 === 0 ? 0 : WET_PA,
  };
  return <HeapView heap={heap} shown={figures(heap)} falling={at < pouring ? clock : null} />;
}

/** What the reader is told of the heap: while it is poured without a number that runs. */
function heapStatus(s: Say, heap: Heap, shown: HeapFigures, pouring: boolean, locale: string): string {
  const wet = heap.cohesion_pa > 0;
  const slope = formatNumber(shown.slope_deg, 1, locale);
  const dry = formatNumber(heap.repose_deg, 1, locale);
  if (pouring) return s(shown.upright ? "growing_wall" : wet ? "growing_wet" : "growing_dry", { slope: dry });
  const height = length(heap.height_m, locale);
  if (shown.upright) return s("wall", { height, upright: length(shown.upright_m, locale) });
  if (!wet) return s("dry", { slope, height, width: length(shown.width_m ?? 0, locale) });
  return s(slope === dry ? "hardly" : "wet", { slope, height, dry });
}

/** What the reader is told of the grid: how full it is, and what the last grain did. */
function gridStatus(s: Say, grid: GridRun, raining: boolean, locale: string): string {
  const { shown } = grid;
  if (raining) return s("raining");
  const { slide } = shown;
  if (!slide) return s("empty");
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const last =
    slide.size === 0
      ? s("still")
      : s("slide", { size: n(slide.size), cells: n(slide.cells.length), sweeps: n(slide.sweeps), lost: n(slide.lost) });
  if (shown.example) return `${s("example")} ${last}`;
  const fallen = s("fallen", { grains: n(shown.grains), level: n(shown.level, 2) });
  return `${fallen}${grid.full ? ` ${s("full")}` : ""} ${last}`;
}

/** The status line, over the figures. */
function StatusLine({ children }: { children: string }) {
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {children}
    </p>
  );
}

/** The heap's three sliders, its status and its figures. */
function HeapControls({
  heap,
  shown,
  pouring,
  change,
}: {
  heap: Heap;
  shown: HeapFigures;
  pouring: boolean;
  change: (next: Partial<Heap>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.sandpile.play.${key}`, o);
  const width = shown.width_m;
  const sand = shown.sand_m3;
  const litres = sand !== null && sand < 1;
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={heap.height_m}
        min={LOWEST_M}
        max={TALLEST_M}
        step={0.01}
        digits={2}
        log
        onChange={(v) => change({ height_m: clamp(v, LOWEST_M, TALLEST_M) })}
      />
      <SliderField
        label={p("grip")}
        unit="Pa"
        value={heap.cohesion_pa}
        min={0}
        max={MOST_GRIP_PA}
        step={50}
        digits={0}
        marks={[WET_PA]}
        hint={p("grip_hint")}
        onChange={(v) => change({ cohesion_pa: clamp(v, 0, MOST_GRIP_PA) })}
      />
      <SliderField
        label={p("repose")}
        unit="°"
        value={heap.repose_deg}
        min={FLATTEST_DEG}
        max={STEEPEST_DEG}
        step={0.5}
        digits={1}
        marks={[SAND_DEG]}
        hint={p("repose_hint")}
        onChange={(v) => change({ repose_deg: clamp(v, FLATTEST_DEG, STEEPEST_DEG) })}
      />
      <StatusLine>{heapStatus((key, o) => p(`status.${key}`, o), heap, shown, pouring, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "slope", label: p("slope"), value: shown.slope_deg, digits: 1, unit: "°" },
          { key: "friction", label: p("friction"), value: shown.friction, digits: 2 },
          {
            key: "width",
            label: p("width"),
            value: width,
            digits: 2,
            unit: "m",
            note: shown.upright ? p("width_note") : undefined,
          },
          {
            key: "sand",
            label: p("sand"),
            value: sand !== null && litres ? 1000 * sand : sand,
            digits: sand !== null && sand < 0.01 ? 2 : litres ? 0 : 1,
            unit: litres ? "L" : "m³",
          },
          { key: "upright", label: p("upright"), value: 100 * shown.upright_m, digits: 1, unit: "cm" },
        ]}
      />
    </>
  );
}

/** The grid's side, its status and its figures, counted since it was full. */
function GridControls({ grid, raining, begin }: { grid: GridRun; raining: boolean; begin: (side: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { shown } = grid;
  const p: Say = (key, o) => t(`experiments.sandpile.play.${key}`, o);
  const counted = shown.counted > 0;
  const line = fitted(shown.bins, shown.side);
  return (
    <>
      <ToggleGroup
        label={p("side")}
        labelPlacement="above"
        size="sm"
        value={String(shown.side)}
        onChange={(next: string) => begin(Number(next))}
        options={SIDES.map((side) => ({ value: String(side), label: `${side} × ${side}` }))}
      />
      <StatusLine>{gridStatus((key, o) => p(`status.${key}`, o), grid, raining, locale)}</StatusLine>
      <Figures
        title={p("since_full")}
        tiles={[
          {
            key: "level",
            label: p("level"),
            value: shown.settled,
            digits: 2,
            note: p("level_note", { endless: formatNumber(ENDLESS_LEVEL, 3, locale) }),
          },
          {
            key: "mean",
            label: p("mean"),
            value: counted ? shown.topplings / shown.counted : null,
            digits: 1,
            note: p("mean_note", { mean: formatNumber(meanTopplings(shown.side), 1, locale) }),
          },
          { key: "largest", label: p("largest"), value: counted ? shown.largest : null, digits: 0 },
          {
            key: "none",
            label: p("none"),
            value: counted ? (100 * shown.still) / shown.counted : null,
            digits: 0,
            unit: "%",
          },
          {
            key: "tau",
            label: p("tau"),
            value: line ? line[0] : null,
            digits: 2,
            note: p("tau_note", { endless: formatNumber(ENDLESS_TAU, 2, locale) }),
          },
        ]}
      />
    </>
  );
}

/** The views on the left: the heap over its chart, or the grid over its two. */
function Views({ view, heap, falling, grid }: { view: View; heap: Heap; falling: number | null; grid: GridShown }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.sandpile.${key}`);
  const shown = figures(heap);
  const caption = "text-center text-caption text-muted";
  if (view === "heap") {
    return (
      <>
        <figure className="space-y-2">
          <HeapView heap={heap} shown={shown} falling={falling} />
          <figcaption className={caption}>{s("play.caption_heap")}</figcaption>
        </figure>
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SlopeChart heap={heap} shown={shown} />
          <figcaption className={caption}>{s("chart.caption_slope")}</figcaption>
        </figure>
      </>
    );
  }
  return (
    <>
      <figure className="space-y-2">
        <GridView shown={grid} />
        <figcaption className={caption}>{s("play.caption_grid")}</figcaption>
      </figure>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <SizesChart shown={grid} />
        <figcaption className={caption}>{s("chart.caption_sizes")}</figcaption>
      </figure>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LevelChart shown={grid} />
        <figcaption className={caption}>{s("chart.caption_level")}</figcaption>
      </figure>
    </>
  );
}

/** The heap a check case asks for, over the reader's. */
function heapFrom(current: Heap, setting: CheckSetting): Heap {
  return {
    repose_deg: settingNumber(setting, "repose_deg", current.repose_deg),
    height_m: settingNumber(setting, "height_m", current.height_m),
    cohesion_pa: settingNumber(setting, "cohesion_pa", current.cohesion_pa),
  };
}

function SandpilePlay({ start }: { start: SandpileRequest }) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>(start.view);
  const [heap, setHeap] = useState<Heap>(() => heapFrom(start, {}));
  const grid = useGridRun(start.side, start.seed);
  // The page waits: the pouring is the reader's.
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState(0);
  const waited = useRef(0);
  const onHeap = view === "heap";
  const done = onHeap && heap.height_m >= TALLEST_M;
  const change = (next: Partial<Heap>) => setHeap({ ...heap, ...next });

  useFrameLoop(running, (dt) => {
    if (onHeap) {
      const height_m = poured(heap.height_m, dt);
      setClock((c) => c + dt);
      change({ height_m });
      // Stopped for good at the top, or a slider moved down again would pour on by itself.
      if (height_m >= TALLEST_M) setRunning(false);
      return;
    }
    waited.current += dt;
    if (waited.current < 1 / DRAWS_S) return;
    const { side } = grid.shown;
    const grains = Math.floor(waited.current * (grid.full ? GRAINS_S : (FILL * side * side) / FILL_S));
    if (grains < 1) return;
    waited.current = 0;
    grid.pour(grains);
  });

  /** What the reader does by hand stops the clock. */
  const byHand = (act: () => void) => {
    setRunning(false);
    waited.current = 0;
    act();
  };
  const show = (next: View) => byHand(() => setView(next));

  // A check case's "Set it up": its heap, or its grid with its grains.
  useCheckSetting("sandpile", (setting) => {
    show(setting.view === "grid" ? "grid" : "heap");
    if (setting.view !== "grid") setHeap(heapFrom(heap, setting));
    else if (settingNumber(setting, "example", 0) === 1) grid.example();
    else grid.begin(settingNumber(setting, "side", grid.shown.side), settingNumber(setting, "grains", 0));
    return true;
  });

  const p = (key: string) => t(`experiments.sandpile.play.${key}`);
  const wet = heap.cohesion_pa > 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p(onHeap ? "hint_heap" : "hint_grid")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              if (next && done) change({ height_m: POUR_FROM_M });
              setRunning(next);
            }}
            started={onHeap ? !done && heap.height_m !== start.height_m : grid.shown.grains > 0}
          />
          <RestartButton
            onClick={() => byHand(() => (onHeap ? change({ height_m: POUR_FROM_M }) : grid.begin(grid.shown.side)))}
            disabled={onHeap ? heap.height_m === POUR_FROM_M : grid.shown.grains === 0}
          />
          {onHeap ? (
            <Button size="sm" onClick={() => change({ cohesion_pa: wet ? 0 : WET_PA })}>
              {p(wet ? "dry_it" : "wet_it")}
            </Button>
          ) : (
            <>
              <Button size="sm" aria-label={p("one")} onClick={() => byHand(() => grid.pour(1))}>
                +1
              </Button>
              <Button
                variant="secondary"
                size="sm"
                aria-label={grid.full ? p("thousand") : undefined}
                onClick={() => byHand(() => (grid.full ? grid.pour(MORE) : grid.fill()))}
              >
                {grid.full ? `+${MORE}` : p("fill")}
              </Button>
            </>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("view")}
            labelPlacement="above"
            size="sm"
            value={view}
            onChange={(next: string) => show(next === "grid" ? "grid" : "heap")}
            options={[
              { value: "heap", label: p("view_heap") },
              { value: "grid", label: p("view_grid") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <Views view={view} heap={heap} falling={running ? clock : null} grid={grid.shown} />
        </div>
        <div className={SIDE.column}>
          {onHeap ? (
            <HeapControls heap={heap} shown={figures(heap)} pouring={running} change={change} />
          ) : (
            <GridControls grid={grid} raining={running} begin={(side) => byHand(() => grid.begin(side))} />
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
