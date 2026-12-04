import { useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertBanner, RestartButton, RunPauseButton, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LEAST_DEPTH_M,
  MOST_DEPTH_M,
  MOST_HEATING_K,
  RISEN,
  SEED,
  figures,
  finalAmplitude,
  neutralRayleigh,
  onset,
  shape,
  step,
  type Layer,
  type OilName,
  type Top,
} from "./simulate/convection";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The oil's time against the reader's: real time, tenfold, a minute a second. */
const SPEEDS = [1, 10, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The heating slider's lowest stop above none, K: the thin oil 2 cm deep
 *  moves at two hundredths of a kelvin. */
const LEAST_HEATING_K = 0.01;
/** Past this ε the page says the amplitude equation is stretched: it is the
 *  rolls' law near the threshold, ε small. */
const STRETCHED = 1;
/** The amplitude at which the rolls are drawn at their plainest: the drawing's. */
const PLAIN = 0.5;
/** The side view shows this many pairs of rolls, cut out of the dish. */
const PAIRS = 2;
/** The side view's width and its strips above and below the oil, in its own units. */
const SIDE_W = 400;
const SIDE_TOP = 26;
const LID = 7;
const PLATE = 10;
/** The streamlines drawn in each roll, as shares of the fastest rise. */
const LEVELS = [0.2, 0.5, 0.8];
/** The streamlines are drawn from the shape sampled this finely up the layer. */
const FINE = 120;
/** How fast the dashes run along the streamlines at full strength, units a
 *  second: drawn, not computed. */
const FLOW = 14;
/** The dish from above: its radius in the view's units, and in metres. */
const DISH_R = 80;
const DISH_M = 0.06;
/** The preview heats the page's layer this far past its threshold, a minute a
 *  second, and starts again still every this many seconds. */
const PREVIEW_EPS = 0.3;
const PREVIEW_CYCLE_S = 9;
/** The answer's chart reaches this many times the threshold at least. */
const CHART_REACH = 2.5;
const CHART_POINTS = 200;
const WARM_HUE = 4;
const COOL_HUE = 2;
const LID_HUE = 2;
const OPEN_HUE = 3;

type Build = Pick<Layer, "depth_m" | "oil" | "top">;
const OILS_SHOWN: readonly OilName[] = ["thin", "medium", "thick"];

/** A heating's digits: three below a kelvin, two below ten, one above. */
const kelvinDigits = (k: number) => (k < 1 ? 3 : k < 10 ? 2 : 1);
/** How plainly the rolls are drawn at amplitude `a`, from none at the
 *  disturbance to all at `PLAIN`. */
const plainness = (a: number) => Math.min(1, Math.max(0, (a - SEED) / (PLAIN - SEED)));

/**
 * The convection cells (`experiments.convection`): a layer of oil heated from
 * below, still until Rayleigh's number passes its threshold, then rolls. From
 * the browser port (`simulate/convection.ts`, held to the engine by
 * `simulate.test.ts`): the threshold an eigenvalue problem, the rolls'
 * amplitude the amplitude equation's exact solution. No route.
 */
export function ConvectionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.convection as Layer | undefined) ?? null;
  const [built, setBuilt] = useState<Build | null>(null);
  const [heated, setHeated] = useState<number | null>(null);
  const held = useHeld();
  const build: Build | null = built ?? (start ? { depth_m: start.depth_m, oil: start.oil, top: start.top } : null);
  const heating = heated ?? start?.heating_k ?? 0;
  // A check case's "Set it up": the page's layer with the case's top here;
  // the twin, built anew for it or already in it, takes the heating and
  // starts still.
  useTakeCheckRequest("convection", build, (setting, current) => {
    if (!start) return;
    const next: Build = { depth_m: start.depth_m, oil: start.oil, top: setting.top === "open" ? "open" : "lid" };
    if (!sameBuild(next, current)) setBuilt(next);
    setHeated(settingNumber(setting, "heating_k", heating));
  });
  return (
    <ExhibitFrame
      exhibit="convection"
      atTheExhibit={
        <>
          <p>{t("experiments.convection.at.dish")}</p>
          <p>{t("experiments.convection.at.cells")}</p>
        </>
      }
      whatHappens={<ConvectionModel />}
      computed={<ConvectionComputed />}
      sweetSpot={<ConvectionTrick />}
    >
      {defaults.isPending || !build || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ConvectionPlay
            key={`${build.top}-${build.oil}-${build.depth_m}`}
            layer={{ ...build, heating_k: heating }}
            start={start}
            held={held}
            onHeating={setHeated}
          />
          <ConvectionBuild build={build} heating={heating} onChange={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's layer heated past its threshold, its rolls coming again and again. */
export function ConvectionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.convection as Layer | undefined;
  const layer = useMemo(
    () => (start ? { ...start, heating_k: (1 + PREVIEW_EPS) * figures(start).onset_k } : null),
    [start],
  );
  if (!layer || !start) return <PreviewPending />;
  return <ConvectionPlay layer={layer} start={start} preview paused={paused} />;
}

/** A closed streamline of the roll between `x0` and `x0 + width`, where the
 *  rolls' rise `W(ζ)·sin(π(x − x0)/width)` is `level`: up one side, down the
 *  other, the two meeting where `W = level`. */
function streamline(w: number[], level: number, x0: number, width: number, y: (z: number) => number): string {
  const n = w.length - 1;
  const up: [number, number][] = [];
  const down: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const z = k / n;
    if (w[k] >= level) {
      const s = (Math.asin(level / w[k]) / Math.PI) * width;
      up.push([x0 + s, y(z)]);
      down.push([x0 + width - s, y(z)]);
    }
  }
  if (up.length === 0) return "";
  // Where the loop closes, between the samples: W = level, both sides meet.
  const first = w.findIndex((v) => v >= level);
  const last = n - [...w].reverse().findIndex((v) => v >= level);
  const at = (i: number, j: number) => (i + ((level - w[i]) / (w[j] - w[i])) * (j - i)) / n;
  const bottom = first > 0 ? y(at(first - 1, first)) : y(0);
  const topEnd = last < n ? y(at(last + 1, last)) : y(1);
  const mid = x0 + width / 2;
  const points = [[mid, bottom], ...up, [mid, topEnd], ...down.reverse()];
  return `M${points.map(([x, yy]) => `${x.toFixed(1)} ${yy.toFixed(1)}`).join("L")}Z`;
}

/** The shape sampled `FINE` times up the layer, between the engine's points. */
function finer(values: number[]): number[] {
  const n = values.length - 1;
  return Array.from({ length: FINE + 1 }, (_, k) => {
    const x = (k / FINE) * n;
    const i = Math.min(n - 1, Math.floor(x));
    return values[i] + (values[i + 1] - values[i]) * (x - i);
  });
}

/**
 * The layer from the side, cut out of the dish two roll pairs wide, true to
 * scale: the plate under it, the lid over it (or the air), the oil warm below
 * and cool above, and once the rolls turn, their streamlines and the warm
 * plumes rising between them, drawn as plainly as they are strong.
 */
function SideView({ layer, amplitude, flow }: { layer: Layer; amplitude: number; flow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ids = useId();
  const c = onset(layer.top);
  const profile = useMemo(() => shape(layer.top), [layer.top]);
  const pairM = (2 * Math.PI * layer.depth_m) / c.wavenumber;
  const scale = SIDE_W / (PAIRS * pairM);
  const h = layer.depth_m * scale;
  const y0 = SIDE_TOP + LID;
  const roll = SIDE_W / (2 * PAIRS);
  const loops = useMemo(() => {
    const w = finer(profile.w);
    return Array.from({ length: 2 * PAIRS }, (_, r) =>
      LEVELS.map((level) => streamline(w, level, r * roll, roll, (z) => y0 + h * (1 - z))),
    );
  }, [profile, roll, y0, h]);
  const plain = plainness(amplitude);
  const warmth = Math.min(1, layer.heating_k / MOST_HEATING_K);
  const [warm, cool] = [hue(WARM_HUE), hue(COOL_HUE)];
  return (
    <svg
      viewBox={`0 0 ${SIDE_W} ${y0 + h + PLATE + 2}`}
      role="img"
      aria-label={t("experiments.convection.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <linearGradient id={`${ids}-layer`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={cool} stopOpacity={0.25} />
          <stop offset="1" stopColor={warm} stopOpacity={0.25 + 0.3 * warmth} />
        </linearGradient>
        <linearGradient
          id={`${ids}-plumes`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={2 * roll}
          y2="0"
          spreadMethod="repeat"
        >
          <stop offset="0" stopColor={warm} stopOpacity={0.6} />
          <stop offset="0.25" stopColor={warm} stopOpacity={0} />
          <stop offset="0.5" stopColor={cool} stopOpacity={0.6} />
          <stop offset="0.75" stopColor={cool} stopOpacity={0} />
          <stop offset="1" stopColor={warm} stopOpacity={0.6} />
        </linearGradient>
        <linearGradient id={`${ids}-theta`} x1="0" y1="0" x2="0" y2="1">
          {/* From the top down: a gradient's stops must not run backwards. */}
          {[...profile.theta].reverse().map((v, k) => (
            <stop key={k} offset={k / (profile.theta.length - 1)} stopColor="#fff" stopOpacity={Math.max(0, v)} />
          ))}
        </linearGradient>
        <mask id={`${ids}-mask`}>
          <rect x={0} y={y0} width={SIDE_W} height={h} fill={`url(#${ids}-theta)`} />
        </mask>
      </defs>
      <rect x={0} y={y0} width={SIDE_W} height={h} fill={`url(#${ids}-layer)`} />
      {plain > 0 && (
        <rect
          x={0}
          y={y0}
          width={SIDE_W}
          height={h}
          fill={`url(#${ids}-plumes)`}
          mask={`url(#${ids}-mask)`}
          opacity={plain}
        />
      )}
      {plain > 0 && (
        <g fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="5 4" opacity={0.25 + 0.6 * plain}>
          {loops.map((paths, r) =>
            paths.map((d, j) => <path key={`${r}-${j}`} d={d} strokeDashoffset={r % 2 === 0 ? -flow : flow} />),
          )}
        </g>
      )}
      {layer.top === "lid" ? (
        <rect x={0} y={SIDE_TOP} width={SIDE_W} height={LID} className="fill-current" fillOpacity={0.25} />
      ) : (
        <line x1={0} y1={y0} x2={SIDE_W} y2={y0} stroke={cool} strokeWidth={1} strokeDasharray="2 3" />
      )}
      <rect x={0} y={y0 + h} width={SIDE_W} height={PLATE} fill={warm} fillOpacity={0.2 + 0.7 * warmth} />
      {/* A pair of rolls, measured over the middle one. */}
      <g stroke="currentColor" strokeWidth={1}>
        <line x1={roll} y1={SIDE_TOP - 6} x2={3 * roll} y2={SIDE_TOP - 6} />
        <line x1={roll} y1={SIDE_TOP - 10} x2={roll} y2={SIDE_TOP - 2} />
        <line x1={3 * roll} y1={SIDE_TOP - 10} x2={3 * roll} y2={SIDE_TOP - 2} />
      </g>
      <text x={2 * roll} y={SIDE_TOP - 9} textAnchor="middle" fontSize={12} className="fill-current">
        {`${formatNumber(pairM * 1000, 1, locale)} mm`}
      </text>
      <text x={4} y={SIDE_TOP - 9} fontSize={12} className="fill-current">
        {`d = ${formatNumber(layer.depth_m * 1000, 1, locale)} mm`}
      </text>
    </svg>
  );
}

/** The whole dish from above, true to scale: the oil, and once the rolls
 *  turn, their stripes, warm where the oil rises and cool where it sinks. */
function TopView({ layer, amplitude }: { layer: Layer; amplitude: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const ids = useId();
  const f = figures(layer);
  const period = f.pair_width_m * (DISH_R / DISH_M);
  const plain = plainness(amplitude);
  const [warm, cool] = [hue(WARM_HUE), hue(COOL_HUE)];
  return (
    <svg
      viewBox={`${-DISH_R - 6} ${-DISH_R - 6} ${2 * DISH_R + 12} ${2 * DISH_R + 12}`}
      role="img"
      aria-label={t("experiments.convection.view_top")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <defs>
        <clipPath id={`${ids}-dish`}>
          <circle r={DISH_R} />
        </clipPath>
        <linearGradient
          id={`${ids}-stripes`}
          gradientUnits="userSpaceOnUse"
          x1={-period / 2}
          y1="0"
          x2={period / 2}
          y2="0"
          spreadMethod="repeat"
        >
          <stop offset="0" stopColor={cool} stopOpacity={0.75} />
          <stop offset="0.25" stopColor={cool} stopOpacity={0} />
          <stop offset="0.5" stopColor={warm} stopOpacity={0.75} />
          <stop offset="0.75" stopColor={warm} stopOpacity={0} />
          <stop offset="1" stopColor={cool} stopOpacity={0.75} />
        </linearGradient>
      </defs>
      <circle r={DISH_R} fill={warm} fillOpacity={0.12} />
      {plain > 0 && (
        <rect
          x={-DISH_R}
          y={-DISH_R}
          width={2 * DISH_R}
          height={2 * DISH_R}
          fill={`url(#${ids}-stripes)`}
          clipPath={`url(#${ids}-dish)`}
          opacity={plain}
        />
      )}
      <circle r={DISH_R} fill="none" stroke="currentColor" strokeWidth={2.5} />
      {layer.top === "lid" && (
        <circle r={DISH_R + 3} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
      )}
    </svg>
  );
}

/** Rayleigh's number against its threshold, as a bar: the threshold at the
 *  middle, twice it at the end. */
function Meter({ rayleigh, critical }: { rayleigh: number; critical: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const share = Math.min(1, rayleigh / (2 * critical));
  const past = rayleigh > critical;
  return (
    <svg
      viewBox="0 0 200 34"
      role="meter"
      aria-label={t("experiments.convection.play.meter")}
      aria-valuemin={0}
      aria-valuemax={Math.round(2 * critical)}
      aria-valuenow={Math.round(rayleigh)}
      aria-valuetext={t("experiments.convection.play.meter_value", {
        ra: formatNumber(rayleigh, 0, locale),
        critical: formatNumber(critical, 0, locale),
      })}
      className="w-full max-w-xs text-muted"
    >
      <rect x={0} y={10} width={200} height={10} rx={3} className="fill-current" fillOpacity={0.15} />
      <rect x={0} y={10} width={200 * share} height={10} rx={3} fill={hue(past ? WARM_HUE : COOL_HUE)} />
      <line x1={100} y1={5} x2={100} y2={25} stroke="currentColor" strokeWidth={1.5} />
      <text x={100} y={33} textAnchor="middle" fontSize={8} className="fill-current">
        {`Ra_c = ${formatNumber(critical, 0, locale)}`}
      </text>
    </svg>
  );
}

interface Sim {
  amplitude: number;
  /** The oil's time since it started still, s. */
  t: number;
  /** How far the dashes have run, the drawing's units. */
  flow: number;
  /** The preview's clock, s. */
  cycle: number;
}

const still = (): Sim => ({ amplitude: SEED, t: 0, flow: 0, cycle: 0 });

function ConvectionPlay({
  layer,
  start,
  held,
  onHeating,
  preview = false,
  paused = false,
}: { layer: Layer; start: Layer; held?: Held; onHeating?: (k: number) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const sim = useRef<Sim>(still());
  const [view, setView] = useState<Sim>(still);
  const [speed, setSpeed] = useState<Speed>(60);
  const { running, setRunning } = useRunning({ preview, paused });
  const f = useMemo(() => figures(layer), [layer]);
  const restart = () => {
    sim.current = still();
    setView(still());
  };

  // A check case: the case's heating, the oil still again, and the clock on.
  useCheckSetting("convection", (setting) => {
    if (preview) return false;
    const top: Top = setting.top === "open" ? "open" : "lid";
    if (top !== layer.top || layer.depth_m !== start.depth_m || layer.oil !== start.oil) return false;
    onHeating?.(settingNumber(setting, "heating_k", layer.heating_k));
    restart();
    setRunning(true);
    return true;
  });

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (preview) {
      s.cycle += dt;
      if (s.cycle > PREVIEW_CYCLE_S) Object.assign(s, still());
    }
    const oil = dt * (preview ? 60 : speed);
    s.amplitude = step(s.amplitude, f.epsilon, oil / f.settle_s);
    s.t += oil;
    s.flow = (s.flow + dt * FLOW * plainness(s.amplitude)) % 9;
    if (held && !held.shown && f.epsilon > 0 && s.amplitude >= RISEN * f.final) held.show();
    setView({ ...s });
  });

  const views = (
    <div className="view-group mx-auto grid w-full grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <SideView layer={layer} amplitude={view.amplitude} flow={view.flow} />
      <div className="mx-auto w-full max-w-[14rem] sm:max-w-none">
        <TopView layer={layer} amplitude={view.amplitude} />
      </div>
    </div>
  );
  if (preview) return views;

  const heat = (k: number) => onHeating?.(Math.min(MOST_HEATING_K, Math.max(0, k)));
  return (
    <WidgetCard
      title={t("experiments.convection.play.title")}
      hint={t("experiments.convection.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.convection.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.convection.play.heating")}
            unit="K"
            value={layer.heating_k}
            min={LEAST_HEATING_K}
            max={MOST_HEATING_K}
            step={0.01}
            digits={kelvinDigits(layer.heating_k)}
            log
            zeroStop
            marks={
              f.onset_k <= MOST_HEATING_K
                ? [{ value: f.onset_k, label: t("experiments.convection.play.threshold") }]
                : undefined
            }
            hint={t("experiments.convection.play.heating_hint")}
            onChange={(k) => {
              heat(k);
              setRunning(true);
            }}
          />
          <Meter rayleigh={f.rayleigh} critical={f.critical} />
          {f.onset_k > MOST_HEATING_K && (
            <AlertBanner tone="info">
              {t("experiments.convection.play.out_of_reach", {
                onset: formatNumber(f.onset_k, 0, locale),
                most: formatNumber(MOST_HEATING_K, 0, locale),
              })}
            </AlertBanner>
          )}
          {f.epsilon > STRETCHED && (
            <AlertBanner tone="warning">
              {t("experiments.convection.play.far", { times: formatNumber(f.rayleigh / f.critical, 1, locale) })}
            </AlertBanner>
          )}
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => (s === 60 ? t("experiments.convection.play.minute") : t(`experiments.play.speeds.${s}`))}
          />
          <RestartButton onClick={restart} labels={{ restart: t("experiments.convection.play.still") }} />
          <Figures
            tiles={[
              { key: "ra", label: t("experiments.convection.play.rayleigh"), value: f.rayleigh, digits: 0 },
              {
                key: "onset",
                label: t("experiments.convection.play.onset"),
                value: f.onset_k,
                digits: kelvinDigits(f.onset_k),
                unit: "K",
              },
              { key: "amp", label: t("experiments.convection.play.amplitude"), value: view.amplitude, digits: 2 },
              {
                key: "time",
                label: t("experiments.convection.play.time"),
                value: view.t / 60,
                digits: 1,
                unit: "min",
              },
            ]}
          />
        </div>
      </div>
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm font-medium text-primary" role="status">
            {t("experiments.convection.play.verdict", {
              critical: formatNumber(f.critical, 0, locale),
              onset: formatNumber(f.onset_k, kelvinDigits(f.onset_k), locale),
            })}
          </p>
          <AmplitudeChart layer={layer} amplitude={view.amplitude} />
        </HeldAnswer>
      )}
    </WidgetCard>
  );
}

/** Where the rolls settle against Rayleigh's number, none to the threshold
 *  and √ε past it; the layer now as a point, lagging while its rolls grow. */
function AmplitudeChart({ layer, amplitude }: { layer: Layer; amplitude: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(layer);
  const reach = Math.max(CHART_REACH * f.critical, 1.1 * f.rayleigh);
  const rows = useMemo(() => {
    const grid = [...Array.from({ length: CHART_POINTS + 1 }, (_, k) => (k / CHART_POINTS) * reach), f.critical];
    return grid.sort((a, b) => a - b).map((ra) => ({ ra, final: finalAmplitude(ra / f.critical - 1) }));
  }, [reach, f.critical]);
  return (
    <figure className="space-y-1">
      <SeriesChart
        rows={rows}
        series={[{ key: "final", label: t("experiments.convection.chart.final"), color: hue(WARM_HUE) }]}
        axes={[
          {
            id: "y",
            title: t("experiments.convection.chart.final"),
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "ra", title: t("experiments.convection.chart.ra"), format: (v) => formatNumber(v, 0, locale) }}
        references={[{ axis: "x", value: f.critical, label: t("experiments.convection.play.threshold") }]}
        markers={[{ x: f.rayleigh, y: amplitude, label: t("experiments.convection.chart.here") }]}
      />
      <figcaption className="text-center text-caption text-muted">
        {t("experiments.convection.chart.caption")}
      </figcaption>
    </figure>
  );
}

/** The dish: the oil's depth, which oil, the lid on or off. */
function ConvectionBuild({
  build,
  heating,
  onChange,
}: {
  build: Build;
  heating: number;
  onChange: (next: Build) => void;
}) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.convection.change.${key}`);
  const f = figures({ ...build, heating_k: heating });
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("depth")}
          unit="mm"
          value={build.depth_m * 1000}
          min={LEAST_DEPTH_M * 1000}
          max={MOST_DEPTH_M * 1000}
          step={0.5}
          digits={1}
          hint={c("depth_hint")}
          onChange={(mm) => onChange({ ...build, depth_m: Math.min(MOST_DEPTH_M, Math.max(LEAST_DEPTH_M, mm / 1000)) })}
        />
        <ToggleGroup
          label={c("oil")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={build.oil}
          onChange={(v: OilName) => onChange({ ...build, oil: v })}
          options={OILS_SHOWN.map((name) => ({ value: name, label: c(`oils.${name}`) }))}
        />
        <Switch
          label={c("lid")}
          description={c("lid_hint")}
          checked={build.top === "lid"}
          onCheckedChange={(on: boolean) => onChange({ ...build, top: on ? "lid" : "open" })}
        />
        {build.top === "open" && <AlertBanner tone="info">{c("open")}</AlertBanner>}
      </div>
      <Figures
        tiles={[
          { key: "onset", label: c("onset"), value: f.onset_k, digits: kelvinDigits(f.onset_k), unit: "K" },
          { key: "pair", label: c("pair"), value: f.pair_width_m * 1000, digits: 1, unit: "mm" },
          { key: "settle", label: c("settle"), value: f.settle_s, digits: 1, unit: "s" },
          { key: "prandtl", label: c("prandtl"), value: f.prandtl, digits: 0 },
        ]}
      />
    </WidgetCard>
  );
}

function ConvectionModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.convection.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.convection.model.intro")}</p>
      <Equation
        tex={String.raw`\mathrm{Ra} = \frac{g\,\alpha\,\Delta T\,d^3}{\nu\,\kappa}`}
        reads={t("experiments.convection.model.rayleigh")}
        symbols={[
          { tex: String.raw`\mathrm{Ra}`, meaning: s("ra") },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/K" },
          { tex: String.raw`\Delta T`, meaning: s("dt"), unit: "K" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "m²/s" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "m²/s" },
        ]}
      />
      <p>{t("experiments.convection.model.threshold")}</p>
      <Equation
        tex={String.raw`\left(D^2 - a^2\right)^3 W = -a^2\,\mathrm{Ra}\,W, \qquad W = DW = \left(D^2 - a^2\right)^2 W = 0 \ \text{at a lid or the bottom}`}
        reads={t("experiments.convection.model.neutral")}
        symbols={[
          { tex: "W", meaning: s("w") },
          { tex: "D = d/dz", meaning: s("dz") },
          { tex: "z", meaning: s("z") },
          { tex: "a = k\\,d", meaning: s("a") },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{t("experiments.convection.model.growth")}</p>
      <Equation
        tex={String.raw`\tau_0\,\frac{dA}{dt} = \varepsilon A - A^3, \qquad \varepsilon = \frac{\mathrm{Ra}}{\mathrm{Ra}_c} - 1, \qquad A \to \sqrt{\varepsilon}`}
        reads={t("experiments.convection.model.amplitude")}
        symbols={[
          { tex: "A", meaning: s("amp") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau_0`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: String.raw`\mathrm{Ra}_c`, meaning: s("ra_c") },
        ]}
      />
      <p>{t("experiments.convection.model.time")}</p>
      <p>{t("experiments.convection.model.left_out")}</p>
    </>
  );
}

/** How the page finds the threshold and steps the rolls. */
function ConvectionComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.convection.computed.${key}`);
  const s = (key: string) => t(`experiments.convection.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`W(z) = \cos q_0 z + B\cosh q z + \bar B\cosh \bar q z, \qquad q_0 = a\sqrt{\lambda - 1}, \quad q^2 = a^2\left(1 + \tfrac{\lambda}{2} + i\,\tfrac{\sqrt 3}{2}\lambda\right), \quad \mathrm{Ra} = \lambda^3 a^4`}
        reads={c("modes")}
        symbols={[
          { tex: String.raw`q_0, q`, meaning: s("q") },
          { tex: "B", meaning: s("b") },
          { tex: String.raw`\lambda`, meaning: s("lambda") },
        ]}
      />
      <Equation
        tex={String.raw`\tau_0 = \frac{\langle \Theta^2 \rangle + \big(\langle W'^2 \rangle + a^2 \langle W^2 \rangle\big)/(\mathrm{Pr}\,\mathrm{Ra}_c\,a^2)}{\langle W \Theta \rangle}\;\frac{d^2}{\kappa}, \qquad \Theta = \frac{\left(D^2 - a^2\right)^2 W}{a^2\,\mathrm{Ra}_c}, \qquad \mathrm{Pr} = \frac{\nu}{\kappa}`}
        reads={c("time")}
        symbols={[
          { tex: String.raw`\Theta`, meaning: s("theta") },
          { tex: String.raw`\langle\,\cdot\,\rangle`, meaning: s("mean") },
          { tex: String.raw`\mathrm{Pr}`, meaning: s("pr") },
        ]}
      />
      <Equation
        tex={String.raw`A(t + \Delta t)^{-2} = A(t)^{-2}\,e^{-2\varepsilon \Delta t/\tau_0} + \frac{1 - e^{-2\varepsilon \Delta t/\tau_0}}{\varepsilon}`}
        reads={c("step")}
        symbols={[{ tex: String.raw`\Delta t`, meaning: s("frame"), unit: "s" }]}
      />
      <p>{c("drawing")}</p>
    </>
  );
}

