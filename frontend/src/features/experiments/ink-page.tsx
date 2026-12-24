import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, Shuffle, SkipForward, Sprout } from "lucide-react";
import { Button, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { log10Value, logAxis, logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ink";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { InkComputed, InkModel, InkTrick, type Cell } from "./ink-sections";
import { INK_HUE, InkView, NEWEST_HUE } from "./ink-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CELL_GAP_M,
  CELL_SPEED_M_S,
  DLA_DIMENSION,
  Growth,
  LAUNCH_GAP,
  LEAST_STICKING,
  MOST_PARTICLES,
  fit,
  gyrationRadii,
} from "./simulate/ink";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction, RunPauseButton } from "./play-controls";

/** The run the page grows: its particles, sticking probability and seed; and
 *  whether it stands grown at once (a check case's "Set it up"). */
type Run = { particles: number; sticking: number; seed: number; grown: boolean };
/** What a run has done so far, for the drawing and the figures. */
type Play = {
  growth: Growth;
  count: number;
  reach2: number;
  walkers: number;
  killed: number;
  phase: "waiting" | "growing" | "grown";
};

/** The fewest particles the slider grows: enough for a fit. */
const FEWEST = 100;
/** A run's pace: all its particles in about five seconds, never fewer than
 *  60 a second. */
const perS = (particles: number) => Math.max(60, particles / 5);
/** The drawing's half-width: a little beyond where a cluster of `particles`
 *  usually reaches, so it grows into a frame that stays put. */
const frameOf = (particles: number, reach2: number) =>
  Math.max(1.15 * particles ** 0.585 + LAUNCH_GAP + 2, Math.sqrt(reach2) + LAUNCH_GAP + 3);
/** The preview: clusters of the exhibit's size, each grown and held a moment. */
const PREVIEW_HOLD_S = 1.5;
/** The chart's counts: eight to a doubling, from 8 particles on. */
const CHART_STEPS = 8;
const CHART_FROM = 8;
const SLOPE_HUE = 2;
/** The cell before the defaults arrive: Ristroph et al.'s, as the engine's. */
const DEFAULT_CELL: Cell = { gap_mm: 1000 * CELL_GAP_M, speed_mm_s: 1000 * CELL_SPEED_M_S };

function playOf(growth: Growth, phase: Play["phase"]): Play {
  return {
    growth,
    count: growth.xs.length,
    reach2: growth.reach2,
    walkers: growth.walkers,
    killed: growth.killed,
    phase,
  };
}

/** A run's start: the seed alone, or grown at once for a check case. */
function startOf(run: Run): Play {
  const growth = new Growth(run.sticking, run.seed);
  if (!run.grown) return playOf(growth, "waiting");
  growth.grow(run.particles);
  return playOf(growth, "grown");
}

/**
 * The branching ink (`experiments.ink`): a cluster grown walker by walker by
 * the browser's port (`simulate/ink.ts`, held to the engine by
 * `simulate.test.ts`), its mass against its radius on log–log axes and its
 * measured dimension held back until the reader has grown one to its end;
 * the trick's finger width for the gap and speed as set. No route.
 */
export function InkPage() {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ink;
  const [here, setHere] = useState<Run | null>(null);
  const [cellHere, setCell] = useState<Cell | null>(null);
  const held = useHeld();
  const run: Run | null = here ?? (data ? { ...data, grown: false } : null);
  const cell: Cell = cellHere ?? (data ? { gap_mm: data.gap_mm, speed_mm_s: data.speed_mm_s } : DEFAULT_CELL);
  // A check case's "Set it up": the run, grown at once, or the cell.
  useCheckSetting("ink", (setting) => {
    if (!run) return false;
    if ("gap_mm" in setting)
      setCell({
        gap_mm: settingNumber(setting, "gap_mm", cell.gap_mm),
        speed_mm_s: settingNumber(setting, "speed_mm_s", cell.speed_mm_s),
      });
    if ("particles" in setting)
      setHere({
        particles: Math.round(settingNumber(setting, "particles", run.particles)),
        sticking: settingNumber(setting, "sticking", run.sticking),
        seed: Math.round(settingNumber(setting, "seed", run.seed)),
        grown: true,
      });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="ink"
      checks={CHECKS}
      atTheExhibit={<AtTheExhibit />}
      whatHappens={<InkModel />}
      computed={<InkComputed />}
      sweetSpot={
        <InkTrick particles={data?.particles ?? 2000} seed={data?.seed ?? 1981} cell={cell} onCell={setCell} />
      }
    >
      {defaults.isPending || !run ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InkPlay
          key={`${run.particles} ${run.sticking} ${run.seed} ${run.grown}`}
          run={run}
          held={held}
          onChange={setHere}
        />
      )}
    </ExhibitFrame>
  );
}

function AtTheExhibit() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.ink.at.plates")}</p>
      <p>{t("experiments.ink.at.fingers")}</p>
      <p>{t("experiments.ink.at.fractal")}</p>
    </>
  );
}

