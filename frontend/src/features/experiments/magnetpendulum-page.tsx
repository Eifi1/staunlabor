import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagnetpendulumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magnetpendulum";
import { ExhibitFrame } from "./exhibit-frame";
import { MagnetpendulumComputed, MagnetpendulumModel, MagnetpendulumTrick } from "./magnetpendulum-sections";
import { LETTERS, lengthOf, MapView, ShareChart, TableView, useMapImage, type Sight } from "./magnetpendulum-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  NUDGES_MM,
  run,
  SQUARE_CM,
  type MagnetpendulumFigures,
  type Path,
  type Setup,
} from "./simulate/magnetpendulum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time is too fast to follow: the first ball is caught in little more than two seconds. */
type Speed = 0.1 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.1, 0.25, 1];
const FAR_CM = 40;
const DAMPING = { lowest: 0.15, highest: 0.4 } as const;
const HEIGHT_CM = { lowest: 2.5, highest: 3.5 } as const;
/** The map's widths, cm, and the decimals the two starting sliders have on it. */
const WIDTHS = [
  { cm: 88, digits: 1 },
  { cm: 2 * SQUARE_CM, digits: 1 },
  { cm: 4, digits: 2 },
  { cm: 0.4, digits: 3 },
  { cm: 0.04, digits: 4 },
] as const;
const [WHOLE, USUAL] = WIDTHS;
/** The buttons over the page's start: beside a magnet, balanced between two, and far out. */
const STARTS = [
  ["wild", {}],
  ["beside", { x_cm: 5, y_cm: 1 }],
  ["balance", { x_cm: -10, y_cm: 0 }],
  ["far", { x_cm: -10, y_cm: -40 }],
] as const;
/** The preview: a quarter of real time, up to so long after both balls are caught, s of the run. */
const PREVIEW_SPEED = 0.25;
const PREVIEW_REST_S = 0.8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A thousandth of a millimetre is as fine as a start is set: what a slider adds by rounding would send the ball elsewhere. */
const placeOf = (cm: number) => Math.round(1e4 * clamp(cm, -FAR_CM, FAR_CM)) / 1e4;

/** The map goes with the start: a wide one stands over the magnets, a close one moves once the start leaves it. */
function inSight(sight: Sight, { x_cm, y_cm }: Setup): Sight {
  const off = Math.max(Math.abs(x_cm), Math.abs(y_cm));
  if (sight.width >= USUAL.cm) return { width: off > SQUARE_CM ? WHOLE.cm : sight.width, cx: 0, cy: 0 };
  const beyond = Math.max(Math.abs(x_cm - sight.cx), Math.abs(y_cm - sight.cy)) > 0.5 * sight.width;
  return beyond ? { ...sight, cx: x_cm, cy: y_cm } : sight;
}

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    x_cm: n("x_cm"),
    y_cm: n("y_cm"),
    damping: n("damping"),
    height_cm: n("height_cm"),
    nudge_mm: n("nudge_mm"),
  };
}

/** When a run is over: both balls stand within a millimetre of their places, or stay between the magnets. */
const endOf = (balls: readonly [Path, Path]) =>
  Math.max(...balls.map((ball) => ball.rest_s ?? ball.moments[ball.moments.length - 1].t_s));

/** Which sentence says what is happening; its words are `experiments.magnetpendulum.play.status.<key>`. */
function statusKey(f: MagnetpendulumFigures, clock: number | null, end: number): string {
  if (clock === null || clock === 0) return "ready";
  if (clock >= end && (f.winner === null || f.twin === null)) {
    if (f.winner === f.twin) return "edge_both";
    return f.winner === null ? "edge_first" : "edge_second";
  }
  const first = f.caught_s !== null && clock >= f.caught_s;
  const second = f.twin_caught_s !== null && clock >= f.twin_caught_s;
  if (first && second) return f.winner === f.twin ? "same" : "other";
  if (first) return "one";
  return second ? "two" : "open";
}

/**
 * Which magnet wins (`experiments.magnetpendulum`): two iron balls let go a hair's breadth apart over three magnets, from the browser port
 * (`simulate/magnetpendulum.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MagnetpendulumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.magnetpendulum as MagnetpendulumRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="magnetpendulum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magnetpendulum.at.setup")}</p>
          <p>{t("experiments.magnetpendulum.at.again")}</p>
        </>
      }
      whatHappens={<MagnetpendulumModel />}
      computed={<MagnetpendulumComputed />}
      sweetSpot={<MagnetpendulumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagnetpendulumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two balls let go again and again over the painted map, in slow motion, for the overview. */