/** The neutral curves, under a lid and open, over the width of a roll pair:
 *  every width has its threshold, and the lowest decides. */
function ConvectionTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 81 }, (_, k) => {
        const width = 1 + (4 * k) / 80;
        const a = (2 * Math.PI) / width;
        return { width, lid: neutralRayleigh("lid", a), open: neutralRayleigh("open", a) };
      }),
    [],
  );
  const lid = onset("lid");
  const open = onset("open");
  return (
    <>
      <p>{t("experiments.convection.sweet.trick")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[
            { key: "lid", label: t("experiments.convection.trick.lid"), color: hue(LID_HUE) },
            { key: "open", label: t("experiments.convection.trick.open"), color: hue(OPEN_HUE) },
          ]}
          axes={[
            {
              id: "y",
              title: t("experiments.convection.trick.ra"),
              format: (v) => formatNumber(v, 0, locale),
              domain: [0, 6000],
            },
          ]}
          x={{
            key: "width",
            title: t("experiments.convection.trick.width"),
            format: (v) => formatNumber(v, 1, locale),
          }}
          markers={[
            { x: (2 * Math.PI) / lid.wavenumber, y: lid.rayleigh, label: formatNumber(lid.rayleigh, 0, locale) },
            { x: (2 * Math.PI) / open.wavenumber, y: open.rayleigh, label: formatNumber(open.rayleigh, 0, locale) },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.convection.trick.caption")}
        </figcaption>
      </figure>
      <p>{t("experiments.convection.sweet.numbers")}</p>
      <p>{t("experiments.convection.sweet.sources")}</p>
    </>
  );
}
