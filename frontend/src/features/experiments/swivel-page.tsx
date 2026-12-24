import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlipVertical2 } from "lucide-react";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/swivel";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  REACH_M,
  chairInertiaKgM2,
  fromRestRadS,
  handsTorqueNm,
  pushNm,
  rest,
  spinMomentum,
  spinRadS,
  step,
  type Chair,
  type State,
  type Wheel,
} from "./simulate/swivel";
import { SIDE, STAGE } from "./stage";
import { SwivelBuildCard, SwivelComputed, SwivelModel, SwivelTrick, built } from "./swivel-sections";
import { type Build, type Pose, TURN_HUE, Views, deg, rad } from "./swivel-views";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The spin slider, turns a second, and the arms', cm. */
const SPIN = { min: 1, max: 5 } as const;
const REACH_CM = { min: REACH_M[0] * 100, max: REACH_M[1] * 100 } as const;

/** The preview's cycle, s: upright, turned over, back, and from rest again. */
const PREVIEW = { over: 1.0, back: 6.0, again: 10.0 } as const;

/** The build a check case's setting asks for: its spin and its bearing. */
function buildOf(current: Build, setting: CheckSetting): Build {
  return built({
    wheel: { ...current.wheel, turns_per_s: settingNumber(setting, "turns_per_s", current.wheel.turns_per_s) },
    chair: { ...current.chair, friction_n_m: settingNumber(setting, "friction_n_m", current.chair.friction_n_m) },
  });
}

/**
 * The chair and the wheel (`experiments.swivel`): sit on a swivel chair with
 * a spinning wheel and tilt its axle; the chair turns as the wheel's upright
 * part falls, from the browser port (`simulate/swivel.ts`, held to the engine
 * by `simulate.test.ts`). No route: the wheel and the chair come with the
 * defaults.
 */
