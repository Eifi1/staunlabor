import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VoronoiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/voronoi";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  after,
  APART_M,
  course,
  figures,
  household,
  MOST_ROUNDS,
  MOST_SEED,
  SIDE_M,
  STARTS,
  wayBetween,
  wells,
  WELLS,
  type Household,
  type LandFigures,
  type Point,
  type Setup,
  type Start,
} from "./simulate/voronoi";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VoronoiComputed, VoronoiModel, VoronoiTrick } from "./voronoi-sections";
import { CoatView, LandView, WayChart, type Hand } from "./voronoi-views";

type Look = "map" | "coat";
const LOOKS: readonly Look[] = ["map", "coat"];

/** Cells whose sizes differ by less than this share count as equal: their ratio is written 1.0. */
const EVEN = 1.05;
/** How long the preview shows the centred land, s. */
const PREVIEW_HOLD_S = 2;
/** Rounds a second: one at the start, where nearly everything happens, more and more later on. */
const pace = (rounds: number) => 1 + rounds / 4;
/** The widest numbers of the sentences that run with the centring. */
const WIDE = { well: "00", second: "00", near: "000", far: "000" };
const ROOM: Room = {
  at: "experiments.voronoi.play.status",
  widest: { own: WIDE, border: WIDE, corner: WIDE, coat: { ratio: "000.0" } },
};

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "count" | "seed" | "rounds" | "house_x" | "house_y") => settingNumber(setting, key, current[key]);
  return {
    start: STARTS.find((name) => name === setting.start) ?? current.start,
    count: n("count"),
    seed: n("seed"),
    rounds: n("rounds"),
    house_x: n("house_x"),
    house_y: n("house_y"),
  };
}

/**
 * Whose field is this (`experiments.voronoi`): land shared out among wells by nearness, a house that asks whose it is, and the wells' way to the
 * middle of their cells, from the browser port (`simulate/voronoi.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function VoronoiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.voronoi as VoronoiRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="voronoi"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.voronoi.at.task")}</p>
          <p>{t("experiments.voronoi.at.page")}</p>
        </>
      }
      whatHappens={<VoronoiModel />}
      computed={<VoronoiComputed />}
      sweetSpot={<VoronoiTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VoronoiPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wells centre themselves, first on the map, then as a giraffe's coat, for the overview. */
export function VoronoiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.voronoi as VoronoiRequest | undefined;
  return start ? <VoronoiPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The land as it stands: the setup with the rounds so far, the wells' course, and where a well is while the reader holds one. */
function useLand(start: VoronoiRequest) {
  const [setup, setSetup] = useState<Setup>(start);
  const [from, setFrom] = useState<readonly Point[]>(() => wells(start));
  // While a well is held only the cells follow it; its whole course would take too long for every move of a finger.
  const [moving, setMoving] = useState<readonly Point[] | null>(null);
  const way = useMemo(() => course(from), [from]);
  const ways = useMemo(() => way.map((points) => figures(points).typical_m), [way]);
  const rounds = moving ? 0 : setup.rounds;
  const points = useMemo(() => moving ?? after(way, rounds), [moving, way, rounds]);
  const shown = useMemo(() => figures(points), [points]);
  return {
    setup: { ...setup, rounds },
    points,
    ways,
    shown,
    /** Rounds or the house: the wells' course stays. */
    change: (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next })),
    /** Other wells, placed as the setup says. */
    place: (next: Setup) => {
      setMoving(null);
      setSetup(next);
      setFrom(wells(next));
    },
    /** A well in the reader's hand: from where all stand now, never onto another. */
    move: (well: number, at: Point) => {
      if (points.some((other, i) => i !== well && wayBetween(at, other) < APART_M)) return;
      setMoving(points.map((point, i) => (i === well ? at : point)));
    },
    letGo: () => {
      if (!moving) return;
      setFrom(moving);
      setSetup((was) => ({ ...was, rounds: 0 }));
      setMoving(null);
    },
  };
}

type Land = ReturnType<typeof useLand>;

/** Which of the page's sentences fits: whose the house is on the map, how even the patches are on the coat. */
function phaseOf(look: Look, home: Household, shown: LandFigures): string {
  if (look === "coat") return shown.largest_ha / shown.smallest_ha < EVEN ? "even" : "coat";
  if (home.ties > 2) return "corner";
  return home.ties === 2 ? "border" : "own";
}

function useStatus(look: Look, home: Household, shown: LandFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const words: Record<string, string> = {
    well: String(home.well + 1),
    second: String(home.second + 1),
    near: n(home.near_m),
    far: n(home.far_m),
    patches: String(shown.areas_ha.length),
    ratio: n(shown.largest_ha / shown.smallest_ha, 1),
  };
  return t(`experiments.voronoi.play.status.${phaseOf(look, home, shown)}`, words);
}

interface ControlsProps {
  land: Land;
  look: Look;
  onChange: (next: Partial<Setup>) => void;
  onPlace: (next: Partial<Setup>) => void;
  /** Stops the centring: the rounds are in the reader's hand. */
  onHold: () => void;
}

