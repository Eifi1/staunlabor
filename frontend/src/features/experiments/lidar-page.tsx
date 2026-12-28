import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LidarRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lidar";
import { ExhibitFrame } from "./exhibit-frame";
import { LidarComputed, LidarModel, LidarTrick } from "./lidar-sections";
import { RoomView, TimesChart } from "./lidar-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEAMS,
  PANES,
  X_M,
  Y_M,
  figures,
  flightNs,
  mapped,
  scan,
  type Echo,
  type Pane,
  type Point,
  type Setup,
} from "./simulate/lidar";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many flashes a second the page shows: a turn in twelve seconds, where the real one takes a tenth. */
const FLASHES_PER_S = 30;
/** The overview's scanner turns once in four seconds. */
const PREVIEW_PER_S = 90;
/** While the beam turns, the sentence speaks of every tenth flash only, or no one could read it. */
const SAID = 10;
/** So many places' dots are kept; the oldest go first. */
const PLACES = 6;
const ERROR_NS = { lowest: 0, highest: 2 } as const;
const REACH_M = { lowest: 3, highest: 30 } as const;
/** Where the overview's scanner stands, one after the other, m. */
const TOUR = [
  { x_m: 2, y_m: 1.5 },
  { x_m: 6.5, y_m: 1.5 },
] as const;

/** A finished turn: from where, and which one it was, which draws the clock's errors. */
interface Turn {
  setup: Setup;
  turn: number;
}

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "x_m" | "y_m" | "error_ns" | "reach_m") => settingNumber(setting, key, current[key]);
  return {
    x_m: n("x_m"),
    y_m: n("y_m"),
    error_ns: n("error_ns"),
    reach_m: n("reach_m"),
    pane: PANES.find((pane) => pane === setting.pane) ?? current.pane,
  };
}

const distance = (from: Setup, dot: Point) => Math.hypot(dot[0] - from.x_m, dot[1] - from.y_m);

/** What is happening: nothing yet, one flash, or what the turns so far have brought. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  flash: Echo | null,
  done: readonly Turn[],
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.lidar.play.status.${key}`, values);
  if (flash) {
    const angle = n(flash.angle_deg, 1);
    if (!flash.dot) return say("faint", { angle });
    const way = distance(setup, flash.dot);
    const key = flash.kind === "pane" ? "wall" : flash.kind;
    return say(key, { angle, time: n(flightNs(way), 1), m: n(way, 2) });
  }
  const last = done.at(-1);
  if (!last) return say("ready");
  const { lost, ghosts, own } = figures(last.setup);
  const { pane } = last.setup;
  // Two turns from one spot are one place.
  const places = new Set(done.map((turn) => `${turn.setup.x_m} ${turn.setup.y_m}`));
  const known = say("known", {
    places: n(places.size, 0),
    share: n(100 * mapped(done.map((turn) => turn.setup)), 0),
  });
  if (pane === "mirror") return `${known} ${say("ghosts", { ghosts: n(ghosts, 0) })}`;
  if (pane === "glass") return `${known} ${say("own", { own: n(own, 0) })}`;
  return `${known} ${lost > 0 ? say("lost", { lost: n(lost, 0) }) : say("all")}`;
}

/** The widest numbers of the sentences that run with the beam. */
function roomOf(setup: Setup, locale: string): Room {
  const { longest_ns: longest } = figures(setup);
  const angle = formatNumber(BEAMS - 0.5, 1, locale);
  const widest = {
    angle,
    time: formatNumber(longest, 1, locale),
    m: formatNumber(longest / flightNs(1), 2, locale),
  };
  return {
    at: "experiments.lidar.play.status",
    widest: { wall: widest, behind: widest, ghost: widest, faint: { angle } },
  };
}

/**
 * The room felt out with light (`experiments.lidar`): a laser scanner turns in a room and times each flash's echo, from the browser port
 * (`simulate/lidar.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LidarPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lidar as LidarRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="lidar"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lidar.at.robot")}</p>
          <p>{t("experiments.lidar.at.dots")}</p>
        </>
      }
      whatHappens={<LidarModel setup={setup} />}
      computed={<LidarComputed />}
      sweetSpot={<LidarTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LidarPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The scanner turns in one half of the room, then in the other, again and again, for the overview. */
export function LidarPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lidar as LidarRequest | undefined;
  return start ? <LidarPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The partition's material and the four sliders. */
