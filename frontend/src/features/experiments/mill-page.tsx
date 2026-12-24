import { memo, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mill";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { MillComputed, MillModel, MillTrick, RADIUS_M, perMin } from "./mill-sections";
import { EXTRA_HUE, type Hand, type Pose, TAU, Views } from "./mill-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SHAPES, figures, makeMill, type Mill, type Shape } from "./simulate/mill";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** The sliders' ranges: the shaft's turns a minute either way, the wheel's
 *  radius and its distance from the shaft in metres, its mass in kilograms. */
const RPM = { min: -120, max: 120 } as const;
const TRACK_M = { min: 0.3, max: 2.0 } as const;
const MASS_KG = { min: 50, max: 3000 } as const;

/** The crank's rate follows the hand within about a quarter of a second: a
 *  frame's own angle would jump with every uneven pointer event. */
const HAND_S = 0.25;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Radians a second from turns a minute, and back. */
const radS = (rpm: number) => (rpm * TAU) / 60;

/** The mill a check case's setting asks for: all of it, its turn included. */
function millOf(current: Mill, setting: CheckSetting): Mill {
  const shape = setting.shape === "ring" || setting.shape === "disc" ? setting.shape : current.shape;
  return makeMill({
    radius_m: settingNumber(setting, "radius_m", current.radius_m),
    track_m: settingNumber(setting, "track_m", current.track_m),
    mass_kg: settingNumber(setting, "mass_kg", current.mass_kg),
    shape,
    rpm: settingNumber(setting, "rpm", current.rpm),
  });
}

/**
 * The millstone in a circle (`experiments.mill`): wheels rolled round a track
 * by a shaft press on it more than they weigh, from the browser port
 * (`simulate/mill.ts`, held to the engine by `simulate.test.ts`). No route: the
 * mill comes with the defaults.
 */
export function MillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mill;
  const [chosen, setBuild] = useState<Mill | null>(null);
  const build: Mill | null = chosen ?? (start ? makeMill(start) : null);
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="mill"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mill.at.wheels")}</p>
          <p>{t("experiments.mill.at.turn")}</p>
        </>
      }
      whatHappens={<MillModel build={build} />}
      computed={<MillComputed />}
      sweetSpot={build ? <MillTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MillPlay build={build} onBuild={setBuild} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's mill turning, for the overview. */
export function MillPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mill;
  return start ? <MillPlay build={makeMill(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The push on the track against the shaft's turn, both ways, every 2 turns a minute. */
function pressRows(build: Mill): { rpm: number; press: number }[] {
  return Array.from({ length: (RPM.max - RPM.min) / 2 + 1 }, (_, j) => {
    const rpm = RPM.min + 2 * j;
    return { rpm, press: figures({ ...build, rpm }).press_n / 1000 };
  });
}

function MillPlay({
  build,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  build: Mill;
  onBuild?: (next: Mill) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [started, setStarted] = useState(false);
  const [holding, setHolding] = useState(false);
  const sim = useRef({ phi: 0, psi: 0, turned: 0, owed: 0, rate: 0, grip: 0, holding: false, last: -1 });
  const [pose, setPose] = useState<Pose>({ phi: 0, psi: 0 });
  // Still, the wheels press with their weight alone: the turn is the build's only while the mill turns.
  const turning = running || holding;
  const shown = figures(turning ? build : { ...build, rpm: 0 });
  const set = figures(build);
  const { radius_m: radius, track_m: track, mass_kg: mass, shape } = build;
  const rows = useMemo(
    () => pressRows({ radius_m: radius, track_m: track, mass_kg: mass, shape, rpm: 0 }),
    [radius, track, mass, shape],
  );

  const go = () => {
    setRunning(true);
    setStarted(true);
  };

  useFrameLoop(running, (dt, now) => {
    const s = sim.current;
    if (dt <= 0) return;
    // The time the hand had, from the frames' own clock: the loop's `dt` stops at
    // 50 ms, and on a slow machine a hand's turn over a longer frame read as faster.
    const real = s.last < 0 ? dt : Math.max(1e-3, (now - s.last) / 1000);
    s.last = now;
    if (s.holding) {
      // The hand's turn this frame, smoothed: the shaft's rate is what the hand keeps up.
      s.rate += (s.owed / real - s.rate) * (1 - Math.exp(-real / HAND_S));
      s.owed = 0;
      const rpm = clamp(Math.round(perMin(s.rate)), RPM.min, RPM.max);
      if (rpm !== build.rpm) onBuild?.({ ...build, rpm });
    } else {
      const step = radS(build.rpm) * dt;
      s.phi += step;
      s.turned += Math.abs(step);
    }
    s.psi += set.spin_rad_s * dt;
    setPose({ phi: s.phi, psi: s.psi });
    if (!preview && held && !held.shown && s.turned >= TAU) held.show();
  });

  // A check case's "Set it up": the whole mill, then it turns.
  useCheckSetting("mill", (setting) => {
    if (preview) return false;
    const next = millOf(build, setting);
    if (!sameBuild(next, build)) onBuild?.(next);
    go();
    return true;
  });

  const hand: Hand = {
    grab: (angle) => {
      const s = sim.current;
      // The crank stands a quarter turn ahead of the axles.
      s.grip = angle - Math.PI / 2 - s.phi;
      s.owed = 0;
      s.last = -1;
      s.rate = radS(build.rpm);
      s.holding = true;
      setHolding(true);
      go();
    },
    move: (angle) => {
      const s = sim.current;
      if (!s.holding) return;
      const turn = angle - Math.PI / 2 - s.grip - s.phi;
      const d = turn - TAU * Math.round(turn / TAU);
      s.phi += d;
      s.owed += d;
      s.turned += Math.abs(d);
      setPose({ phi: s.phi, psi: s.psi });
    },
    release: () => {
      sim.current.holding = false;
      setHolding(false);
    },
  };

  const views = <Views build={build} shown={shown} pose={pose} hand={preview ? undefined : hand} preview={preview} />;
  if (preview) return views;

  const change = (next: Partial<Mill>) => onBuild?.(makeMill({ ...build, ...next }));
  const tiles: Tile[] = [
    {
      key: "scale",
      label: t("experiments.mill.figures.scale"),
      value: shown.scale_kg,
      digits: 0,
      unit: "kg",
    },
    {
      key: "extra",
      label: t("experiments.mill.figures.extra"),
      value: (100 * shown.extra_n) / shown.weight_n,
      digits: 1,
      unit: "%",
    },
    {
      key: "spin",
      label: t("experiments.mill.figures.spin"),
      value: Math.abs(perMin(shown.spin_rad_s)),
      digits: 0,
      unit: t("experiments.mill.play.rpm_unit"),
    },
    { key: "torque", label: t("experiments.mill.figures.torque"), value: shown.torque_n_m, digits: 0, unit: "N·m" },
    { key: "pull", label: t("experiments.mill.figures.pull"), value: shown.pull_n / 1000, digits: 2, unit: "kN" },
    { key: "lift", label: t("experiments.mill.figures.lift"), value: shown.extra_n / 1000, digits: 2, unit: "kN" },
    {
      key: "twice",
      label: t("experiments.mill.figures.twice"),
      value: set.twice_rpm,
      digits: 1,
      unit: t("experiments.mill.play.rpm_unit"),
    },
  ];
  const verdict =
    build.rpm === 0
      ? t("experiments.mill.play.verdict_still")
      : t("experiments.mill.play.verdict", {
          rpm: formatNumber(Math.abs(build.rpm), 0, locale),
          scale: formatNumber(set.scale_kg, 0, locale),
          mass: formatNumber(build.mass_kg, 0, locale),
          share: formatNumber((100 * set.extra_n) / set.weight_n, 1, locale),
        });
  const unit = t("experiments.mill.play.rpm_unit");
  return (
    <WidgetCard
      title={t("experiments.mill.play.title")}
      hint={t("experiments.mill.play.hint")}
      actions={
        <RunPauseButton
          running={running}
          started={started}
          onRunningChange={(next) => {
            setRunning(next);
            if (next) setStarted(true);
          }}
        />
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mill.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.mill.play.rpm")}
            unit={unit}
            value={build.rpm}
            min={RPM.min}
            max={RPM.max}
            step={1}
            digits={0}
            hint={t("experiments.mill.play.rpm_hint")}
            onChange={(v) => {
              change({ rpm: clamp(v, RPM.min, RPM.max) });
              go();
            }}
          />
          <SliderField
            label={t("experiments.mill.play.radius")}
            unit="m"
            value={build.radius_m}
            min={RADIUS_M.min}
            max={RADIUS_M.max}
            step={0.05}
            digits={2}
            hint={t("experiments.mill.play.radius_hint")}
            onChange={(v) => change({ radius_m: clamp(v, RADIUS_M.min, RADIUS_M.max) })}
          />
          <SliderField
            label={t("experiments.mill.play.track")}
            unit="m"
            value={build.track_m}
            min={TRACK_M.min}
            max={TRACK_M.max}
            step={0.05}
            digits={2}
            hint={t("experiments.mill.play.track_hint")}
            onChange={(v) => change({ track_m: clamp(v, TRACK_M.min, TRACK_M.max) })}
          />
          <SliderField
            label={t("experiments.mill.play.mass")}
            unit="kg"
            value={build.mass_kg}
            min={MASS_KG.min}
            max={MASS_KG.max}
            step={50}
            digits={0}
            hint={t("experiments.mill.play.mass_hint")}
            onChange={(v) => change({ mass_kg: clamp(v, MASS_KG.min, MASS_KG.max) })}
          />
          <ToggleGroup
            label={t("experiments.mill.play.shape")}
            labelPlacement="above"
            size="sm"
            value={build.shape}
            onChange={(v: Shape) => change({ shape: v })}
            options={SHAPES.map((v) => ({ value: v, label: t(`experiments.mill.play.shapes.${v}`) }))}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.mill.chart.hint")}</p>
        <PressChart
          rows={rows}
          weight={shown.weight_n / 1000}
          rpm={shown.turn_rad_s === 0 ? 0 : build.rpm}
          press={shown.press_n / 1000}
        />
      </div>
    </WidgetCard>
  );
}

/** The push against the shaft's turn, the weight and the mill now: memoized, so
 *  the frame loop's sixty renders a second redraw the chart only when the turn or
 *  the build changes, not with every step of the drawing. */
const PressChart = memo(function PressChart({
  rows,
  weight,
  rpm,
  press,
}: {
  rows: { rpm: number; press: number }[];
  weight: number;
  rpm: number;
  press: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const unit = t("experiments.mill.play.rpm_unit");
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "press", label: t("experiments.mill.chart.press"), color: hue(EXTRA_HUE), curve: "linear" }]}
      axes={[
        {
          id: "y",
          title: `${t("experiments.mill.chart.press")} (kN)`,
          format: (v) => formatNumber(v, 1, locale),
          includeZero: true,
        },
      ]}
      x={{
        key: "rpm",
        title: `${t("experiments.mill.chart.rpm")} (${unit})`,
        format: (v) => formatNumber(v, 0, locale),
      }}
      valueFormat={(v) => formatNumber(v, 2, locale)}
      references={[{ value: weight, label: t("experiments.mill.chart.weight") }]}
      markers={[{ x: rpm, y: press, label: t("experiments.mill.chart.now") }]}
      animationMs={0}
    />
  );
});