/** Cluster after cluster grown and held a moment, each from the next seed. */
export function InkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ink;
  return data ? <InkPreviewPlay particles={data.particles} seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function InkPreviewPlay({ particles, seed, paused }: { particles: number; seed: number; paused: boolean }) {
  const [first] = useState(() => new Growth(1, seed));
  // The round on show, its growth, its clock, and how long it has stood grown.
  const at = useRef({ round: 0, growth: first, clock: 0, held: 0 });
  const [play, setPlay] = useState(() => playOf(first, "growing"));
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    const a = at.current;
    if (a.growth.xs.length >= particles) {
      a.held += dt;
      if (a.held < PREVIEW_HOLD_S) return;
      a.round += 1;
      a.growth = new Growth(1, (seed + a.round) >>> 0);
      a.clock = 0;
      a.held = 0;
    }
    a.clock += dt * perS(particles);
    a.growth.grow(Math.min(particles, Math.max(a.growth.xs.length + 1, Math.floor(a.clock))));
    setPlay(playOf(a.growth, "growing"));
  });
  return (
    <InkView
      xs={play.growth.xs}
      ys={play.growth.ys}
      count={play.count}
      frame={frameOf(particles, play.reach2)}
      launch={play.count < particles ? Math.floor(Math.sqrt(play.reach2)) + 1 + LAUNCH_GAP : null}
    />
  );
}

/** The cluster as set, its growth, its controls and figures, and its chart. */
function InkPlay({ run, held, onChange }: { run: Run; held: Held; onChange: (next: Run) => void }) {
  const { t } = useTranslation();
  const [play, setPlay] = useState(() => startOf(run));
  const clock = useRef(0);
  const { running, setRunning } = useRunning({ initially: false });
  const growing = play.phase === "growing";
  const advance = (target: number) => {
    play.growth.grow(target);
    const done = play.growth.xs.length >= run.particles;
    setPlay(playOf(play.growth, done ? "grown" : "growing"));
    if (done) {
      setRunning(false);
      held.show();
    }
  };
  useFrameLoop(running && growing, (dt) => {
    clock.current += dt * perS(run.particles);
    advance(Math.min(run.particles, Math.max(play.count + 1, Math.floor(clock.current))));
  });
  // Grown or not yet begun, a press grows a cluster from the seed; under
  // reduced motion it stands grown at once.
  const start = () => {
    const growth = play.phase === "waiting" ? play.growth : new Growth(run.sticking, run.seed);
    clock.current = 0;
    if (startsRunning()) {
      setPlay(playOf(growth, "growing"));
      setRunning(true);
    } else {
      growth.grow(run.particles);
      setPlay(playOf(growth, "grown"));
      held.show();
    }
  };
  return (
    <>
      <WidgetCard
        title={t("experiments.ink.play.title")}
        hint={t("experiments.ink.play.hint")}
        actions={
          <>
            {/* Once begun, the press grows the cluster again from the seed: Restart's ↺. */}
            {play.phase === "waiting" ? (
              <Button size="sm" onClick={start}>
                <Sprout className="size-4" aria-hidden />
                {t("experiments.ink.play.grow")}
              </Button>
            ) : (
              <IconAction icon={RotateCcw} label={t("experiments.ink.play.again")} onClick={start} />
            )}
            {growing && <RunPauseButton running={running} onRunningChange={setRunning} />}
            {growing && (
              <Button variant="secondary" size="sm" onClick={() => advance(run.particles)}>
                <SkipForward className="size-4" aria-hidden />
                {t("experiments.ink.play.finish")}
              </Button>
            )}
            <IconAction
              icon={Shuffle}
              label={t("experiments.ink.play.new")}
              variant="secondary"
              onClick={() => onChange({ ...run, seed: (run.seed + 1) >>> 0, grown: false })}
            />
          </>
        }
      >
        <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
          <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
            <figure className="space-y-1">
              <InkView
                xs={play.growth.xs}
                ys={play.growth.ys}
                count={play.count}
                frame={frameOf(run.particles, play.reach2)}
                launch={growing ? Math.floor(Math.sqrt(play.reach2)) + 1 + LAUNCH_GAP : null}
              />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.ink.play.caption")}
              </figcaption>
            </figure>
            <InkStatus play={play} />
          </div>
          <div className={SIDE.column}>
            <InkControls run={run} onChange={onChange} />
            <InkFigures play={play} held={held} />
          </div>
        </div>
      </WidgetCard>
      <GrowthCard play={play} held={held} />
    </>
  );
}

/** The line under the cluster: waiting, growing, or what it took. */
function InkStatus({ play }: { play: Play }) {
  const { t } = useTranslation();
  const text =
    play.phase === "waiting"
      ? t("experiments.ink.play.waiting")
      : play.phase === "growing"
        ? t("experiments.ink.play.growing", { count: play.count })
        : t("experiments.ink.play.grown", { count: play.count, walkers: play.walkers, killed: play.killed });
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {text}
    </p>
  );
}

