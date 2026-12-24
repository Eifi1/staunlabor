import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { InductorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/inductor";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import {
  InductorBuild,
  InductorComputed,
  InductorModel,
  InductorTrick,
  SPEED_STEP,
  VOLTAGE_HUE,
} from "./inductor-sections";
import { CrankView, MOST_SPEED, MeterView, STOP, SceneView } from "./inductor-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AT_REST,
  AXLES,
  acrossT,
  currentA,
  figures,
  preset,
  step,
  totalT,
  voltageV,
  type Axle,
  type AxleName,
  type Coil,
  type Meter,
  type Needle,
  type InductorFigures,
} from "./simulate/inductor";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The hand's speed is smoothed over this long, s, so a jerky drag reads steady. */
const HAND_SMOOTH_S = 0.2;
/** The scope shows the last this many seconds. */
const TRACE_S = 4;

/** The three axles the page's question is about. */
const ASKED: readonly AxleName[] = ["vertical", "north_south", "east_west"];

interface Sim {
  theta: number;
  needle: Needle;
  voltage: number;
  rate: number;
  /** The hand's rate, smoothed, while it holds the crank; rad/s. */
  hand: number;
  clock: number;
  /** `[t, U]` a frame, for the scope. */
  trace: [number, number][];
}

const fresh = (): Sim => ({ theta: 0, needle: AT_REST, voltage: 0, rate: 0, hand: 0, clock: 0, trace: [] });

/** Which preset an axle is, if any. */
function presetOf(axle: Axle): AxleName | "" {
  return (
    AXLES.find((name) => {
      const p = preset(name);
      return Math.abs(p.azimuth_deg - axle.azimuth_deg) < 1e-9 && Math.abs(p.dip_deg - axle.dip_deg) < 1e-9;
    }) ?? ""
  );
}

/** The first round value (1, 2 or 5 a power of ten) at or over `x`. */
function roundUp(x: number): number {
  const p = 10 ** Math.floor(Math.log10(x));
  for (const m of [1, 2, 5]) if (m * p >= x * (1 - 1e-12)) return m * p;
  return 10 * p;
}

/**
 * Current from the Earth's field (`experiments.inductor`): a coil turned at a
 * crank in the field at Winterthur, the needle of a meter stepped in the
 * browser by the port (`simulate/inductor.ts`, held to the engine by
 * `simulate.test.ts`) from the crank's angle frame by frame. No route.
 */
export function InductorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.inductor ?? null;
  return (
    <ExhibitFrame
      exhibit="inductor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.inductor.at.build")}</p>
          <p>{t("experiments.inductor.at.turn")}</p>
          <p>{t("experiments.inductor.at.axle")}</p>
        </>
      }
      whatHappens={<InductorModel />}
      computed={<InductorComputed />}
      sweetSpot={
        build ? <InductorTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InductorPlay build={build} />
      )}
    </ExhibitFrame>
  );
}

/** The coil turning steadily on its east–west axle, the needle swinging. */
export function InductorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.inductor;
  return build ? <InductorPlay build={build} preview paused={paused} /> : <PreviewPending />;
}

/** The voltage over the last seconds, ±`range` mV. */
function Scope({ trace, now, range, label }: { trace: [number, number][]; now: number; range: number; label: string }) {
  const hue = useChartHue();
  const points = trace
    .map(([time, u]) => `${(300 * (time - (now - TRACE_S))) / TRACE_S},${40 - (38 * u * 1000) / range}`)
    .join(" ");
  return (
    <svg viewBox="0 0 300 80" role="img" aria-label={label} className={`${VIEW_FRAME} aspect-[300/80]`}>
      <line x1={0} y1={40} x2={300} y2={40} stroke="currentColor" strokeOpacity={0.4} />
      {[1, 2, 3].map((k) => (
        <line key={k} x1={k * 75} y1={0} x2={k * 75} y2={80} stroke="currentColor" strokeOpacity={0.15} />
      ))}
      <polyline points={points} fill="none" stroke={hue(VOLTAGE_HUE)} strokeWidth={1.8} />
    </svg>
  );
}

