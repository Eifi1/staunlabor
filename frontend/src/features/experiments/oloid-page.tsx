import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oloid";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { OloidBuildCard, OloidComputed, OloidModel, OloidTrick, rolledOf } from "./oloid-sections";
import { OloidView, type Outline, RULINGS } from "./oloid-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ROUND, SHAPES, edges, pose, segment, type Body, type Shape } from "./simulate/oloid";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A steady pace along the way, m/s, a round in four seconds at 10 cm: the model has no forces. */
const PACE_M_S = 0.12;
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
const ARC_POINTS = 61;

/** The build a check case's setting asks for: its body and radius, the rest as `build`. */
function buildOf(build: Body, setting: CheckSetting): Body {
  const shape = SHAPES.find((s) => s === setting.shape) ?? build.shape;
  return { shape, radius_m: settingNumber(setting, "radius_m", build.radius_m) };
}

function outlineOf(body: Body): Outline {
  return {
    arcs: edges(body, ARC_POINTS),
    rulings: Array.from({ length: RULINGS }, (_, j) => segment(body, (ROUND * j) / RULINGS)),
  };
}

/**
 * The oloid (`experiments.oloid`): the body rolling over the floor, the
 * segment it lies on lit and the traces it leaves, the skin rolled flat, from
 * the browser port (`simulate/oloid.ts`, held to the engine by
 * `simulate.test.ts`). No route: the body comes with the defaults.
 */
export function OloidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Body | null>(null);
  const [trace, setTrace] = useState(true);
  const start = defaults.data?.oloid;
  const build: Body | null = built ?? start ?? null;
  // A check case's "Set it up": the body here; the play, built anew for it,
  // rolls a round from the start.
  useTakeCheckRequest("oloid", build, (setting, current) => {
    const next = buildOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="oloid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oloid.at.body")}</p>
          <p>{t("experiments.oloid.at.skin")}</p>
        </>
      }
      whatHappens={<OloidModel />}
      computed={<OloidComputed />}
      sweetSpot={build ? <OloidTrick body={build} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <OloidPlay
            key={JSON.stringify(build)}
            body={build}
            onBuild={setBuild}
            trace={trace}
            onTrace={setTrace}
            held={held}
          />
          <OloidBuildCard body={build} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The oloid rolling over the floor, its traces drawn, for the overview. */
export function OloidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const body = defaults.data?.oloid;
  return body ? <OloidPlay body={body} trace preview paused={paused} /> : <PreviewPending />;
}

function OloidPlay({
  body,
  onBuild,
  trace,
  onTrace,
  held,
  preview = false,
  paused = false,
}: {
  body: Body;
  onBuild?: (next: Body) => void;
  trace: boolean;
  onTrace?: (on: boolean) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [progress, setProgress] = useState(0);
  const rolled = useMemo(() => rolledOf(body), [body]);
  const outline = useMemo(() => outlineOf(body), [body]);
  // How far it has rolled, any way, since this play began: a whole round, and
  // every point of the skin has touched the floor.
  const travelled = useRef(0);
  const move = (next: number) => {
    travelled.current += Math.abs(next - progress);
    if (travelled.current >= ROUND * (1 - 1e-9) && !held?.shown) held?.show();
    setProgress(next);
  };

  useFrameLoop(running, (dt) => {
    const next = progress + ((ROUND * PACE_M_S) / rolled.shown.advance_m) * (preview ? 1 : speed) * dt;
    // At the end of the round it starts again from the start.
    if (next >= ROUND) {
      move(ROUND);
      setProgress(0);
    } else move(next);
  });

  // A check case's "Set it up": once the play is the case's body, a round from the start.
  useCheckSetting("oloid", (setting) => {
    if (preview || !sameBuild(buildOf(body, setting), body)) return false;
    setProgress(0);
    setRunning(true);
    return true;
  });

  const view = <OloidView rolled={rolled} outline={outline} progress={progress} trace={trace} />;
  if (preview) return view;

  const shown = rolled.shown;
  const p = pose(rolled.track, progress);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const tiles: Tile[] = [
    {
      key: "laid",
      label: t("experiments.oloid.play.laid"),
      value: (p.area_m2 / shown.area_m2) * 100,
      digits: 0,
      unit: "%",
    },
    { key: "way", label: t("experiments.oloid.play.way"), value: p.centre_x_m * 100, digits: 1, unit: "cm" },
    { key: "centre", label: t("experiments.oloid.play.centre"), value: p.centre_m * 100, digits: 2, unit: "cm" },
    { key: "line", label: t("experiments.oloid.play.line"), value: p.line_m * 100, digits: 1, unit: "cm" },
    {
      key: "bob",
      label: t("experiments.oloid.play.bob"),
      value: shown.centre_bob_m * 1000,
      digits: 1,
      unit: "mm",
      held: held ? !held.shown : false,
    },
  ];
  const verdict =
    body.shape === "oloid"
      ? t("experiments.oloid.play.whole", {
          area: formatNumber(shown.area_m2 * 1e4, 1, locale),
          radius: cm(body.radius_m),
          bob: formatNumber(shown.centre_bob_m * 1000, 1, locale),
        })
      : t("experiments.oloid.play.level", {
          area: formatNumber(shown.area_m2 * 1e4, 1, locale),
          height: formatNumber(shown.centre_low_m * 100, 2, locale),
        });
  return (
    <WidgetCard
      title={t("experiments.oloid.play.title")}
      hint={t("experiments.oloid.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setProgress(0)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.oloid.play.body")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={body.shape}
            onChange={(v: Shape) => onBuild?.({ ...body, shape: v })}
            options={SHAPES.map((s) => ({ value: s, label: t(`experiments.oloid.play.shapes.${s}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <OloidView
              rolled={rolled}
              outline={outline}
              progress={progress}
              trace={trace}
              onGrab={() => setRunning(false)}
              onMove={(next) => move(next)}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oloid.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Switch
            label={t("experiments.oloid.play.trace")}
            description={t("experiments.oloid.play.trace_hint")}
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
