import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertBanner, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import {
  type Build,
  ConvectionBuild,
  ConvectionComputed,
  ConvectionModel,
  ConvectionTrick,
  kelvinDigits,
} from "./convection-sections";
import { COOL_HUE, SideView, TopView, WARM_HUE, plainness } from "./convection-views";
import { CHECKS } from "./checks/convection";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_HEATING_K,
  RISEN,
  SEED,
  figures,
  finalAmplitude,
  step,
  type Layer,
  type Top,
} from "./simulate/convection";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The oil's time against the reader's: real time, tenfold, a minute a second. */
const SPEEDS = [1, 10, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The heating slider's lowest stop above none, K: the thin oil 2 cm deep
 *  moves at two hundredths of a kelvin. */
const LEAST_HEATING_K = 0.01;
/** Past this ε the page says the amplitude equation is stretched: it is the
 *  rolls' law near the threshold, ε small. */
const STRETCHED = 1;
/** How fast the dashes run along the streamlines at full strength, units a
 *  second: drawn, not computed. */
const FLOW = 14;
/** The preview heats the page's layer this far past its threshold, a minute a
 *  second, and starts again still every this many seconds. */
const PREVIEW_EPS = 0.3;
const PREVIEW_CYCLE_S = 9;
/** The answer's chart reaches this many times the threshold at least. */
const CHART_REACH = 2.5;
const CHART_POINTS = 200;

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
      checks={CHECKS}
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
