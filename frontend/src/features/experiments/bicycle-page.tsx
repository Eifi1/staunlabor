import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Hand } from "lucide-react";
import { Button, LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BicycleBuild, BicycleComputed, BicycleModel, BicycleTrick, EigenChart } from "./bicycle-sections";
import { BicycleView, type Pose } from "./bicycle-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bicycle";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  fallen,
  figures,
  pushed,
  refusal,
  rhs,
  SPEED_MAX_M_S,
  withoutSpin,
  type Bicycle,
} from "./simulate/bicycle";
import { STEP_S } from "./simulate/numerics";
import { TO_DEG } from "./simulate/python";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Choice = "benchmark" | "skate";
const CHOICES: readonly Choice[] = ["benchmark", "skate"];

/** Real time, and a quarter of it, where the lean's first swing can be followed. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** A push has played this long, s, before the answer to the page's question comes out. */
const TRIED_AFTER_S = 4;
/** The track kept behind the rear wheel, m, a point every so often. */
const TRACK_KEPT_M = 15;
const TRACK_EVERY_M = 0.1;
/** The preview pushes its bicycle this often, s, one way and then the other. */
const PREVIEW_PUSH_S = 5;

/** What the reader has set: which bicycle, its wheels' spin, its trail (the
 *  bicycle's own while `null`) and its speed. */
interface Setup {
  choice: Choice;
  spin: boolean;
  trail: number | null;
  speed: number;
}

/** The bicycle the setup asks for, from the two the defaults bring. */
function built(bikes: Record<Choice, Bicycle>, s: Setup): Bicycle {
  const base = bikes[s.choice];
  const trailed = s.trail === null ? base : { ...base, trail_m: s.trail };
  const b = s.spin ? trailed : withoutSpin(trailed);
  return refusal(b) === null ? b : base;
}

/** Whether the play is the check case's: its bicycle, speed, spin and trail. */
function isSetUp(setting: CheckSetting, setup: Setup, b: Bicycle): boolean {
  const choice = setting.bike === "skate" ? "skate" : "benchmark";
  const spin = settingNumber(setting, "spin", setup.spin ? 1 : 0) !== 0;
  return (
    choice === setup.choice &&
    spin === setup.spin &&
    settingNumber(setting, "speed_m_s", setup.speed) === setup.speed &&
    settingNumber(setting, "trail_m", b.trail_m) === b.trail_m
  );
}

/** The ride: the time loop's state, the track behind it and how far it has rolled. */
interface Ride {
  y: number[];
  owed: number;
  side: 1 | -1;
  /** Time since the last push, s; `null` before the first. */
  since: number | null;
  track: [number, number][];
  rolled: number;
}

const upright = (): Ride => ({ y: pushed(0), owed: 0, side: 1, since: null, track: [[0, 0]], rolled: 0 });

function poseOf(r: Ride): Pose {
  return { lean: r.y[0], steer: r.y[1], heading: r.y[4], x: r.y[5], y: r.y[6], rolled: r.rolled, track: r.track };
}

/** The ride `steps` steps on, its track and its roll kept up. */
function ridden(r: Ride, f: ReturnType<typeof rhs>, steps: number): Ride {
  const y = advance(f, r.y, steps, STEP_S);
  const last = r.track[r.track.length - 1];
  const rolled = r.rolled + Math.hypot(y[5] - r.y[5], y[6] - r.y[6]);
  const track =
    Math.hypot(y[5] - last[0], y[6] - last[1]) >= TRACK_EVERY_M
      ? [...r.track, [y[5], y[6]] as [number, number]].slice(-Math.round(TRACK_KEPT_M / TRACK_EVERY_M))
      : r.track;
  return { ...r, y, rolled, track };
}

/** A push sideways: the lean rate set going, one way and then the other. An
 *  upended bicycle is set upright first. */
function pushedRide(r: Ride, pushRadS: number): Ride {
  const start = fallen(r.y) ? upright() : r;
  const y = [...start.y];
  y[2] += start.side * pushRadS;
  return { ...start, y, side: start.side === 1 ? -1 : 1, since: 0 };
}