export function MagnetpendulumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magnetpendulum as MagnetpendulumRequest | undefined;
  return start ? <PreviewScene start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewScene({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const balls = useMemo(() => run(start), [start]);
  const map = useMapImage({ width: USUAL.cm, cx: 0, cy: 0 }, start);
  const last = Math.max(...balls.map((ball) => ball.caught_s ?? 0)) + PREVIEW_REST_S;
  useFrameLoop(running, (dt) => setClock((before) => (before >= last ? 0 : before + dt * PREVIEW_SPEED)));
  return <TableView balls={balls} clock={clock} half={SQUARE_CM} under={map} />;
}

/** Where the first ball is let go, how far beside it the second, the friction and the height over the magnets. */
function Controls({ setup, sight, onSetup }: { setup: Setup; sight: Sight; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.magnetpendulum.play.${key}`);
  const { digits } = WIDTHS.find(({ cm }) => cm === sight.width) ?? USUAL;
  /** The two starting sliders reach as far as the map does. */
  const place = (key: "x_cm" | "y_cm", middle: number) => (
    <SliderField
      label={p(key)}
      hint={p(`${key}_hint`)}
      unit="cm"
      value={setup[key]}
      min={placeOf(middle - sight.width / 2)}
      max={placeOf(middle + sight.width / 2)}
      step={10 ** -digits}
      digits={digits}
      onChange={(v) => onSetup({ ...setup, [key]: placeOf(v) })}
    />
  );
  const amount = (
    key: "damping" | "height_cm",
    unit: string,
    range: { lowest: number; highest: number },
    by: number,
  ) => (
    <SliderField
      label={p(key)}
      hint={p(`${key}_hint`)}
      unit={unit}
      value={setup[key]}
      min={range.lowest}
      max={range.highest}
      step={by}
      digits={2}
      onChange={(v) => onSetup({ ...setup, [key]: Math.round(100 * clamp(v, range.lowest, range.highest)) / 100 })}
    />
  );
  return (
    <>
      <ToggleGroup
        label={p("nudge")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.nudge_mm)}
        onChange={(v: string) => onSetup({ ...setup, nudge_mm: Number(v) })}
        options={NUDGES_MM.map((mm) => ({ value: String(mm), label: lengthOf(mm / 10, locale) }))}
      />
      {place("x_cm", sight.cx)}
      {place("y_cm", sight.cy)}
      {amount("damping", "", DAMPING, 0.01)}
      {amount("height_cm", "cm", HEIGHT_CM, 0.05)}
    </>
  );
}

/** The run's figures: when each ball is caught, when they part, and how the first comes to rest. */
function RunFigures({ f }: { f: MagnetpendulumFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit: string) => ({
    key,
    label: t(`experiments.magnetpendulum.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("caught", f.caught_s, 2, "s"),
        tile("twin_caught", f.twin_caught_s, 2, "s"),
        tile("parted", f.parted_s, 2, "s"),
        tile("changes", f.changes, 0, ""),
        tile("rest", f.rest_s, 1, "s"),
        tile("settled", f.settled_s, 1, "s"),
        tile("rest_place", f.rest_cm, 2, "cm"),
        tile("half", f.half_s, 2, "s"),
      ]}
    />
  );
}

/** The run's clock and what lets go, pauses and holds the balls again. */
function useRun(setup: Setup) {
  const balls = useMemo(() => run(setup), [setup]);
  const shown = useMemo(() => figures(setup, balls), [setup, balls]);
  const end = endOf(balls);
  const { running, setRunning } = useRunning({ initially: false });
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<Speed>(0.25);
  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });
  /** Both balls let go; for a reader who asked for reduced motion, straight to the end. */
  const release = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const go = (next: boolean) => {
    if (next && (clock === null || clock >= end)) release();
    else setRunning(next);
  };
  /** The balls are held again. */
  const hold = () => {
    setRunning(false);
    setClock(null);
  };
  return { balls, shown, end, running, clock, speed, setSpeed, release, go, hold };
}

function MagnetpendulumPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>(start);
  const [sight, setSight] = useState<Sight>({ width: USUAL.cm, cx: 0, cy: 0 });
  const { balls, shown, end, running, clock, speed, setSpeed, release, go, hold } = useRun(setup);

  /** Any change: the balls are held again, and the map keeps the start in sight. */
  const change = (next: Setup) => {
    hold();
    setSetup(next);
    setSight((before) => inSight(before, next));
  };
  const look = (width: number) => setSight(inSight({ width, cx: setup.x_cm, cy: setup.y_cm }, setup));

  // A check case's "Set it up": its start, friction and height.
  useCheckSetting("magnetpendulum", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.magnetpendulum.play.${key}`);
  const seconds = (s: number) => formatNumber(s, 1, locale);
  const says: Record<string, string> = {
    time: seconds(clock ?? 0),
    magnet: LETTERS[shown.winner ?? 0],
    twin: LETTERS[shown.twin ?? 0],
    nudge: lengthOf(setup.nudge_mm / 10, locale),
  };
  const room: Room = {
    at: "experiments.magnetpendulum.play.status",
    widest: { open: { time: seconds(Math.min(shown.caught_s ?? end, shown.twin_caught_s ?? end)) } },
  };
  const far = Math.max(Math.abs(setup.x_cm), Math.abs(setup.y_cm)) > SQUARE_CM - 1;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={release}>
            {p("release")}
          </Button>
          <RunPauseButton running={running} onRunningChange={go} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {STARTS.map(([key, over]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...start, ...over })}>
                {p(`starts.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <TableView balls={balls} clock={clock ?? 0} half={far ? WHOLE.cm / 2 : SQUARE_CM} />
            <figcaption className="text-center text-caption text-muted">{p("caption_table")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <MapView
              setup={setup}
              sight={sight}
              onPick={(x, y) => change({ ...setup, x_cm: placeOf(x), y_cm: placeOf(y) })}
            />
            <ToggleGroup
              label={p("width")}
              labelPlacement="above"
              size="sm"
              overflow="wrap"
              value={String(sight.width)}
              onChange={(v: string) => look(Number(v))}
              options={WIDTHS.map(({ cm }) => ({ value: String(cm), label: lengthOf(cm, locale) }))}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption_map")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ShareChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_share")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* Three lines kept free: the sentences differ in length, and the sliders below would jump. */}
          <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={room}>
            {t(`experiments.magnetpendulum.play.status.${statusKey(shown, clock, end)}`, says)}
          </StatusLine>
          <Controls setup={setup} sight={sight} onSetup={change} />
          <RunFigures f={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