function InductorPlay({ build, preview = false, paused = false }: { build: InductorRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [coil, setCoil] = useState<Coil>(build.coil);
  const [meter, setMeter] = useState<Meter>(build.meter);
  const [axle, setAxle] = useState<Axle>(preview ? preset("east_west") : build.axle);
  const [speed, setSpeed] = useState(build.turns_per_s);
  const [backwards, setBackwards] = useState(false);
  const { running, setRunning } = useRunning({ preview, paused });
  const held = useHeld();
  // The axle the page starts on counts as tried: the reader sees it turn first.
  const [tried, setTried] = useState<readonly AxleName[]>(() => ASKED.filter((name) => name === presetOf(build.axle)));
  const sim = useRef<Sim>(fresh());
  const [shown, setShown] = useState<Sim>(fresh);
  const grip = useRef({ holding: false, target: 0, last: 0, rate: 0 });
  const [holding, setHolding] = useState(false);

  useFrameLoop(running || holding, (dt) => {
    if (dt <= 0) return;
    const s = sim.current;
    const g = grip.current;
    let to: number;
    if (g.holding) {
      to = g.target;
      const now = (to - s.theta) / dt;
      g.rate += (now - g.rate) * (1 - Math.exp(-dt / HAND_SMOOTH_S));
      s.hand = g.rate;
    } else {
      to = s.theta + (backwards ? -1 : 1) * 2 * Math.PI * speed * dt;
    }
    s.needle = step(coil, meter, axle, s.needle, s.theta, to, dt);
    s.rate = (to - s.theta) / dt;
    s.voltage = voltageV(coil, axle, to, s.rate);
    s.theta = to;
    // Many turns on, the angle is taken back by whole turns, the hand's too.
    const turns = Math.trunc(s.theta / (2 * Math.PI * 64)) * 64;
    if (turns !== 0) {
      s.theta -= 2 * Math.PI * turns;
      g.target -= 2 * Math.PI * turns;
    }
    s.clock += dt;
    s.trace.push([s.clock, s.voltage]);
    while (s.trace.length > 0 && s.trace[0][0] < s.clock - TRACE_S) s.trace.shift();
    setShown({ ...s, trace: s.trace.slice() });
  });

  const restart = () => {
    sim.current = fresh();
    setShown(fresh());
  };
  const choose = (name: AxleName) => {
    setAxle(preset(name));
    if (ASKED.includes(name) && !tried.includes(name)) setTried([...tried, name]);
    setRunning(true);
  };

  // A check case's "Set it up": the axle, the crank's rate and the build, the
  // coil at the start and the needle at rest, as the case measured it.
  useCheckSetting("inductor", (setting) => {
    if (preview) return false;
    setAxle({
      azimuth_deg: settingNumber(setting, "azimuth_deg", axle.azimuth_deg),
      dip_deg: settingNumber(setting, "dip_deg", axle.dip_deg),
    });
    setSpeed(settingNumber(setting, "turns_per_s", speed));
    setBackwards(false);
    setCoil({
      ...coil,
      turns: settingNumber(setting, "turns", coil.turns),
      diameter_m: settingNumber(setting, "diameter_m", coil.diameter_m),
    });
    setMeter({ ...meter, period_s: settingNumber(setting, "period_s", meter.period_s) });
    restart();
    setRunning(true);
    return true;
  });

  const shownFigures = figures(coil, meter, axle, speed);
  const handSpeed = Math.abs(shown.hand) / (2 * Math.PI);
  const named = presetOf(axle);
  const views = (
    <>
      <SceneView axle={axle} theta={shown.theta} label={t("experiments.inductor.view")} />
      <MeterView
        share={shown.needle[0]}
        label={t("experiments.inductor.play.meter", { range: formatNumber(meter.full_scale_a * 1000, 0, locale) })}
        range={formatNumber(meter.full_scale_a * 1000, 0, locale)}
      />
    </>
  );
  if (preview) return <div className="grid grid-cols-1 gap-2">{views}</div>;

  const grab = (angle: number) => {
    const g = grip.current;
    g.holding = true;
    g.last = angle;
    g.target = sim.current.theta;
    g.rate = sim.current.rate;
    setHolding(true);
    setRunning(true);
  };
  const turn = (angle: number) => {
    const g = grip.current;
    let d = angle - g.last;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    g.target += d;
    g.last = angle;
  };
  const letGo = () => {
    const g = grip.current;
    if (!g.holding) return;
    g.holding = false;
    setHolding(false);
    const turns = Math.abs(g.rate) / (2 * Math.PI);
    setSpeed(Math.min(MOST_SPEED, Math.round(turns / SPEED_STEP) * SPEED_STEP));
    if (g.rate !== 0) setBackwards(g.rate < 0);
  };
  const nudge = (delta: number) => {
    setSpeed(Math.min(MOST_SPEED, Math.max(0, Math.round((speed + delta) / SPEED_STEP) * SPEED_STEP)));
    setRunning(true);
  };

  const b = (tesla: number) => formatNumber(tesla * 1e6, 1, locale);
  const status =
    named === ""
      ? t("experiments.inductor.play.status_own", { b: b(acrossT(axle)), total: b(totalT()) })
      : t(`experiments.inductor.play.status_${named}`, { b: b(acrossT(axle)) });
  const answer = { shown: held.shown || ASKED.every((name) => tried.includes(name)), show: held.show };
  const range = roundUp(
    Math.max(1, ...shown.trace.map(([, u]) => Math.abs(u) * 1000), shownFigures.peak_voltage_v * 1000),
  );
  const offScale = Math.abs(shown.needle[0]) > STOP;
  const crankText = t("experiments.inductor.play.crank_at", {
    speed: formatNumber(holding ? handSpeed : speed, 2, locale),
  });

  return (
    <>
      <WidgetCard
        title={t("experiments.inductor.play.title")}
        hint={t("experiments.inductor.play.hint")}
        actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
      >
        <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
          <div className={`${SIDE.top} space-y-4`}>
            <ToggleGroup
              label={t("experiments.inductor.play.axle")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={named}
              onChange={(v: string) => {
                const name = AXLES.find((a) => a === v);
                if (name) choose(name);
              }}
              options={AXLES.map((name) => ({ value: name, label: t(`experiments.inductor.play.axle_${name}`) }))}
            />
          </div>
          <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
            <figure className="space-y-2">
              <SceneView axle={axle} theta={shown.theta} label={t("experiments.inductor.view")} />
              <div className="grid grid-cols-2 gap-2">
                <MeterView
                  share={shown.needle[0]}
                  label={t("experiments.inductor.play.meter", {
                    range: formatNumber(meter.full_scale_a * 1000, 0, locale),
                  })}
                  range={formatNumber(meter.full_scale_a * 1000, 0, locale)}
                />
                <CrankView
                  theta={shown.theta}
                  onGrab={grab}
                  onTurn={turn}
                  onLetGo={letGo}
                  onKey={nudge}
                  label={t("experiments.inductor.play.crank")}
                  valueText={crankText}
                  speed={holding ? handSpeed : speed}
                  held={holding}
                />
              </div>
              <Scope
                trace={shown.trace}
                now={shown.clock}
                range={range}
                label={t("experiments.inductor.play.scope", { range: formatNumber(range, 0, locale) })}
              />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.inductor.play.caption", { range: formatNumber(range, 0, locale) })}
              </figcaption>
            </figure>
          </div>
          <div className={SIDE.column}>
            <SliderField
              label={t("experiments.inductor.play.speed")}
              unit={t("experiments.inductor.play.turns_unit")}
              value={speed}
              min={0}
              max={MOST_SPEED}
              step={SPEED_STEP}
              digits={2}
              hint={t("experiments.inductor.play.speed_hint")}
              onChange={(v) => {
                setSpeed(Math.min(MOST_SPEED, Math.max(0, v)));
                setRunning(true);
              }}
            />
            <SliderField
              label={t("experiments.inductor.play.azimuth")}
              unit="°"
              value={axle.azimuth_deg}
              min={0}
              max={180}
              step={0.1}
              digits={1}
              hint={t("experiments.inductor.play.azimuth_hint")}
              onChange={(v) => setAxle({ ...axle, azimuth_deg: Math.min(180, Math.max(0, v)) })}
            />
            <SliderField
              label={t("experiments.inductor.play.dip")}
              unit="°"
              value={axle.dip_deg}
              min={-90}
              max={90}
              step={0.1}
              digits={1}
              hint={t("experiments.inductor.play.dip_hint")}
              onChange={(v) => setAxle({ ...axle, dip_deg: Math.min(90, Math.max(-90, v)) })}
            />
            <p className="text-sm font-medium text-primary" role="status">
              {status}
            </p>
            {offScale && <p className="text-sm text-danger">{t("experiments.inductor.play.off_scale")}</p>}
            <InductorTiles coil={coil} meter={meter} axle={axle} shown={shown} figures={shownFigures} />
            <InductorVerdict held={answer} />
          </div>
        </div>
      </WidgetCard>
      <InductorBuild coil={coil} meter={meter} axle={axle} speed={speed} onCoil={setCoil} onMeter={setMeter} />
    </>
  );
}

/** The figures beside the meter: the voltage and current now, the field across the axle, the peak and the swing. */
function InductorTiles({
  coil,
  meter,
  axle,
  shown,
  figures,
}: {
  coil: Coil;
  meter: Meter;
  axle: Axle;
  shown: Sim;
  figures: InductorFigures;
}) {
  const { t } = useTranslation();
  return (
    <Figures
      tiles={[
        {
          key: "voltage",
          label: t("experiments.inductor.play.voltage"),
          value: shown.voltage * 1000,
          digits: 1,
          unit: "mV",
        },
        {
          key: "current",
          label: t("experiments.inductor.play.current"),
          value: currentA(coil, meter, axle, shown.theta, shown.rate) * 1000,
          digits: 2,
          unit: "mA",
        },
        {
          key: "across",
          label: t("experiments.inductor.play.across"),
          value: acrossT(axle) * 1e6,
          digits: 1,
          unit: "µT",
        },
        {
          key: "peak",
          label: t("experiments.inductor.play.peak"),
          value: figures.peak_voltage_v * 1000,
          digits: 1,
          unit: "mV",
        },
        {
          key: "swing",
          label: t("experiments.inductor.play.swing"),
          value: figures.swing * 100,
          digits: 0,
          unit: "%",
        },
      ]}
    />
  );
}

/** The answer once every asked axle was tried: the field across each, and the whole field. */
function InductorVerdict({ held }: { held: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const b = (tesla: number) => formatNumber(tesla * 1e6, 1, locale);
  return (
    <HeldAnswer held={held}>
      <p className="text-sm text-secondary">
        {t("experiments.inductor.play.verdict", {
          eastWest: b(acrossT(preset("east_west"))),
          northSouth: b(acrossT(preset("north_south"))),
          upright: b(acrossT(preset("vertical"))),
          total: b(totalT()),
        })}
      </p>
    </HeldAnswer>
  );
}