/**
 * The bicycle that steers itself (`experiments.bicycle`): the benchmark's
 * linearised bicycle, or the two-mass-skate one, pushed sideways at the
 * reader's speed and stepped frame by frame by the browser port
 * (`simulate/bicycle.ts`, held to the engine by `simulate.test.ts`); the roots
 * against the speed from the same port. No route: the bicycles come with the
 * defaults.
 */
export function BicyclePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.bicycle ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  // Each check case taken is a new play, which pushes the case's bicycle.
  const [session, setSession] = useState(0);
  const held = useHeld();
  const setup =
    chosen ?? (data ? { choice: "benchmark" as Choice, spin: true, trail: null, speed: data.speed_m_s } : null);
  const bikes = data ? { benchmark: data.benchmark, skate: data.skate } : null;
  const b = bikes && setup ? built(bikes, setup) : null;
  // A check case's "Set it up": its bicycle, speed, spin and trail; the play,
  // built anew for it, pushes it.
  useTakeCheckRequest("bicycle", setup, (setting, current) => {
    const choice = setting.bike === "skate" ? "skate" : "benchmark";
    const trail = setting.trail_m;
    setSetup({
      choice,
      spin: settingNumber(setting, "spin", current.spin ? 1 : 0) !== 0,
      trail: typeof trail === "number" ? trail : current.trail,
      speed: settingNumber(setting, "speed_m_s", current.speed),
    });
    setSession((n) => n + 1);
  });
  return (
    <ExhibitFrame
      exhibit="bicycle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bicycle.at.push")}</p>
          <p>{t("experiments.bicycle.at.speed")}</p>
          <p>{t("experiments.bicycle.at.here")}</p>
        </>
      }
      whatHappens={<BicycleModel />}
      computed={<BicycleComputed />}
      sweetSpot={
        b && setup ? (
          <BicycleTrick b={b} speed={setup.speed} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !b || !setup || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new bicycle is a new ride, upright and straight ahead. */}
          <BicyclePlay
            key={`${session}:${JSON.stringify(b)}`}
            b={b}
            setup={setup}
            onSetup={setSetup}
            pushRadS={data.push_rad_s}
            held={held}
          />
          <BicycleBuild
            b={b}
            spin={setup.spin}
            trail={b.trail_m}
            onSpin={(spin) => setSetup({ ...setup, spin })}
            onTrail={(trail) => setSetup({ ...setup, trail })}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The benchmark at the page's start, pushed every few seconds, steering itself back, for the overview. */
export function BicyclePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.bicycle;
  return data ? (
    <BicyclePlay
      b={data.benchmark}
      setup={{ choice: "benchmark", spin: true, trail: null, speed: data.speed_m_s }}
      pushRadS={data.push_rad_s}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

/** The ride and its clock: stepped by the frame loop, pushed by the reader,
 *  the answer let out once a push has played. */
function useRide(
  b: Bicycle,
  speed: number,
  pushRadS: number,
  running: boolean,
  clock: number,
  held?: Held,
  preview = false,
) {
  const [first] = useState(() => (preview ? pushedRide(upright(), pushRadS) : upright()));
  const ride = useRef<Ride>(first);
  const [frame, setFrame] = useState(() => ({ pose: poseOf(first), pushed: first.since !== null }));
  const f = useMemo(() => rhs(b, speed), [b, speed]);
  useFrameLoop(running, (dt) => {
    let r = ride.current;
    if (!fallen(r.y)) {
      const owed = r.owed + (dt * clock) / STEP_S;
      const steps = Math.floor(owed);
      r = { ...ridden(r, f, steps), owed: owed - steps };
    }
    if (r.since !== null) {
      const since = r.since + dt * clock;
      r = { ...r, since };
      if (since > TRIED_AFTER_S || fallen(r.y)) held?.show();
      // The preview pushes again, and sets a fallen bicycle upright first.
      if (preview && since > PREVIEW_PUSH_S) r = pushedRide(r, pushRadS);
    }
    ride.current = r;
    setFrame({ pose: poseOf(r), pushed: r.since !== null });
  });
  const set = (next: Ride) => {
    ride.current = next;
    setFrame({ pose: poseOf(next), pushed: next.since !== null });
  };
  const { pose } = frame;
  return {
    pose,
    status: fallen([pose.lean, pose.steer]) ? "fallen" : frame.pushed ? "rolling" : "ready",
    push: () => set(pushedRide(ride.current, pushRadS)),
    restart: () => set(upright()),
  };
}

function BicyclePlay({
  b,
  setup,
  onSetup,
  pushRadS,
  held,
  preview = false,
  paused = false,
}: {
  b: Bicycle;
  setup: Setup;
  onSetup?: (next: Setup) => void;
  pushRadS: number;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clockHere, setClock] = useState<Speed>(1);
  const clock = preview ? 1 : clockHere;
  const ride = useRide(b, setup.speed, pushRadS, running, clock, held, preview);
  // Only once the page has set the case's bicycle: the page takes the request first.
  useCheckSetting("bicycle", (setting) => {
    if (preview || !isSetUp(setting, setup, b)) return false;
    ride.push();
    setRunning(true);
    return true;
  });
  const view = <BicycleView b={b} pose={ride.pose} />;
  if (preview) return view;
  const push = () => {
    ride.push();
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.bicycle.play.title")}
      hint={t("experiments.bicycle.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={push}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.bicycle.play.push")}
          </Button>
          <RestartButton labels={{ restart: t("experiments.bicycle.play.upright") }} onClick={ride.restart} />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.bicycle.play.bike")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.choice}
            onChange={(v: string) =>
              onSetup?.({ ...setup, choice: v === "skate" ? "skate" : "benchmark", trail: null })
            }
            options={CHOICES.map((c) => ({ value: c, label: t(`experiments.bicycle.bikes.${c}`) }))}
          />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bicycle.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.bicycle.play.speed")}
            unit="m/s"
            value={setup.speed}
            min={0}
            max={SPEED_MAX_M_S}
            step={0.1}
            digits={1}
            hint={t("experiments.bicycle.play.speed_hint", { kmh: formatNumber(setup.speed * 3.6, 1, locale) })}
            onChange={(v) => onSetup?.({ ...setup, speed: Math.min(SPEED_MAX_M_S, Math.max(0, v)) })}
          />
          <SpeedToggle speeds={SPEEDS} value={clockHere} onChange={setClock} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.bicycle.play.${ride.status}`)}
          </p>
          <PlayFigures b={b} speed={setup.speed} pose={ride.pose} held={held} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.bicycle.chart.hint")}</p>
        {/* Out with the verdict, whose button lets both out. */}
        {(held?.shown ?? true) && <EigenChart b={b} speed={setup.speed} />}
      </div>
    </WidgetCard>
  );
}

/** Beside the bicycle: its lean and steer now, the slowest motion's time at
 *  this speed, and, once tried, the verdict and the band. */
function PlayFigures({ b, speed, pose, held }: { b: Bicycle; speed: number; pose: Pose; held?: Held }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(b, speed), [b, speed]);
  const answer = held ? !held.shown : false;
  const band = shown.band;
  const tiles: Tile[] = [
    { key: "lean", label: t("experiments.bicycle.figures.lean"), value: pose.lean * TO_DEG, digits: 1, unit: "°" },
    { key: "steer", label: t("experiments.bicycle.figures.steer"), value: pose.steer * TO_DEG, digits: 1, unit: "°" },
    { key: "time", label: t("experiments.bicycle.figures.time"), value: shown.time_s, digits: 2, unit: "s" },
    {
      key: "from",
      label: t("experiments.bicycle.figures.from"),
      value: band?.[0],
      digits: 2,
      unit: "m/s",
      held: answer,
    },
    {
      key: "to",
      label: t("experiments.bicycle.figures.to"),
      value: band && band[1] < SPEED_MAX_M_S ? band[1] : null,
      digits: 2,
      unit: "m/s",
      held: answer,
    },
  ];
  const verdict = (
    <p className="text-sm font-medium text-primary">
      {t(`experiments.bicycle.verdict.${shown.verdict}`, { speed: formatNumber(speed, 1, locale) })}
    </p>
  );
  return (
    <>
      {held ? <HeldAnswer held={held}>{verdict}</HeldAnswer> : verdict}
      <Figures tiles={tiles} />
    </>
  );
}
