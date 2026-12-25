import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wheels";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { bumpM, cutM, figures, pose, type Road, type Wheel } from "./simulate/wheels";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WheelsBuildCard, WheelsComputed, WheelsModel, WheelsTrick } from "./wheels-sections";
import { RoadView, TRIKE, type WheelsBuild, rangeOf } from "./wheels-views";

/** The wheels the page offers, and their words. */
const SIDES = [3, 4, 5, 6] as const;
const SHAPES: Record<number, string> = { 3: "triangle", 4: "square", 5: "pentagon", 6: "hexagon" };
const ROADS: readonly Road[] = ["catenary", "flat"];
/** A steady pedalling, m/s: the model has no forces, the rider keeps the pace. */
const RIDE_M_S = 0.6;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The build a check case's setting asks for: its wheel and its road, the rest as `build`. */
function buildOf(build: WheelsBuild, setting: CheckSetting): WheelsBuild {
  return {
    wheel: {
      sides: settingNumber(setting, "sides", build.wheel.sides),
      inradius_m: settingNumber(setting, "inradius_m", build.wheel.inradius_m),
    },
    road: setting.road === "flat" || setting.road === "catenary" ? setting.road : build.road,
  };
}

/** The axle's rise and fall while one side rolls, as the page sets the wheel down. */
function bobOf(wheel: Wheel, road: Road): number {
  const bump = bumpM(wheel, road);
  const heights = Array.from({ length: 401 }, (_, i) => pose(wheel, road, (bump * i) / 400).axle_m);
  return Math.max(...heights) - Math.min(...heights);
}

/**
 * Square wheels (`experiments.wheels`): a tricycle on a road of catenary
 * bumps or on flat ground, its two wheels set down where it stands, from the
 * browser port (`simulate/wheels.ts`, held to the engine by
 * `simulate.test.ts`). No route: the wheel comes with the defaults.
 */
export function WheelsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<WheelsBuild | null>(null);
  const [trace, setTrace] = useState(false);
  const start = defaults.data?.wheels;
  const build: WheelsBuild | null = built ?? (start ? { wheel: start, road: "catenary" } : null);
  // A check case's "Set it up": the wheel and the road here; the play, built
  // anew for them, puts the tricycle where the case says.
  useTakeCheckRequest("wheels", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="wheels"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wheels.at.ride")}</p>
          <p>{t("experiments.wheels.at.flat")}</p>
        </>
      }
      whatHappens={<WheelsModel />}
      computed={<WheelsComputed />}
      sweetSpot={
        build ? <WheelsTrick wheel={build.wheel} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WheelsPlay
            key={JSON.stringify(build)}
            build={build}
            onBuild={setBuild}
            trace={trace}
            onTrace={setTrace}
            held={held}
          />
          <WheelsBuildCard build={build} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The square on its bumps, riding level with its axle's path drawn, for the overview. */
export function WheelsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const wheel = defaults.data?.wheels;
  return wheel ? <WheelsPlay build={{ wheel, road: "catenary" }} trace preview paused={paused} /> : <PreviewPending />;
}

function WheelsPlay({
  build,
  onBuild,
  trace,
  onTrace,
  held,
  preview = false,
  paused = false,
}: {
  build: WheelsBuild;
  onBuild?: (next: WheelsBuild) => void;
  trace: boolean;
  onTrace?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { wheel, road } = build;
  const range = rangeOf(wheel);
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [x, setX] = useState(range.start);
  // How far the tricycle has gone, any way, since this play began: a bump's
  // worth and the reader has seen what the road does.
  const travelled = useRef(0);
  const bump = bumpM(wheel, road);
  const move = (next: number) => {
    travelled.current += Math.abs(next - x);
    if (travelled.current >= bump && !held?.shown) held?.show();
    setX(next);
  };

  useFrameLoop(running, (dt) => {
    const next = x + RIDE_M_S * (preview ? 1 : speed) * dt;
    // At the end of the road it rides again from the start.
    if (next > range.hi) setX(range.start);
    else move(next);
  });

  // A check case's "Set it up": once the play is the case's build, the
  // tricycle where the case puts it, held there; or ridden from the start.
  useCheckSetting("wheels", (setting) => {
    if (preview || !sameBuild(buildOf(build, setting), build)) return false;
    if (typeof setting.at_m === "number") {
      const bumps = bumpM(wheel, road);
      // The case's place, moved by whole bumps into the middle of the scene.
      const middle = (range.lo + range.hi) / 2;
      const shifted = setting.at_m + bumps * Math.round((middle - setting.at_m) / bumps);
      setX(Math.min(range.hi, Math.max(range.lo, shifted)));
      setRunning(false);
    } else {
      setX(range.start);
      setRunning(true);
    }
    return true;
  });

  const view = <RoadView build={build} x={x} trace={trace} />;
  const shown = useMemo(() => figures(wheel), [wheel]);
  const bob = useMemo(() => bobOf(wheel, road), [wheel, road]);
  if (preview) return view;

  const front = pose(wheel, road, x);
  const cuts = road === "catenary" && wheel.sides === 3;
  const cutNow = cuts ? Math.max(cutM(wheel, road, x), cutM(wheel, road, x - TRIKE.base)) : 0;
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    { key: "along", label: t("experiments.wheels.play.along"), value: x * 100, digits: 0, unit: "cm" },
    { key: "axle", label: t("experiments.wheels.play.axle"), value: front.axle_m * 100, digits: 1, unit: "cm" },
    {
      key: "turn",
      label: t("experiments.wheels.play.turn"),
      value: (front.turn_rad * 180) / Math.PI,
      digits: 0,
      unit: "°",
    },
    {
      key: "bob",
      label: t("experiments.wheels.play.bob"),
      value: bob * 100,
      digits: 1,
      unit: "cm",
      held: held ? !held.shown : false,
    },
  ];
  if (cuts) {
    tiles.push({ key: "cut", label: t("experiments.wheels.play.cut"), value: cutNow * 100, digits: 1, unit: "cm" });
  }
  return (
    <WidgetCard
      title={t("experiments.wheels.play.title")}
      hint={t("experiments.wheels.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setX(range.start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-1`}>
          <ToggleGroup
            label={t("experiments.wheels.play.wheel")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(wheel.sides)}
            onChange={(v: string) => onBuild?.({ ...build, wheel: { ...wheel, sides: Number(v) } })}
            options={SIDES.map((n) => ({ value: String(n), label: t(`experiments.wheels.play.shapes.${SHAPES[n]}`) }))}
          />
          <ToggleGroup
            label={t("experiments.wheels.play.road")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={road}
            onChange={(v: Road) => onBuild?.({ ...build, road: v })}
            options={ROADS.map((r) => ({ value: r, label: t(`experiments.wheels.play.roads.${r}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RoadView
              build={build}
              x={x}
              trace={trace}
              onGrab={() => setRunning(false)}
              onMove={(next) => move(next)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wheels.play.caption")}
            </figcaption>
          </figure>
          {cuts && (
            <p className="text-sm font-medium text-danger" role="status">
              {t("experiments.wheels.play.stuck", { cut: cm(shown.cut_m) })}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.wheels.play.trace")}
            description={t("experiments.wheels.play.trace_hint")}
            checked={trace}
            onCheckedChange={(on: boolean) => onTrace?.(on)}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">
                {road === "flat"
                  ? t("experiments.wheels.play.bobs", { bob: cm(bob) })
                  : t(`experiments.wheels.play.${cuts ? "level_stuck" : "level"}`, { height: cm(front.axle_m) })}
              </p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}
