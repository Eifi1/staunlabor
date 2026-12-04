import { useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Rocket as RocketIcon, RotateCcw } from "lucide-react";
import { Button, LoadingState, RunPauseButton, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_PA,
  MOST_FILL,
  WATER_KG_M3,
  advance,
  apogee,
  bestFill,
  figures,
  idealDv,
  jetSpeed,
  launch,
  mostFill,
  pressurePa,
  tsiolkovsky,
  waterKg,
  type Flight,
  type Rocket,
} from "./simulate/rocket";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and two slow motions: the water is out in a tenth of a second. */
const SPEEDS = [1, 0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];

/** The preview: a launch at real time, and a second on the ground before the next. */
const PREVIEW_REST_S = 1;

/** The charts against the fill: every 2.5 % of the bottle, some 80 launches
 *  for the height's two lines, 39 pushes for the trick's. */
const CHART_FILLS = Array.from({ length: 39 }, (_, k) => Math.min(MOST_FILL, k * 0.025));

const HUE = { water: 0, pulse: 0, bare: 2, ideal: 0, first: 3, last: 1 } as const;
const PUFF = "#c8ced6";

/** The flight column's top: the smallest of 1, 2, 5 × 10ⁿ m above the best
 *  climb this bottle and pressure allow, so every fill's flight fits. */
function columnTop(best: number): number {
  for (let power = 1; power < 1e6; power *= 10) {
    for (const m of [1, 2, 5]) if (m * power >= best * 1.1) return m * power;
  }
  return 1e6;
}

const bar = (pa: number) => pa / 1e5;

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

/** The bottle up close, upside down, its neck the nozzle: the water in it,
 *  the jet or the air's puff below it, the launcher while it stands there;
 *  beside it the flight, the height on a scale and the highest point so far. */