/** The particles of a run and its sticking probability. */
function InkControls({ run, onChange }: { run: Run; onChange: (next: Run) => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-1 gap-4">
      <SliderField
        label={t("experiments.ink.play.particles")}
        unit=""
        value={run.particles}
        min={FEWEST}
        max={MOST_PARTICLES}
        step={100}
        digits={0}
        onChange={(v) =>
          onChange({ ...run, particles: Math.round(Math.min(MOST_PARTICLES, Math.max(FEWEST, v))), grown: false })
        }
      />
      <SliderField
        label={t("experiments.ink.play.sticking")}
        unit=""
        value={run.sticking}
        min={LEAST_STICKING}
        max={1}
        step={0.05}
        digits={2}
        onChange={(v) => onChange({ ...run, sticking: Math.min(1, Math.max(LEAST_STICKING, v)), grown: false })}
      />
    </div>
  );
}

/** The particles, the reach and the radius of gyration; the measured
 *  dimension held with the answer, which it gives away. */
function InkFigures({ play, held }: { play: Play; held: Held }) {
  const { t } = useTranslation();
  const { xs, ys } = play.growth;
  const count = play.count;
  const shown = useMemo(() => {
    const upto = { xs: xs.slice(0, count), ys: ys.slice(0, count) };
    return { gyration: gyrationRadii(upto.xs, upto.ys)[count - 1], fit: fit(upto.xs, upto.ys) };
  }, [xs, ys, count]);
  return (
    <>
      <Figures
        tiles={[
          { key: "particles", label: t("experiments.ink.figures.particles"), value: count, digits: 0 },
          { key: "reach", label: t("experiments.ink.figures.reach"), value: Math.sqrt(play.reach2), digits: 1 },
          { key: "gyration", label: t("experiments.ink.figures.gyration"), value: shown.gyration, digits: 1 },
          {
            key: "dimension",
            label: t("experiments.ink.figures.dimension"),
            value: shown.fit?.dimension ?? null,
            digits: 2,
            held: !held.shown,
          },
        ]}
      />
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">{t("experiments.ink.play.expected")}</p>
      </HeldAnswer>
    </>
  );
}

/** Mass against radius as the cluster grew, log–log, with the slopes of DLA
 *  and of a filled disc: held with the answer, which it is. */
function GrowthCard({ play, held }: { play: Play; held: Held }) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.ink.chart.title")} hint={t("experiments.ink.chart.hint")}>
      {held.shown ? (
        play.count >= 71 ? (
          <GrowthChart play={play} />
        ) : (
          <p className="text-sm text-secondary">{t("experiments.ink.chart.empty")}</p>
        )
      ) : (
        // One way to the answer on the page, the play card's.
        <p className="text-sm text-secondary">{t("experiments.frame.held")}</p>
      )}
    </WidgetCard>
  );
}

/** The chart's counts up to `count`: eight to a doubling, and `count` itself. */
function chartCounts(count: number): number[] {
  const out = new Set<number>();
  for (let k = 0; CHART_FROM * 2 ** (k / CHART_STEPS) <= count; k++)
    out.add(Math.floor(CHART_FROM * 2 ** (k / CHART_STEPS)));
  out.add(count);
  return [...out];
}

function GrowthChart({ play }: { play: Play }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { xs, ys } = play.growth;
  const count = play.count;
  const { rows, dimension } = useMemo(() => {
    const upto = { xs: xs.slice(0, count), ys: ys.slice(0, count) };
    const radii = gyrationRadii(upto.xs, upto.ys);
    const line = fit(upto.xs, upto.ys)!;
    const through = (slope: number, logR: number) =>
      log10Value(Math.exp(line.meanLogCount + slope * (logR - line.meanLogRadius)));
    const counts = chartCounts(count).filter((n) => radii[n - 1] > 0);
    const out = counts
      .map((n) => ({ r: radii[n - 1], n }))
      .sort((a, b) => a.r - b.r)
      .map(({ r, n }) => ({
        x: Math.log10(r),
        measured: log10Value(n),
        dla: through(DLA_DIMENSION, Math.log(r)),
        disc: through(2, Math.log(r)),
      }));
    return { rows: out, dimension: line.dimension };
  }, [xs, ys, count]);
  const series = [
    { key: "measured", label: t("experiments.ink.chart.measured"), color: hue(INK_HUE), axis: "n" },
    { key: "dla", label: t("experiments.ink.chart.dla"), color: hue(NEWEST_HUE), axis: "n", dashed: true },
    { key: "disc", label: t("experiments.ink.chart.disc"), color: hue(SLOPE_HUE), axis: "n", dashed: true },
  ];
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[logAxis({ id: "n", title: t("experiments.ink.chart.count_axis"), locale })]}
        x={logX({ key: "x", title: t("experiments.ink.chart.radius_axis"), locale })}
        valueFormat={(v) => formatSig(10 ** v, locale, 3)}
        animationMs={0}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p className="text-sm text-secondary">
        {t("experiments.ink.chart.fit", { dimension: formatNumber(dimension, 2, locale) })}
      </p>
    </>
  );
}
