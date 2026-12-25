import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rollers";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RollersBuildCard, RollersComputed, RollersModel, RollersTrick } from "./rollers-sections";
import { PUSH_M, RollersView, laidOf } from "./rollers-views";
import { SHAPES, constantWidth, figures, pose, type Roller, type Shape } from "./simulate/rollers";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A steady push, m/s: the model has no forces, the hand keeps the pace. */
const PACE_M_S = 0.15;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The build a check case's setting asks for: its roller and width, the rest as `build`. */
function buildOf(build: Roller, setting: CheckSetting): Roller {
  const shape = SHAPES.find((s) => s === setting.shape) ?? build.shape;
  return { shape, width_m: settingNumber(setting, "width_m", build.width_m) };
}

/**
 * Rollers of constant width (`experiments.rollers`): a board on two rollers,
 * pushed by hand, both rollers set down where they stand, from the browser
 * port (`simulate/rollers.ts`, held to the engine by `simulate.test.ts`). No
 * route: the roller comes with the defaults.
 */
export function RollersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Roller | null>(null);
  const [trace, setTrace] = useState(false);
  const start = defaults.data?.rollers;
  const build: Roller | null = built ?? start ?? null;
  // A check case's "Set it up": the roller here; the play, built anew for it,
  // pushes the board from the start.
  useTakeCheckRequest("rollers", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="rollers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rollers.at.board")}</p>
          <p>{t("experiments.rollers.at.axle")}</p>
        </>
      }
      whatHappens={<RollersModel />}
      computed={<RollersComputed />}
      sweetSpot={
        build ? <RollersTrick roller={build} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RollersPlay
            key={JSON.stringify(build)}
            roller={build}
            onBuild={setBuild}
            trace={trace}
            onTrace={setTrace}
            held={held}
          />
          <RollersBuildCard roller={build} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The board gliding on its Reuleaux triangles, the centre's path drawn, for the overview. */
export function RollersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const roller = defaults.data?.rollers;
  return roller ? <RollersPlay roller={roller} trace preview paused={paused} /> : <PreviewPending />;
}

function RollersPlay({
  roller,
  onBuild,
  trace,
  onTrace,
  held,
  preview = false,
  paused = false,
}: {
  roller: Roller;
  onBuild?: (next: Roller) => void;
  trace: boolean;
  onTrace?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [push, setPush] = useState(0);
  // How far the board has gone, any way, since this play began: a quarter
  // turn of the rollers, and the reader has seen a corner come down.
  const travelled = useRef(0);
  const enough = (roller.width_m * Math.PI) / 2;
  const move = (next: number) => {
    travelled.current += Math.abs(next - push);
    if (travelled.current >= enough && !held?.shown) held?.show();
    setPush(next);
  };

  useFrameLoop(running, (dt) => {
    const next = push + PACE_M_S * (preview ? 1 : speed) * dt;
    // At the end of the push it starts again from the start.
    if (next > PUSH_M) setPush(0);
    else move(next);
  });

  // A check case's "Set it up": once the play is the case's roller, the board
  // pushed from the start.
  useCheckSetting("rollers", (setting) => {
    if (preview || !sameBuild(buildOf(roller, setting), roller)) return false;
    setPush(0);
    setRunning(true);
    return true;
  });

  const view = <RollersView roller={roller} push={push} trace={trace} />;
  const shown = useMemo(() => figures(roller), [roller]);
  if (preview) return view;

  const [, frontLaid] = laidOf(roller);
  const front = pose(roller, push, frontLaid.start, frontLaid.place);
  const constant = constantWidth(roller);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    { key: "push", label: t("experiments.rollers.play.push"), value: push * 100, digits: 0, unit: "cm" },
    { key: "board", label: t("experiments.rollers.play.board"), value: front.board_m * 100, digits: 1, unit: "cm" },
    { key: "centre", label: t("experiments.rollers.play.centre"), value: front.centre_m * 100, digits: 1, unit: "cm" },
    {
      key: "turn",
      label: t("experiments.rollers.play.turn"),
      value: (front.turn_rad * 180) / Math.PI,
      digits: 0,
      unit: "°",
    },
    constant
      ? {
          key: "bob",
          label: t("experiments.rollers.play.bob"),
          value: shown.centre_bob_m * 100,
          digits: 1,
          unit: "cm",
          held: held ? !held.shown : false,
        }
      : {
          key: "heave",
          label: t("experiments.rollers.play.heave"),
          value: shown.board_bob_m * 100,
          digits: 1,
          unit: "cm",
          held: held ? !held.shown : false,
        },
  ];
  const verdict =
    roller.shape === "oval"
      ? t("experiments.rollers.play.heaves", { bob: cm(shown.board_bob_m) })
      : roller.shape === "circle"
        ? t("experiments.rollers.play.round", { board: cm(shown.board_low_m), centre: cm(shown.centre_low_m) })
        : t("experiments.rollers.play.level", { board: cm(shown.board_low_m), bob: cm(shown.centre_bob_m) });
  return (
    <WidgetCard
      title={t("experiments.rollers.play.title")}
      hint={t("experiments.rollers.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setPush(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.rollers.play.roller")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={roller.shape}
            onChange={(v: Shape) => onBuild?.({ ...roller, shape: v })}
            options={SHAPES.map((s) => ({ value: s, label: t(`experiments.rollers.play.shapes.${s}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RollersView
              roller={roller}
              push={push}
              trace={trace}
              onGrab={() => setRunning(false)}
              onMove={(next) => move(next)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rollers.play.caption")}{" "}
              {t(constant ? "experiments.rollers.play.turned" : "experiments.rollers.play.in_step")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.rollers.play.trace")}
            description={t("experiments.rollers.play.trace_hint")}
            checked={trace}
            onCheckedChange={(on: boolean) => onTrace?.(on)}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}