function RocketView({ rocket, flight, peak, top }: { rocket: Rocket; flight: Flight; peak: number; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const water = hue(HUE.water);
  const share = waterKg(rocket, flight) / (WATER_KG_M3 * rocket.volume_m3);
  const gauge = Math.max(0, pressurePa(rocket, flight.air_m3, flight.air_kg) - AIR_PA);
  const onPad = flight.y_m === 0 && flight.phase !== "landed" && flight.phase !== "fall";
  // The bottle: its nose up at 34, its body from 62 to 178, the shoulder to the neck at 198–212.
  const neck = { top: 198, bottom: 212 };
  const body = { top: 62, bottom: 178, left: 34, right: 86 };
  const level = neck.bottom - share * (neck.bottom - body.top);
  const outline = `M ${body.left} ${body.top} Q 60 34 ${body.right} ${body.top} V ${body.bottom} L 66 ${neck.top} V ${neck.bottom} H 54 V ${neck.top} L ${body.left} ${body.bottom} Z`;
  const jet = flight.phase === "water" && flight.t_s > 0 ? jetSpeed(gauge + AIR_PA) : 0;
  const jetLength = Math.min(40, jet * 1.4);
  // The flight: the ground at 240, the scale's top at 30.
  const ground = 240;
  const scale = (ground - 30) / top;
  const y = (m: number) => ground - Math.min(m, top) * scale;
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => k * top);
  const falling = flight.phase === "fall" || flight.phase === "landed";
  const ry = y(flight.y_m);
  return (
    <svg
      viewBox="0 0 320 256"
      role="img"
      aria-label={t("experiments.rocket.view", {
        height: formatNumber(flight.y_m, 1, locale),
        water: formatNumber(waterKg(rocket, flight) * 1000, 0, locale),
      })}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      <defs>
        <clipPath id={clip}>
          <path d={outline} />
        </clipPath>
      </defs>
      {/* The bottle up close. */}
      <rect
        x={0}
        y={level}
        width={120}
        height={neck.bottom - level}
        fill={water}
        opacity={0.5}
        clipPath={`url(#${clip})`}
      />
      <path d={outline} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {/* Its nose over the bottle's bottom, and three fins, the middle one edge on. */}
      <path
        d={`M ${body.left} ${body.top + 6} C ${body.left} 40 50 18 60 12 C 70 18 ${body.right} 40 ${body.right} ${body.top + 6} Z`}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <path
        d={`M ${body.left} 150 L 18 196 H ${body.left} Z M ${body.right} 150 L 102 196 H ${body.right} Z`}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
      />
      <line x1={60} x2={60} y1={168} y2={196} stroke="currentColor" strokeWidth={3} strokeOpacity={0.4} />
      {jetLength > 0 && (
        <path
          d={`M 55 ${neck.bottom} L 66 ${neck.bottom} L ${64 + jetLength / 8} ${neck.bottom + jetLength} L ${56 - jetLength / 8} ${neck.bottom + jetLength} Z`}
          fill={water}
          opacity={0.75}
        />
      )}
      {flight.phase === "air" && (
        <g fill={PUFF} opacity={0.8}>
          <circle cx={60} cy={neck.bottom + 10} r={9} />
          <circle cx={52} cy={neck.bottom + 22} r={8} />
          <circle cx={69} cy={neck.bottom + 24} r={9} />
        </g>
      )}
      {onPad && (
        <path
          d={`M 58 ${neck.top + 4} V 236 M 30 236 H 90 M 42 236 L 58 222 L 74 236`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
      <text x={60} y={252} fontSize={10} textAnchor="middle" fill="currentColor">
        {`${formatNumber(bar(gauge), 1, locale)} bar · ${formatNumber(waterKg(rocket, flight) * 1000, 0, locale)} ml`}
      </text>
      {/* The flight. */}
      <line x1={140} x2={312} y1={ground} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <line x1={172} x2={172} y1={y(0)} y2={y(top)} stroke="currentColor" strokeOpacity={0.4} />
      {ticks.map((m) => (
        <g key={m}>
          <line x1={168} x2={172} y1={y(m)} y2={y(m)} stroke="currentColor" />
          <text x={165} y={y(m) + 3} fontSize={9} textAnchor="end" fill="currentColor">
            {`${formatNumber(m, 0, locale)} m`}
          </text>
        </g>
      ))}
      {peak > 0.05 && (
        <g>
          <line
            x1={176}
            x2={312}
            y1={y(peak)}
            y2={y(peak)}
            stroke="currentColor"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
          <text x={312} y={y(peak) - 3} fontSize={9} textAnchor="end" fill="currentColor">
            {`${formatNumber(peak, 1, locale)} m`}
          </text>
        </g>
      )}
      {/* The rocket, its nose up on the way up and down on the way down. */}
      <g transform={`translate(236 ${ry - 10})${falling ? " rotate(180 0 5)" : ""}`}>
        <path d="M -4 0 Q 0 -9 4 0 V 14 H -4 Z" fill={water} fillOpacity={0.5} stroke="currentColor" strokeWidth={1} />
        <path d="M -4 9 L -8 15 H -4 Z M 4 9 L 8 15 H 4 Z" className="fill-current" />
      </g>
      {flight.y_m > top && (
        <text x={236} y={22} fontSize={9} textAnchor="middle" fill="currentColor">
          {`↑ ${formatNumber(flight.y_m, 1, locale)} m`}
        </text>
      )}
    </svg>
  );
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
          <Button size="sm" variant="secondary" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.rocket.play.again")}
          </Button>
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

function RocketBuild({ rocket, onRocket }: { rocket: Rocket; onRocket: (next: Rocket) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.rocket.change.${key}`);
  const shown = useMemo(() => figures(rocket), [rocket]);
  const widestMm = Math.min(22, (rocket.diameter_m * 1000) / 3);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("volume")}
          unit="l"
          value={rocket.volume_m3 * 1000}
          min={0.5}
          max={2}
          step={0.1}
          digits={1}
          hint={c("volume_hint")}
          onChange={(v) => onRocket({ ...rocket, volume_m3: Math.min(2, Math.max(0.5, v)) / 1000 })}
        />
        <SliderField
          label={c("nozzle")}
          unit="mm"
          value={rocket.nozzle_m * 1000}
          min={4}
          max={widestMm}
          step={0.5}
          digits={1}
          hint={c("nozzle_hint")}
          onChange={(v) => onRocket({ ...rocket, nozzle_m: Math.min(widestMm, Math.max(4, v)) / 1000 })}
        />
        <SliderField
          label={c("dry")}
          unit="g"
          value={rocket.dry_kg * 1000}
          min={20}
          max={300}
          step={5}
          digits={0}
          hint={c("dry_hint")}
          onChange={(v) => onRocket({ ...rocket, dry_kg: Math.min(300, Math.max(20, v)) / 1000 })}
        />
        <SliderField
          label={c("diameter")}
          unit="cm"
          value={rocket.diameter_m * 100}
          min={6}
          max={12}
          step={0.5}
          digits={1}
          hint={c("diameter_hint")}
          onChange={(v) => {
            const diameter = Math.min(12, Math.max(6, v)) / 100;
            onRocket({ ...rocket, diameter_m: diameter, nozzle_m: Math.min(rocket.nozzle_m, diameter / 3) });
          }}
        />
        <SliderField
          label={c("drag")}
          unit=""
          value={rocket.drag}
          min={0}
          max={1.2}
          step={0.05}
          digits={2}
          hint={c("drag_hint")}
          onChange={(v) => onRocket({ ...rocket, drag: Math.min(1.2, Math.max(0, v)) })}
        />
        <SliderField
          label={c("exponent")}
          unit=""
          value={rocket.exponent}
          min={1}
          max={1.4}
          step={0.01}
          digits={2}
          hint={c("exponent_hint")}
          onChange={(v) => onRocket({ ...rocket, exponent: Math.min(1.4, Math.max(1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "jet", label: t("experiments.rocket.figures.jet"), value: shown.jet_m_s, digits: 1, unit: "m/s" },
          { key: "thrust", label: t("experiments.rocket.figures.thrust"), value: shown.thrust_n, digits: 0, unit: "N" },
          { key: "burn", label: t("experiments.rocket.figures.burn"), value: shown.burn_s, digits: 3, unit: "s" },
          {
            key: "burnout",
            label: t("experiments.rocket.figures.burnout"),
            value: shown.burnout_m_s,
            digits: 1,
            unit: "m/s",
          },
          { key: "top", label: t("experiments.rocket.figures.top"), value: shown.top_m_s, digits: 1, unit: "m/s" },
          { key: "apogee", label: t("experiments.rocket.figures.apogee"), value: shown.apogee_m, digits: 1, unit: "m" },
          { key: "flight", label: t("experiments.rocket.figures.flight"), value: shown.flight_s, digits: 1, unit: "s" },
          {
            key: "most",
            label: t("experiments.rocket.figures.most"),
            value: shown.most_fill * 100,
            digits: 0,
            unit: "%",
          },
        ]}
      />
      {!shown.drains && (
        <p className="text-sm text-secondary" role="status">
          {t("experiments.rocket.change.spent", {
            left: formatNumber(shown.water_left_kg * 1000, 0, locale),
          })}
        </p>
      )}
    </WidgetCard>
  );
}

function RocketModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rocket.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rocket.model.intro")}</p>
      <Equation
        tex={String.raw`u = \sqrt{\frac{2\,(p - p_a)}{\rho}}`}
        reads={t("experiments.rocket.model.jet")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "p_a", meaning: s("pa"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <Equation
        tex={String.raw`p\,V^{\,n} = p_0\,V_0^{\,n}`}
        reads={t("experiments.rocket.model.adiabatic")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "m³" },
          { tex: "p_0, V_0", meaning: s("start"), unit: "Pa, m³" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`F = \rho\,A\,u^2 = 2\,A\,(p - p_a)`}
        reads={t("experiments.rocket.model.thrust")}
        symbols={[
          { tex: "F", meaning: s("F"), unit: "N" },
          { tex: "A", meaning: s("A"), unit: "m²" },
        ]}
      />
      <p>{t("experiments.rocket.model.numbers")}</p>
      <Equation
        tex={String.raw`\Delta v = u\,\ln\frac{m_0}{m_1} \quad\longrightarrow\quad \Delta v = \int_{m_1}^{m_0} u\,\frac{dm}{m}`}
        reads={t("experiments.rocket.model.rocket")}
        symbols={[
          { tex: String.raw`\Delta v`, meaning: s("dv"), unit: "m/s" },
          { tex: "m_0, m_1", meaning: s("masses"), unit: "kg" },
        ]}
      />
      <p>{t("experiments.rocket.model.limit")}</p>
    </>
  );
}

function RocketComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rocket.computed.${key}`);
  const s = (key: string) => t(`experiments.rocket.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{dV}{dt} = A\,u, \qquad \frac{dy}{dt} = v, \qquad m\,\frac{dv}{dt} = \rho\,A\,u^2 - m\,g - \tfrac12\,\rho_L\,C_d\,A_R\,v\,|v|`}
        reads={c("water")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\rho_L`, meaning: s("rho_air"), unit: "kg/m³" },
          { tex: "C_d", meaning: s("cd") },
          { tex: "A_R", meaning: s("AR"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`\dot m = A\,\rho^*\,c^*, \qquad F = \dot m\,c^* + (p^* - p_a)\,A, \qquad p^* = p\left(\frac{2}{\gamma + 1}\right)^{\gamma/(\gamma - 1)}`}
        reads={c("air")}
        symbols={[
          { tex: String.raw`\dot m`, meaning: s("mdot"), unit: "kg/s" },
          { tex: String.raw`p^*, \rho^*, c^*`, meaning: s("star"), unit: "Pa, kg/m³, m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma") },
        ]}
      />
      <Equation
        tex={String.raw`h_c = \frac{1}{2\psi}\,\ln\!\left(1 + \frac{\psi\,v_b^2}{g}\right), \qquad \psi = \frac{\rho_L\,C_d\,A_R}{2\,M}`}
        reads={c("coast")}
        symbols={[
          { tex: "h_c", meaning: s("hc"), unit: "m" },
          { tex: "v_b", meaning: s("vb"), unit: "m/s" },
          { tex: "M", meaning: s("M"), unit: "kg" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "1/m" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function RocketTrick({ build }: { build: Rocket }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const flown = useDeferredValue(build);
  const rows = useMemo(
    () =>
      CHART_FILLS.map((fill) => {
        const rocket = { ...flown, fill };
        const [first, last] = tsiolkovsky(rocket);
        return { fill: fill * 100, ideal: idealDv(rocket), first, last };
      }),
    [flown],
  );
  const most = mostFill(flown);
  const series = [
    { key: "ideal", label: t("experiments.rocket.chart.ideal"), color: hue(HUE.ideal) },
    { key: "first", label: t("experiments.rocket.chart.first"), color: hue(HUE.first), dashed: true },
    { key: "last", label: t("experiments.rocket.chart.last"), color: hue(HUE.last), dashed: true },
  ];
  return (
    <>
      <p>{t("experiments.rocket.sweet.why")}</p>
      <p>{t("experiments.rocket.sweet.water")}</p>
      <Equation
        tex={String.raw`f_{\max} = 1 - \left(\frac{p_a}{p_0}\right)^{1/n}`}
        reads={t("experiments.rocket.sweet.most")}
        symbols={[{ tex: String.raw`f_{\max}`, meaning: t("experiments.rocket.symbols.fmax") }]}
      />
      <p>{t("experiments.rocket.sweet.pulse")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[
            {
              id: "y",
              title: `${t("experiments.rocket.chart.dv")} (m/s)`,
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
              value: most * 100,
              label: t("experiments.rocket.chart.most", { fill: formatNumber(most * 100, 0, locale) }),
            },
          ]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-caption text-muted">{t("experiments.rocket.chart.trick_caption")}</figcaption>
      </figure>
    </>
  );
}