function Controls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lidar.play.${key}`);
  const slider = (key: "x_m" | "y_m" | "error_ns" | "reach_m", unit: string, lowest: number, highest: number) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: lowest,
    max: highest,
    value: setup[key],
    onChange: (v: number) =>
      onSetup({ ...setup, [key]: Math.round(100 * Math.min(highest, Math.max(lowest, v))) / 100 }),
  });
  return (
    <>
      <ToggleGroup
        label={p("pane")}
        labelPlacement="above"
        size="sm"
        value={setup.pane}
        onChange={(pane: Pane) => onSetup({ ...setup, pane })}
        options={PANES.map((pane) => ({ value: pane, label: p(`panes.${pane}`) }))}
      />
      <SliderField {...slider("x_m", "m", ...X_M)} step={0.1} digits={1} />
      <SliderField {...slider("y_m", "m", ...Y_M)} step={0.1} digits={1} />
      <SliderField {...slider("error_ns", "ns", ERROR_NS.lowest, ERROR_NS.highest)} step={0.05} digits={2} />
      <SliderField {...slider("reach_m", "m", REACH_M.lowest, REACH_M.highest)} step={0.5} digits={1} />
    </>
  );
}

/** What is known so far, and the figures of one turn from here. */
function RoomFigures({ setup, known }: { setup: Setup; known: number }) {
  const { t } = useTranslation();
  const f = figures(setup);
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.lidar.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("known", 100 * known, 0, "%"),
        tile("dots", f.dots, 0, ""),
        tile("lost", f.lost, 0, ""),
        tile("ghosts", f.ghosts, 0, ""),
        tile("error", 100 * f.error_m, 1, "cm"),
        tile("black", f.black_m, 1, "m"),
      ]}
    />
  );
}

/** The dots of all these echoes, those that stand where something is and those that do not. */
function sorted(echoes: readonly Echo[]): { dots: Point[]; ghosts: Point[] } {
  const of = (ghost: boolean) => echoes.flatMap(({ kind, dot }) => (dot && (kind === "ghost") === ghost ? [dot] : []));
  return { dots: of(false), ghosts: of(true) };
}

function LidarPlay({
  setup: given,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  /** How many flashes of the present turn are out; nothing between two turns. */
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [done, setDone] = useState<readonly Turn[]>([]);
  const [walls, setWalls] = useState(true);
  const setup = useMemo(
    () => (preview ? { ...given, ...TOUR[done.length % TOUR.length] } : given),
    [preview, given, done],
  );
  const turn = (done.at(-1)?.turn ?? 0) + 1;
  const echoes = useMemo(() => scan(setup, turn), [setup, turn]);
  const before = useMemo(() => done.flatMap((one) => scan(one.setup, one.turn)), [done]);
  const known = useMemo(() => mapped(done.map((one) => one.setup)), [done]);

  /** The turn is complete: its dots stay. */
  const finish = () => {
    setDone([...done, { setup, turn }].slice(-PLACES));
    setClock(null);
    setRunning(false);
  };
  useFrameLoop(running, (dt) => {
    // One frame may still come after the turn's last: it must not begin another turn, which would then stand at its first flash.
    if (clock === null) return;
    const next = clock + dt * (preview ? PREVIEW_PER_S : FLASHES_PER_S);
    if (next < BEAMS) return setClock(next);
    if (!preview) return finish();
    setDone(done.length < TOUR.length - 1 ? [...done, { setup, turn }] : []);
    setClock(0);
  });

  /** A turn from here; for a reader who asked for reduced motion, all of it at once. */
  const start = () => {
    if (!startsRunning()) return finish();
    setClock(0);
    setRunning(true);
  };
  /** Another place keeps the dots; another partition, clock or reach is another room or scanner, whose map begins anew. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    const same = next.pane === setup.pane && next.error_ns === setup.error_ns && next.reach_m === setup.reach_m;
    if (!same) setDone([]);
    onSetup?.(next);
  };

  // A check case's "Set it up": its place, partition, clock and reach.
  useCheckSetting("lidar", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const beam = clock === null ? null : Math.min(BEAMS - 1, Math.floor(clock));
  const now = beam === null ? [] : echoes.slice(0, beam + 1);
  const scene = (
    <RoomView
      setup={setup}
      echo={beam === null ? null : echoes[beam]}
      {...sorted([...before, ...now])}
      from={done.map((one) => [one.setup.x_m, one.setup.y_m] as const)}
      walls={walls}
      onPlace={preview ? undefined : (x_m, y_m) => change({ ...setup, x_m, y_m })}
    />
  );
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.lidar.play.${key}`);
  const last = done.at(-1);
  const shown = beam === null && last ? last.setup : setup;
  const said = beam === null ? null : echoes[running ? beam - (beam % SAID) : beam];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={start}>
            {p("scan")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => (next && clock === null ? start() : setRunning(next))}
            started={clock !== null}
          />
          <IconAction
            icon={Eraser}
            label={p("wipe")}
            onClick={() => {
              setRunning(false);
              setClock(null);
              setDone([]);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimesChart echoes={beam === null ? before.slice(-BEAMS) : now} from={[shown.x_m, shown.y_m]} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lidar.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Switch
            label={p("walls")}
            description={p("walls_hint")}
            checked={walls}
            onCheckedChange={(on: boolean) => setWalls(on)}
          />
          <Controls setup={setup} onSetup={change} />
          {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
          <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={roomOf(setup, locale)}>
            {statusOf(t, setup, said, done, locale)}
          </StatusLine>
          <RoomFigures setup={setup} known={known} />
        </div>
      </div>
    </WidgetCard>
  );
}