export function SwivelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swivel;
  const [chosen, setBuild] = useState<Build | null>(null);
  const build: Build | null = chosen ?? (start ? built(start) : null);
  const [reachHere, setReach] = useState<number | null>(null);
  const reach = reachHere ?? build?.chair.reach_m ?? REACH_M[0];
  // A check case's "Set it up": the spin and the bearing here; the play,
  // built anew for them, takes the reach and the tilt.
  useTakeCheckRequest("swivel", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="swivel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.swivel.at.sit")}</p>
          <p>{t("experiments.swivel.at.tilt")}</p>
        </>
      }
      whatHappens={<SwivelModel />}
      computed={<SwivelComputed />}
      sweetSpot={
        build ? (
          <SwivelTrick build={build} reach={reach} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new wheel or bearing is a new start, at rest with the wheel upright. */}
          <SwivelPlay
            key={JSON.stringify(build)}
            build={build}
            reach={reach}
            onReach={setReach}
            onBuild={setBuild}
            held={held}
          />
          <SwivelBuildCard build={build} reach={reach} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Turned over, held, brought back, again and again, for the overview. */
export function SwivelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.swivel;
  return start ? (
    <SwivelPlay build={built(start)} reach={start.chair.reach_m} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** The chair's turn against the tilt, from rest without loss, every two degrees. */
function curveRows(c: Chair, w: Wheel): { tilt: number; turn: number }[] {
  return Array.from({ length: 91 }, (_, k) => ({ tilt: 2 * k, turn: fromRestRadS(c, w, rad(2 * k)) / (2 * Math.PI) }));
}

function SwivelPlay({
  build,
  reach,
  onReach,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  build: Build;
  reach: number;
  onReach?: (next: number) => void;
  onBuild?: (next: Build) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { wheel } = build;
  const chair: Chair = { ...build.chair, reach_m: reach };
  const { running, setRunning } = useRunning({ preview, paused });
  const sim = useRef<{ state: State; spun: number; clock: number } | null>(null);
  if (sim.current === null) sim.current = { state: rest(wheel), spun: 0, clock: 0 };
  const [wish, setWish] = useState(0);
  const [side, setSide] = useState<1 | -1>(1);
  const [view, setView] = useState<{ state: State; spun: number; torque: number; push: number }>(() => ({
    state: rest(wheel),
    spun: 0,
    torque: 0,
    push: 0,
  }));
  const rows = useMemo(() => curveRows({ ...build.chair, reach_m: reach }, wheel), [build.chair, reach, wheel]);

  useFrameLoop(running, (dt) => {
    const current = sim.current;
    if (!current || dt <= 0) return;
    current.clock += dt;
    let target = rad(wish);
    if (preview) {
      // The preview's cycle: over after a second, back after six, from rest again after ten.
      if (current.clock >= PREVIEW.again) {
        current.clock = 0;
        // From rest again where the chair stands, so the view does not jump back.
        current.state = { ...rest(wheel), turned_rad: current.state.turned_rad };
      }
      target = current.clock >= PREVIEW.over && current.clock < PREVIEW.back ? Math.PI : 0;
    }
    const before = current.state;
    const after = step(chair, wheel, before, target, dt);
    current.state = after;
    current.spun += (spinRadS(wheel) - after.rate_rad_s * Math.cos(after.tilt_rad)) * dt;
    if (!preview && after.tilt_rad === Math.PI && held && !held.shown) held.show();
    setView({
      state: after,
      spun: current.spun,
      torque: handsTorqueNm(wheel, (after.tilt_rad - before.tilt_rad) / dt),
      push: pushNm(wheel, before.tilt_rad, after.tilt_rad, dt),
    });
  });

  const restart = () => {
    sim.current = { state: rest(wheel), spun: 0, clock: 0 };
    setWish(0);
    setView({ state: rest(wheel), spun: 0, torque: 0, push: 0 });
  };
  const turnOver = () => {
    setWish(view.state.tilt_rad < Math.PI / 2 ? 180 : 0);
    setRunning(true);
  };
  // The case's reach and tilt, from rest, once the page has built its spin and bearing.
  useCheckSetting("swivel", (setting) => {
    if (preview || !sameBuild(buildOf(build, setting), build)) return false;
    onReach?.(settingNumber(setting, "reach_m", reach));
    restart();
    setSide(1);
    setWish(settingNumber(setting, "tilt_deg", 0));
    setRunning(true);
    return true;
  });

  const s = view.state;
  const pose: Pose = { tilt: s.tilt_rad, side, turned: s.turned_rad, spun: view.spun, rate: s.rate_rad_s };
  const views = (
    <Views
      build={build}
      reach={reach}
      pose={pose}
      preview={preview}
      onTilt={
        preview
          ? undefined
          : (tilt, toSide) => {
              setWish(Math.round(deg(tilt)));
              if (tilt > 0.05) setSide(toSide);
              setRunning(true);
            }
      }
    />
  );
  if (preview) return views;

  // The held answer's two closed forms, not `figures`, whose replay is no work for every frame.
  const flipTurns = fromRestRadS(chair, wheel, Math.PI) / (2 * Math.PI);
  const levelTurns = fromRestRadS(chair, wheel, Math.PI / 2) / (2 * Math.PI);
  const lW = spinMomentum(wheel);
  const tiles: Tile[] = [
    {
      key: "turn",
      label: t("experiments.swivel.figures.turn"),
      value: s.rate_rad_s / (2 * Math.PI),
      digits: 2,
      unit: t("experiments.swivel.figures.per_s"),
    },
    { key: "tilt", label: t("experiments.swivel.figures.tilt"), value: deg(s.tilt_rad), digits: 0, unit: "°" },
    { key: "torque", label: t("experiments.swivel.figures.torque"), value: view.torque, digits: 1, unit: "N·m" },
    { key: "push", label: t("experiments.swivel.figures.push"), value: view.push, digits: 1, unit: "N·m" },
    {
      key: "chair",
      label: t("experiments.swivel.figures.chair_share"),
      value: s.rate_rad_s * chairInertiaKgM2(chair, wheel, s.tilt_rad),
      digits: 2,
      unit: "kg·m²/s",
    },
    {
      key: "wheel",
      label: t("experiments.swivel.figures.wheel_up"),
      value: lW * Math.cos(s.tilt_rad),
      digits: 2,
      unit: "kg·m²/s",
    },
  ];
  const verdict = t("experiments.swivel.play.verdict", {
    flip: formatNumber(flipTurns, 2, locale),
    level: formatNumber(levelTurns, 2, locale),
  });
  return (
    <WidgetCard
      title={t("experiments.swivel.play.title")}
      hint={t("experiments.swivel.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={turnOver}>
            <FlipVertical2 className="size-4" aria-hidden />
            {t("experiments.swivel.play.turn_over")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={restart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.swivel.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.swivel.play.tilt")}
            unit="°"
            value={wish}
            min={0}
            max={180}
            step={5}
            digits={0}
            hint={t("experiments.swivel.play.tilt_hint")}
            onChange={(v) => {
              setWish(v);
              setRunning(true);
            }}
          />
          <SliderField
            label={t("experiments.swivel.play.reach")}
            unit="cm"
            value={reach * 100}
            min={REACH_CM.min}
            max={REACH_CM.max}
            step={1}
            digits={0}
            hint={t("experiments.swivel.play.reach_hint")}
            onChange={(v) => onReach?.(Math.min(REACH_M[1], Math.max(REACH_M[0], v / 100)))}
          />
          <SliderField
            label={t("experiments.swivel.play.spin")}
            unit={t("experiments.swivel.figures.per_s")}
            value={wheel.turns_per_s}
            min={SPIN.min}
            max={SPIN.max}
            step={0.5}
            digits={1}
            hint={t("experiments.swivel.play.spin_hint")}
            onChange={(v) =>
              onBuild?.(
                built({ ...build, wheel: { ...wheel, turns_per_s: Math.min(SPIN.max, Math.max(SPIN.min, v)) } }),
              )
            }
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
        <p className="text-sm text-secondary">{t("experiments.swivel.chart.hint")}</p>
        <SeriesChart
          rows={rows}
          series={[{ key: "turn", label: t("experiments.swivel.chart.turn"), color: hue(TURN_HUE), curve: "linear" }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.swivel.chart.turn")} (${t("experiments.swivel.figures.per_s")})`,
              format: (v) => formatNumber(v, 2, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "tilt",
            title: `${t("experiments.swivel.chart.tilt")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          valueFormat={(v) => formatNumber(v, 3, locale)}
          references={[{ axis: "x", value: deg(s.tilt_rad), label: t("experiments.swivel.chart.now") }]}
          animationMs={0}
        />
      </div>
    </WidgetCard>
  );
}