/** The rounds, how many wells are scattered, and where the house stands. */
function Controls({ land, look, onChange, onPlace, onHold }: ControlsProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.voronoi.play.${key}`);
  const { setup } = land;
  const house = (key: "house_x" | "house_y") => (
    <SliderField
      label={p(key)}
      unit="m"
      value={setup[key]}
      min={0}
      max={SIDE_M}
      step={10}
      digits={0}
      onChange={(v) => onChange({ [key]: Math.min(SIDE_M, Math.max(0, v)) })}
    />
  );
  return (
    <>
      {/* Held while the hand is in it: the clock would write over a number half typed. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("rounds")}
          unit=""
          value={setup.rounds}
          min={0}
          max={MOST_ROUNDS}
          step={1}
          digits={0}
          hint={p("rounds_hint")}
          onChange={(v) => onChange({ rounds: Math.min(MOST_ROUNDS, Math.max(0, Math.round(v))) })}
        />
      </div>
      {setup.start === "scattered" && (
        <SliderField
          label={p("count")}
          unit=""
          value={setup.count}
          min={WELLS[0]}
          max={WELLS[1]}
          step={1}
          digits={0}
          onChange={(v) => onPlace({ count: Math.min(WELLS[1], Math.max(WELLS[0], Math.round(v))) })}
        />
      )}
      {look === "map" && house("house_x")}
      {look === "map" && house("house_y")}
    </>
  );
}

/** The typical and the farthest way, the largest and the smallest cell. */
function VoronoiTiles({ shown }: { shown: LandFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.voronoi.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        // A decimal: one well of the grid nudged ends 0.2 m shorter, as the text says.
        tile("typical", shown.typical_m, 1, "m"),
        tile("farthest", shown.farthest_m, 0, "m"),
        tile("largest", shown.largest_ha, 1, "ha"),
        tile("smallest", shown.smallest_ha, 1, "ha"),
      ]}
    />
  );
}

interface ChoicesProps {
  start: Start;
  look: Look;
  onStart: (start: Start) => void;
  onLook: (look: Look) => void;
}

/** How the wells start, and whether the land is drawn as a map or as a coat. */
function Choices({ start, look, onStart, onLook }: ChoicesProps) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.voronoi.play.${key}`);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("start")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={start}
        onChange={onStart}
        options={STARTS.map((name) => ({ value: name, label: p(`starts.${name}`) }))}
      />
      <ToggleGroup
        label={p("look")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={look}
        onChange={onLook}
        options={LOOKS.map((name) => ({ value: name, label: p(`looks.${name}`) }))}
      />
    </div>
  );
}

/** The centring's clock: runs the rounds to their end, on the overview again and again with the other look. */
function useCentring(land: Land, { preview = false, paused = false }: PreviewMode, onAgain: () => void) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [held, setHeld] = useState(0);
  const { rounds } = land.setup;
  const done = rounds >= MOST_ROUNDS;
  useFrameLoop(running, (dt) => {
    if (!done) {
      land.change({ rounds: Math.min(MOST_ROUNDS, rounds + dt * pace(rounds)) });
      return;
    }
    if (!preview) {
      setRunning(false);
      return;
    }
    const over = held + dt > PREVIEW_HOLD_S;
    setHeld(over ? 0 : held + dt);
    if (over) onAgain();
  });
  /** Runs or stops; from the end it begins anew, and a reader who asked for reduced motion gets the end at once. */
  const run = (on: boolean) => {
    if (on && !startsRunning()) {
      land.change({ rounds: MOST_ROUNDS });
      return;
    }
    if (on && done) land.change({ rounds: 0 });
    setRunning(on);
  };
  return { running, setRunning, run, done };
}

function VoronoiPlay({ start, preview = false, paused = false }: { start: VoronoiRequest } & PreviewMode) {
  const { t } = useTranslation();
  const [look, setLook] = useState<Look>("map");
  const land = useLand(start);
  const { setup, points, shown } = land;
  const { running, setRunning, run, done } = useCentring(land, { preview, paused }, () => {
    setLook(look === "map" ? "coat" : "map");
    land.change({ rounds: 0 });
  });
  const house: Point = [setup.house_x, setup.house_y];
  const home = household(points, house);
  const status = useStatus(look, home, shown);

  /** What the reader sets stops the centring, or the next frame would overwrite it. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    land.change(next);
  };
  const place = (next: Partial<Setup>) => {
    setRunning(false);
    land.place({ ...setup, rounds: 0, ...next });
  };
  const hand: Hand = {
    onHouse: ([house_x, house_y]) => land.change({ house_x, house_y }),
    onWell: (well, at) => {
      setRunning(false);
      land.move(well, at);
    },
    onLetGo: land.letGo,
  };

  // A check case's "Set it up": its wells, rounds and house, on the map.
  useCheckSetting("voronoi", (setting) => {
    if (preview) return false;
    setLook("map");
    place(setupFrom(setup, setting));
    return true;
  });

  const scene =
    look === "map" ? (
      <LandView points={points} house={house} home={home} hand={preview ? undefined : hand} />
    ) : (
      <CoatView points={points} />
    );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.voronoi.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.rounds > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => land.change({ rounds: 0 })} onRunningChange={run} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => place({ start: "scattered", seed: Math.floor(Math.random() * (MOST_SEED + 1)) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <Choices start={setup.start} look={look} onStart={(next) => place({ start: next })} onLook={setLook} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(`caption_${look}`)} {setup.start === "london" && p("london")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <WayChart ways={land.ways} hexagon={shown.hexagon_m} rounds={setup.rounds} now={shown.typical_m} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls land={land} look={look} onChange={change} onPlace={place} onHold={() => setRunning(false)} />
          <VoronoiTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
