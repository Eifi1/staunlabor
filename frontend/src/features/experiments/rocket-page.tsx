import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Rocket as RocketIcon, RotateCcw } from "lucide-react";
import { Button, LoadingState, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rocket";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { CHART_FILLS, RocketBuild, RocketComputed, RocketModel, RocketTrick } from "./rocket-sections";
import { HUE, RocketView, bar } from "./rocket-views";
import {
  AIR_PA,
  MOST_FILL,
  WATER_KG_M3,
  advance,
  apogee,
  bestFill,
  launch,
  pressurePa,
  waterKg,
  type Flight,
  type Rocket,
} from "./simulate/rocket";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and two slow motions: the water is out in a tenth of a second. */
const SPEEDS = [1, 0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];

/** The preview: a launch at real time, and a second on the ground before the next. */
const PREVIEW_REST_S = 1;

/** The flight column's top: the smallest of 1, 2, 5 × 10ⁿ m above the best
 *  climb this bottle and pressure allow, so every fill's flight fits. */
function columnTop(best: number): number {
  for (let power = 1; power < 1e6; power *= 10) {
    for (const m of [1, 2, 5]) if (m * power >= best * 1.1) return m * power;
  }
  return 1e6;
}

/** The build a check case's setting asks for, the rest as `rocket`. */
function rocketOf(rocket: Rocket, setting: CheckSetting): Rocket {
  return {
    volume_m3: settingNumber(setting, "volume_m3", rocket.volume_m3),
    fill: settingNumber(setting, "fill", rocket.fill),
    gauge_pa: settingNumber(setting, "gauge_pa", rocket.gauge_pa),
    nozzle_m: settingNumber(setting, "nozzle_m", rocket.nozzle_m),
    dry_kg: settingNumber(setting, "dry_kg", rocket.dry_kg),
    diameter_m: settingNumber(setting, "diameter_m", rocket.diameter_m),
    drag: settingNumber(setting, "drag", rocket.drag),
    exponent: settingNumber(setting, "exponent", rocket.exponent),
  };
}

/** The height every fill climbs to with the air pulse and without, and the
 *  best fill of each: some 150 launches, flown again when the build or the
 *  pressure changes, never when only the fill does. */
interface Curve {
  rows: { fill: number; pulse: number; bare: number }[];
  best: [number, number];
  bestBare: [number, number];
}

function curveOf(build: Rocket): Curve {
  return {
    rows: CHART_FILLS.map((fill) => ({
      fill: fill * 100,
      pulse: apogee({ ...build, fill }),
      bare: apogee({ ...build, fill }, false),
    })),
    best: bestFill(build),
    bestBare: bestFill(build, false),
  };
}

/**
 * The water rocket (`experiments.rocket`): a bottle with some water, pumped
 * up and launched, flown by the browser port (`simulate/rocket.ts`, held to
 * the engine by `simulate.test.ts`) step by step as the page's clock runs; the
 * chart of the height against the fill flies the bottle at every fill. No route.
 */
export function RocketPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  // The build and the fill apart: the chart is flown again for a new build or
  // pressure, not for a new fill.
  const [built, setBuilt] = useState<Rocket | null>(null);
  const [fillHere, setFill] = useState<number | null>(null);
  const build = built ?? defaults.data?.rocket ?? null;
  const rocket = build ? { ...build, fill: fillHere ?? build.fill } : null;
  const held = useHeld();
  // A check case's "Set it up": the build and the fill here; the play, built
  // anew for it, launches.
  useTakeCheckRequest("rocket", rocket, (setting, current) => {
    const next = rocketOf(current, setting);
    if (!sameBuild(next, current)) {
      setBuilt(next);
      setFill(next.fill);
    }
  });
  const flown = useDeferredValue(build);
  const curve = useMemo(() => (flown ? curveOf(flown) : null), [flown]);
  return (
    <ExhibitFrame
      exhibit="rocket"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rocket.at.build")}</p>
          <p>{t("experiments.rocket.at.launch")}</p>
          <p>{t("experiments.rocket.at.question")}</p>
        </>
      }
      whatHappens={<RocketModel />}
      computed={<RocketComputed />}
      sweetSpot={build ? <RocketTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build || !rocket || !curve ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new bottle or filling stands on the launcher again. */}
          <RocketPlay
            key={JSON.stringify(rocket)}
            rocket={rocket}
            curve={curve}
            top={columnTop(curve.best[1])}
            held={held}
            onFill={setFill}
            onPressure={(gauge) => setBuilt({ ...build, gauge_pa: gauge })}
          />
          <RocketBuild rocket={rocket} onRocket={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's bottle launched, flown and landed, again and again. */
export function RocketPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const rocket = defaults.data?.rocket;
  // The card flies the page's bottle alone: its scale from its own climb, no chart.
  const top = useMemo(() => (rocket ? columnTop(apogee(rocket)) : null), [rocket]);
  return rocket && top ? <RocketPlay rocket={rocket} top={top} preview paused={paused} /> : <PreviewPending />;
}

interface Sim {
  flight: Flight;
  clock: number;
  peak: number;
  /** Whether the reader has launched since the bottle stood on the launcher. */
  launched: boolean;
  /** The preview's wait on the ground before the next launch. */
  rested: number;
}

interface Shown {
  flight: Flight;
  peak: number;
  launched: boolean;
}

function RocketPlay({
  rocket,
  curve,
  top,
  held,
  onFill,
  onPressure,
  preview = false,
  paused = false,
}: {
  rocket: Rocket;
  /** The chart's launches; none in a preview. */
  curve?: Curve;
  /** The flight column's top, m. */
  top: number;
  held?: Held;
  onFill?: (fill: number) => void;
  onPressure?: (gaugePa: number) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [first] = useState<Sim>(() => ({ flight: launch(rocket), clock: 0, peak: 0, launched: preview, rested: 0 }));
  const sim = useRef<Sim>(first);
  const [shown, setShown] = useState<Shown>({ flight: first.flight, peak: 0, launched: first.launched });
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const here = useMemo(() => apogee(rocket), [rocket]);

  const show = () => setShown({ flight: sim.current.flight, peak: sim.current.peak, launched: sim.current.launched });
  const start = () => {
    sim.current = { flight: launch(rocket), clock: 0, peak: 0, launched: true, rested: 0 };
    show();
    setRunning(true);
  };
  const reset = () => {
    sim.current = { flight: launch(rocket), clock: 0, peak: 0, launched: false, rested: 0 };
    show();
    setRunning(false);
  };

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (s.flight.phase === "landed") {
      if (!preview) return;
      // The preview rests on the ground, then launches again.
      s.rested += dt;
      if (s.rested < PREVIEW_REST_S) return;
      sim.current = { flight: launch(rocket), clock: 0, peak: 0, launched: true, rested: 0 };
      show();
      return;
    }
    if (!s.launched) return;
    s.clock += dt * speed;
    s.flight = advance(rocket, s.flight, s.clock);
    s.peak = Math.max(s.peak, s.flight.y_m);
    if (s.flight.phase === "landed" && !preview) {
      setRunning(false);
      held?.show();
    }
    show();
  });

  // The case's launch: the bottle the case built, on the launcher, let go.
  useCheckSetting("rocket", (setting) => {
    if (preview || !sameBuild(rocketOf(rocket, setting), rocket)) return false;
    start();
    return true;
  });

  const views = <RocketView rocket={rocket} flight={shown.flight} peak={shown.peak} top={top} />;
  if (preview) return views;

  const { flight } = shown;
  const water = waterKg(rocket, flight);
  const gauge = Math.max(0, pressurePa(rocket, flight.air_m3, flight.air_kg) - AIR_PA);
  const series = [
    { key: "pulse", label: t("experiments.rocket.chart.pulse"), color: hue(HUE.pulse) },
    { key: "bare", label: t("experiments.rocket.chart.bare"), color: hue(HUE.bare), dashed: true },
  ];
  return (
    <WidgetCard
      title={t("experiments.rocket.play.title")}
      hint={t("experiments.rocket.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button size="sm" variant="accent" onClick={start}>
            <RocketIcon className="size-4" aria-hidden />
            {t("experiments.rocket.play.launch")}
          </Button>
          <IconAction icon={RotateCcw} label={t("experiments.rocket.play.again")} variant="secondary" onClick={reset} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rocket.play.caption", { top: formatNumber(top, 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.rocket.play.fill")}
            unit="%"
            value={rocket.fill * 100}
            min={0}
            max={MOST_FILL * 100}
            step={1}
            digits={0}
            hint={t("experiments.rocket.play.fill_hint", {
              ml: formatNumber(rocket.fill * rocket.volume_m3 * 1e6, 0, locale),
            })}
            onChange={(v) => onFill?.(Math.min(MOST_FILL, Math.max(0, v / 100)))}
          />
          <SliderField
            label={t("experiments.rocket.play.pressure")}
            unit="bar"
            value={bar(rocket.gauge_pa)}
            min={0.5}
            max={8}
            step={0.1}
            digits={1}
            hint={t("experiments.rocket.play.pressure_hint")}
            onChange={(v) => onPressure?.(Math.min(10, Math.max(0.1, v)) * 1e5)}
          />
          <p className="text-sm text-secondary" role="status">
            {flight.phase === "landed"
              ? t("experiments.rocket.play.landed", {
                  time: formatNumber(flight.t_s, 1, locale),
                  height: formatNumber(shown.peak, 1, locale),
                })
              : shown.launched
                ? t(`experiments.rocket.play.phase.${flight.phase}`)
                : t("experiments.rocket.play.ready", {
                    ml: formatNumber((water * 1e6) / WATER_KG_M3, 0, locale),
                    bar: formatNumber(bar(rocket.gauge_pa), 1, locale),
                  })}
          </p>
          <Figures
            tiles={[
              { key: "time", label: t("experiments.rocket.play.time"), value: flight.t_s, digits: 2, unit: "s" },
              { key: "height", label: t("experiments.rocket.play.height"), value: flight.y_m, digits: 1, unit: "m" },
              { key: "speed", label: t("experiments.rocket.play.speed"), value: flight.v_m_s, digits: 1, unit: "m/s" },
              { key: "peak", label: t("experiments.rocket.play.peak"), value: shown.peak, digits: 1, unit: "m" },
              { key: "water", label: t("experiments.rocket.play.water"), value: water * 1000, digits: 0, unit: "g" },
              { key: "gauge", label: t("experiments.rocket.play.gauge"), value: bar(gauge), digits: 2, unit: "bar" },
            ]}
          />
        </div>
      </div>
      {held && curve && (
        <HeldAnswer held={held}>
          <figure className="space-y-1">
            <SeriesChart
              rows={curve.rows}
              series={series}
              axes={[
                {
                  id: "y",
                  title: `${t("experiments.rocket.chart.height")} (m)`,
                  format: (v) => formatNumber(v, 0, locale),
                  includeZero: true,
                },
              ]}
              x={{
                key: "fill",
                title: `${t("experiments.rocket.chart.fill")} (%)`,
                format: (v) => formatNumber(v, 0, locale),
              }}
              references={[
                {
                  axis: "x",
                  value: curve.best[0] * 100,
                  label: t("experiments.rocket.chart.best", { fill: formatNumber(curve.best[0] * 100, 0, locale) }),
                  tone: "success",
                },
              ]}
              markers={[{ x: rocket.fill * 100, y: here, label: t("experiments.rocket.chart.here") }]}
            />
            <StaticLegend entries={seriesLegendEntries(series)} />
            <figcaption className="text-caption text-muted">
              {t("experiments.rocket.chart.caption", {
                best: formatNumber(curve.best[0] * 100, 0, locale),
                height: formatNumber(curve.best[1], 1, locale),
                bare: formatNumber(curve.bestBare[0] * 100, 0, locale),
                bare_height: formatNumber(curve.bestBare[1], 1, locale),
              })}
            </figcaption>
          </figure>
        </HeldAnswer>
      )}
    </WidgetCard>
  );
}
