import { type Dispatch, type SetStateAction, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle, SkipForward } from "lucide-react";
import { Button, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { BrownianRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  DRAWN,
  DROPLETS,
  FIELD_UM,
  LARGEST_UM,
  SMALLEST_UM,
  STEPS,
  STEP_S,
  WARMEST_C,
  type BrownianFigures,
  diffusionUm2S,
  figures,
  spreadUm,
  squares,
  walk,
} from "./simulate/brownian";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** Real time, and faster for the whole run. */
const SPEEDS = [1, 5] as const;
type Speed = (typeof SPEEDS)[number];

/** The run's length: its pictures, 0.05 s apart. */
const END_S = STEPS * STEP_S;

/** The preview's runs: five times real time, each from the next seed, the
 *  last picture held a moment; its first frame a little into the first run,
 *  so a reader without motion sees a track. */
const PREVIEW_SPEED = 5;
const PREVIEW_HOLD_S = 1.5;
const PREVIEW_START = 0.25;

/** The drawing: a square of 300 units, the field's circle 280 wide, so the
 *  field's 40 µm are 7 units each. */
const VIEW = 300;
const CIRCLE = 140;
const PER_UM = (2 * CIRCLE) / FIELD_UM;
/** The scale bar's length. */
const BAR_UM = 5;

/** The plot's points: every second picture; it is redrawn every fourth. */
const CHART_STRIDE = 2;
const CHART_EVERY = 4;

const DROPLET_HUE = 2;
const TRACK_HUE = 0;
const LINE_HUE = 4;
const HEAT_HUE = 6;

/** The droplet and the water the reader set: the defaults' without their seed,
 *  which the run keeps apart. */
type Build = Omit<BrownianRequest, "seed">;

/**
 * Brownian motion (`experiments.brownian`): droplets of fat in water under a
 * microscope, each a random walk drawn from the seeded generator of the
 * browser port (`simulate/brownian.ts`, held to the engine by
 * `simulate.test.ts`), their mean squared distance against `2·D·t`. No route.
 */
export function BrownianPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.brownian;
  const [build, setBuild] = useState<Build | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  // "New droplets" starts the next run at once, a check's "Set it up" waits,
  // and a new droplet or water starts again as the page does on opening.
  const [go, setGo] = useState<boolean | null>(null);
  const held = useHeld();
  const shown: Build | null = build ?? (data ? { radius_um: data.radius_um, celsius: data.celsius } : null);
  const seed = seedHere ?? data?.seed ?? 0;
  // A check case's "Set it up": the droplet, the water and, for the exhibit's
  // run, its seed.
  useCheckSetting("brownian", (setting) => {
    if (!data || !shown) return false;
    setBuild({
      radius_um: settingNumber(setting, "radius_um", shown.radius_um),
      celsius: settingNumber(setting, "celsius", shown.celsius),
    });
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    setGo(false);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="brownian"
      atTheExhibit={
        <>
          <p>{t("experiments.brownian.at.microscope")}</p>
          <p>{t("experiments.brownian.at.nothing")}</p>
          <p>{t("experiments.brownian.at.warm")}</p>
        </>
      }
      whatHappens={<BrownianModel />}
      computed={<BrownianComputed />}
      sweetSpot={<BrownianTrick build={shown ?? { radius_um: 0.5, celsius: 20 }} />}
    >
      {defaults.isPending || !data || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new droplet, water or seed is a new run from its start. */}
          <BrownianPlay
            key={`${shown.radius_um} ${shown.celsius} ${seed}`}
            build={shown}
            seed={seed}
            first={data.seed}
            held={held}
            startNow={go}
            onNewDroplets={() => {
              setSeed((seed + 1) >>> 0);
              setGo(true);
            }}
          />
          <BrownianChange
            build={shown}
            onChange={(next) => {
              setBuild(next);
              setGo(null);
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Run after run under the microscope, each from the next seed. */
export function BrownianPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.brownian;
  return data ? (
    <BrownianPlay
      build={{ radius_um: data.radius_um, celsius: data.celsius }}
      seed={data.seed}
      first={data.seed}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

/** Where a droplet is drawn: its place in the field wrapped into the field's
 *  square, so a droplet that leaves on one side comes back on the other. */
function wrapped(um: number): number {
  return ((um % FIELD_UM) + FIELD_UM) % FIELD_UM;
}

/** The field of view: the droplets at the picture `step`, the first one from
 *  the middle with its track, and a scale bar. */
function MicroscopeView({
  run,
  radiusUm,
  spanUm,
  step,
}: {
  run: ReturnType<typeof walk>;
  radiusUm: number;
  /** One step's spread, µm: the walk's unit. */
  spanUm: number;
  step: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const c = VIEW / 2;
  const r = Math.max(1.2, radiusUm * PER_UM);
  const droplets = [];
  for (let i = 1; i < DRAWN; i++) {
    const [sx, sy] = run.starts[i];
    const x = wrapped(sx * FIELD_UM + run.xs[i][step] * spanUm);
    const y = wrapped(sy * FIELD_UM + run.ys[i][step] * spanUm);
    droplets.push(
      <circle
        key={i}
        cx={c + (x - FIELD_UM / 2) * PER_UM}
        cy={c + (y - FIELD_UM / 2) * PER_UM}
        r={r}
        fill={hue(DROPLET_HUE)}
        fillOpacity={0.55}
        stroke={hue(DROPLET_HUE)}
        strokeWidth={0.8}
      />,
    );
  }
  // The first droplet, unwrapped, from the middle: its way as a line.
  const track = run.xs[0]
    .slice(0, step + 1)
    .map((x, j) => `${j === 0 ? "M" : "L"}${c + x * spanUm * PER_UM},${c + run.ys[0][j] * spanUm * PER_UM}`)
    .join(" ");
  const bar = BAR_UM * PER_UM;
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.brownian.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx={c} cy={c} r={CIRCLE} />
        </clipPath>
      </defs>
      {/* The dark round the field, as an eyepiece shows it. */}
      <path
        d={`M0,0 H${VIEW} V${VIEW} H0 Z M${c - CIRCLE},${c} a${CIRCLE},${CIRCLE} 0 1,0 ${2 * CIRCLE},0 a${CIRCLE},${CIRCLE} 0 1,0 ${-2 * CIRCLE},0 Z`}
        fillRule="evenodd"
        className="fill-current"
        fillOpacity={0.35}
      />
      <g clipPath={`url(#${clip})`}>
        {droplets}
        <path d={track} fill="none" stroke={hue(TRACK_HUE)} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        <circle
          cx={c + run.xs[0][step] * spanUm * PER_UM}
          cy={c + run.ys[0][step] * spanUm * PER_UM}
          r={r}
          fill={hue(TRACK_HUE)}
          fillOpacity={0.8}
        />
      </g>
      <circle cx={c} cy={c} r={CIRCLE} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
      {/* The scale bar, under the field. */}
      <line x1={c - bar / 2} y1={VIEW - 14} x2={c + bar / 2} y2={VIEW - 14} stroke="currentColor" strokeWidth={2} />
      <text x={c} y={VIEW - 18} textAnchor="middle" fontSize={10} className="fill-current">
        {t("experiments.brownian.play.scale", { length: BAR_UM })}
      </text>
    </svg>
  );
}

/** The play's buttons: pause and to the end while it runs, again and new droplets always. */
function BrownianActions({
  done,
  running,
  setRunning,
  onRestart,
  onEnd,
  onNewDroplets,
}: {
  done: boolean;
  running: boolean;
  setRunning: Dispatch<SetStateAction<boolean>>;
  onRestart: () => void;
  onEnd: () => void;
  onNewDroplets?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {!done && <RunPauseButton running={running} onRunningChange={setRunning} />}
      <RestartButton onClick={onRestart} onRunningChange={setRunning} />
      {!done && (
        <Button variant="secondary" size="sm" onClick={onEnd}>
          <SkipForward className="size-4" aria-hidden />
          {t("experiments.brownian.play.end")}
        </Button>
      )}
      <Button variant="secondary" size="sm" onClick={onNewDroplets}>
        <Shuffle className="size-4" aria-hidden />
        {t("experiments.brownian.play.new")}
      </Button>
    </>
  );
}

/** The line under the microscope: waiting, moving, or the run's spread at its end. */
function BrownianStatus({ done, waiting, measured }: { done: boolean; waiting: boolean; measured: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {done
        ? t("experiments.brownian.play.done", {
            seconds: formatNumber(END_S, 0, locale),
            spread: formatNumber(Math.sqrt(measured), 1, locale),
          })
        : waiting
          ? t("experiments.brownian.play.waiting")
          : t("experiments.brownian.play.moving")}
    </p>
  );
}

/** The run's figures beside the microscope, the expected square held back with the answer. */
function RunFigures({ step, measured, f, held }: { step: number; measured: number; f: BrownianFigures; held?: Held }) {
  const { t } = useTranslation();
  return (
    <>
      <Figures
        tiles={[
          {
            key: "time",
            label: t("experiments.brownian.figures.time"),
            value: step * STEP_S,
            digits: 1,
            unit: "s",
          },
          {
            key: "measured",
            label: t("experiments.brownian.figures.measured"),
            value: measured,
            digits: 2,
            unit: "µm²",
          },
          {
            key: "spread",
            label: t("experiments.brownian.figures.spread"),
            value: Math.sqrt(measured),
            digits: 2,
            unit: "µm",
          },
          {
            key: "diffusion",
            label: t("experiments.brownian.figures.diffusion"),
            value: f.diffusion_um2_s,
            digits: 3,
            unit: "µm²/s",
          },
          {
            key: "viscosity",
            label: t("experiments.brownian.figures.viscosity"),
            value: f.viscosity_mpa_s,
            digits: 3,
            unit: "mPa·s",
          },
          {
            key: "expected",
            label: t("experiments.brownian.figures.expected"),
            value: 2 * f.diffusion_um2_s * step * STEP_S,
            digits: 2,
            unit: "µm²",
            held: !(held?.shown ?? true),
          },
        ]}
      />
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm text-secondary">{t("experiments.brownian.play.expected")}</p>
        </HeldAnswer>
      )}
    </>
  );
}

/** The mean square against time, every fourth picture, and the line it
 *  follows once the answer is out. */
function BrownianChart({
  unit,
  variance,
  step,
  showLine,
}: {
  unit: number[];
  variance: number;
  step: number;
  showLine: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Redrawn every fourth picture: a plot of 200 points each frame would cost
  // more than the droplets.
  const chartStep = step - (step % CHART_EVERY);
  const chartRows = useMemo(() => {
    const d = variance / (2 * STEP_S);
    return Array.from({ length: STEPS / CHART_STRIDE + 1 }, (_, k) => {
      const j = k * CHART_STRIDE;
      return {
        t: j * STEP_S,
        measured: j <= chartStep ? unit[j] * variance : undefined,
        line: 2 * d * j * STEP_S,
      };
    });
  }, [unit, variance, chartStep]);

  return (
    <>
      <p className="text-sm text-secondary">{t("experiments.brownian.chart.hint", { droplets: DROPLETS })}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          {
            key: "measured",
            label: t("experiments.brownian.chart.measured"),
            color: hue(DROPLET_HUE),
            curve: "linear",
          },
          ...(showLine
            ? [{ key: "line", label: t("experiments.brownian.chart.line"), color: hue(LINE_HUE), dashed: true }]
            : []),
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.brownian.chart.squares")} (µm²)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.brownian.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

function BrownianPlay({
  build,
  seed,
  first,
  held,
  startNow = null,
  onNewDroplets,
  preview = false,
  paused = false,
}: {
  build: Build;
  seed: number;
  /** The exhibit's first seed: the caption counts the runs from it. */
  first: number;
  held?: Held;
  /** Whether the run starts moving: yes for new droplets, no after a check's
   *  "Set it up", and as the reader would have it otherwise. */
  startNow?: boolean | null;
  onNewDroplets?: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { radius_um: radius, celsius } = build;
  const loop = END_S + PREVIEW_HOLD_S;
  const start = preview ? PREVIEW_START * END_S : 0;
  const clock = useRef(start);
  const [time, setTime] = useState(start);
  const { running: on, setRunning } = useRunning({
    preview,
    paused,
    ...(startNow === null ? {} : { initially: startNow }),
  });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  // The preview runs run after run, each from the next seed.
  const runIndex = preview ? Math.floor(time / loop) : 0;
  const runSeed = (seed + runIndex) >>> 0;
  const runTime = preview ? time - runIndex * loop : time;
  const run = useMemo(() => walk(DROPLETS, STEPS, runSeed), [runSeed]);
  const unit = useMemo(() => squares(run), [run]);
  const f = figures(radius, celsius);
  const span = f.step_um;
  const variance = span * span;
  const step = Math.min(STEPS, Math.floor(runTime / STEP_S + 1e-9));
  const done = !preview && runTime >= END_S;
  const running = preview ? on : on && !done;

  useFrameLoop(running, (dt) => {
    clock.current += dt * speed;
    if (!preview && clock.current >= END_S) {
      clock.current = END_S;
      held?.show();
    }
    setTime(clock.current);
  });

  const view = <MicroscopeView run={run} radiusUm={radius} spanUm={span} step={step} />;
  if (preview) return view;

  const measured = unit[step] * variance;
  // Back to the start; the button runs it as well, paused or not (Marcel,
  // 2026-12-04: "Neu starten … setzt es nur zurück … Irreführend", and that
  // it should always start). It used to pause.
  const restart = () => {
    clock.current = 0;
    setTime(0);
  };
  const toEnd = () => {
    clock.current = END_S;
    setTime(END_S);
    held?.show();
  };
  return (
    <WidgetCard
      title={t("experiments.brownian.play.title")}
      hint={t("experiments.brownian.play.hint")}
      actions={
        <BrownianActions
          done={done}
          running={on}
          setRunning={setRunning}
          onRestart={restart}
          onEnd={toEnd}
          onNewDroplets={onNewDroplets}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.brownian.play.caption", {
                field: formatNumber(FIELD_UM, 0, locale),
                radius: formatNumber(radius, 2, locale),
                celsius: formatNumber(celsius, 0, locale),
                drawn: DRAWN,
                run: (((seed - first) >>> 0) + 1).toLocaleString(locale),
              })}
            </figcaption>
          </figure>
          <BrownianStatus done={done} waiting={step === 0 && !on} measured={measured} />
        </div>
        <div className={SIDE.column}>
          <RunFigures step={step} measured={measured} f={f} held={held} />
        </div>
      </div>
      <BrownianChart unit={unit} variance={variance} step={step} showLine={held?.shown ?? false} />
    </WidgetCard>
  );
}

function BrownianChange({ build, onChange }: { build: Build; onChange: (next: Build) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(build.radius_um, build.celsius);
  return (
    <WidgetCard title={t("experiments.brownian.change.title")} hint={t("experiments.brownian.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.brownian.change.radius")}
          unit="µm"
          value={build.radius_um}
          min={SMALLEST_UM}
          max={LARGEST_UM}
          step={0.05}
          digits={2}
          hint={t("experiments.brownian.change.radius_hint")}
          onChange={(v) => onChange({ ...build, radius_um: v })}
        />
        <SliderField
          label={t("experiments.brownian.change.celsius")}
          unit="°C"
          value={build.celsius}
          min={COLDEST_C}
          max={WARMEST_C}
          step={1}
          digits={0}
          hint={t("experiments.brownian.change.celsius_hint")}
          onChange={(v) => onChange({ ...build, celsius: Math.round(v) })}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.brownian.change.status", {
          diffusion: formatNumber(f.diffusion_um2_s, 3, locale),
          second: formatNumber(f.second_um, 2, locale),
        })}
      </p>
    </WidgetCard>
  );
}

function BrownianModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.brownian.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.brownian.model.intro")}</p>
      <Equation
        tex={String.raw`\langle x^2 \rangle = 2\,D\,t`}
        reads={t("experiments.brownian.model.squares")}
        symbols={[
          { tex: String.raw`\langle x^2 \rangle`, meaning: s("squares"), unit: "µm²" },
          { tex: "x", meaning: s("x"), unit: "µm" },
          { tex: "D", meaning: s("D"), unit: "µm²/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,r}`}
        reads={t("experiments.brownian.model.diffusion")}
        symbols={[
          { tex: String.raw`k_\mathrm{B}`, meaning: s("kB"), unit: "J/K" },
          { tex: "T", meaning: s("T"), unit: "K" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\eta = A\,e^{B/(T - C)}`}
        reads={t("experiments.brownian.model.viscosity")}
        symbols={[
          { tex: "A", meaning: s("A"), unit: "mPa·s" },
          { tex: "B", meaning: s("B"), unit: "K" },
          { tex: "C", meaning: s("C"), unit: "K" },
        ]}
      />
      <p>{t("experiments.brownian.model.history")}</p>
    </>
  );
}

function BrownianComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.brownian.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`x_{j+1} = x_j + \sqrt{2\,D\,\Delta t}\;\xi_j`}
        reads={c("step")}
        symbols={[
          { tex: "x_j", meaning: c("xj"), unit: "µm" },
          { tex: String.raw`\Delta t`, meaning: c("dt"), unit: "s" },
          { tex: String.raw`\xi_j`, meaning: c("xi"), unit: "1" },
        ]}
      />
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`\overline{x^2} = \frac{1}{2N}\sum_{i=1}^{N}\left(x_i^2 + y_i^2\right), \qquad \sigma_{\overline{x^2}} = \frac{2\,D\,t}{\sqrt{N}}`}
        reads={c("measured")}
        symbols={[
          { tex: String.raw`\overline{x^2}`, meaning: c("mean"), unit: "µm²" },
          { tex: "N", meaning: c("n"), unit: "1" },
          { tex: "x_i, y_i", meaning: c("xy"), unit: "µm" },
          { tex: String.raw`\sigma_{\overline{x^2}}`, meaning: c("error"), unit: "µm²" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function BrownianTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { radius_um: radius, celsius } = build;
  const chartRows = useMemo(() => {
    // D as it is, and as it would be if the water stayed as thick as at 20 °C
    // and only k_B·T grew: D(20 °C)·T/T(20 °C).
    const at20 = diffusionUm2S(radius, 20);
    return Array.from({ length: WARMEST_C - COLDEST_C + 1 }, (_, i) => {
      const c = COLDEST_C + i;
      return { c, full: diffusionUm2S(radius, c), heat: (at20 * (c + 273.15)) / (20 + 273.15) };
    });
  }, [radius]);
  return (
    <>
      <p>{t("experiments.brownian.sweet.root")}</p>
      <Figures
        tiles={[1, 4, 16].map((seconds) => ({
          key: `s${seconds}`,
          label: t("experiments.brownian.sweet.after", { seconds }),
          value: spreadUm(radius, celsius, seconds),
          digits: 2,
          unit: "µm",
        }))}
      />
      <p>{t("experiments.brownian.sweet.warm")}</p>
      <p className="text-sm text-secondary">{t("experiments.brownian.chart.heat_hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "full", label: t("experiments.brownian.chart.full"), color: hue(LINE_HUE) },
          { key: "heat", label: t("experiments.brownian.chart.heat"), color: hue(HEAT_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.brownian.chart.diffusion")} (µm²/s)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "c",
          title: `${t("experiments.brownian.chart.celsius")} (°C)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}
