import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TreeringsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/treerings";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  calendar,
  figures,
  grow,
  LAST_YEAR,
  NOTABLE_T,
  OVERLAP,
  REACH,
  reach,
  RINGS,
  scan,
  SEED,
  SHARE_PCT,
  trueLag,
  WOODS,
  type RingFigures,
  type Setup,
} from "./simulate/treerings";
import { SIDE } from "./stage";
import { TreeringsComputed, TreeringsModel, TreeringsTrick } from "./treerings-sections";
import { CalendarView, MatchView } from "./treerings-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to while a wood slides, so that its line breaks stay. */
const ROOM: Room = {
  at: "experiments.treerings.play.status",
  widest: { lies: { year: "0000", compared: "000", t: "\u221200.00" } },
};
/** The run: so many years a second along the calendar, and how long the preview rests at the best place, s. */
const YEARS_S = 30;
const REST_S = 3;
/** The preview begins with three woods fixed and the fourth so many years back. */
const PREVIEW = { fixed: 3, from: 100 } as const;

const within = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const mostOverlap = (rings: number) => Math.min(OVERLAP[1], rings - REACH);

/** The first `count` woods, each fixed where it fits best. */
function bestChain(setup: Setup, count: number): number[] {
  const placed = [0];
  while (placed.length < count) placed.push(figures(scan(setup, placed), 0).best.lag);
  return placed;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => Math.round(settingNumber(setting, key, current[key]));
  const rings = within(n("rings"), RINGS);
  return {
    rings,
    overlap: within(n("overlap"), [OVERLAP[0], mostOverlap(rings)]),
    share_pct: within(n("share_pct"), SHARE_PCT),
    seed: within(n("seed"), SEED),
  };
}

/** Where the wood in hand lies and what its t is worth; with all woods fixed, whether the calendar is right. */
function useStatus(setup: Setup, placed: readonly number[], shown: RingFigures, running: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.treerings.play.status.${key}`, values);
  if (placed.length === WOODS) {
    const wrong = placed.filter((lag, wood) => lag !== trueLag(setup, wood)).length;
    const oldest = (lag: number) => String(LAST_YEAR - lag - setup.rings + 1);
    const done = say("done", { year: oldest(placed[WOODS - 1]) });
    const truth = { wrong: String(wrong), of: String(WOODS - 1), truth: oldest(trueLag(setup, WOODS - 1)) };
    return `${done} ${wrong ? say("wrong", truth) : say("right")}`;
  }
  const { match, best } = shown;
  const lies = say("lies", {
    wood: String(placed.length + 1),
    year: String(LAST_YEAR - match.lag),
    compared: String(match.compared),
    t: formatNumber(match.t, 2, locale),
  });
  if (running) return lies;
  const notable = Math.round(100 * match.t) >= 100 * NOTABLE_T;
  const kind = match.lag === best.lag ? (notable ? "best" : "weak") : notable ? "chance" : "none";
  return `${lies} ${say(kind)}`;
}

/**
 * The calendar in the wood (`experiments.treerings`): old woods slid along one another until their rings agree, each fixed one carrying
 * the calendar further back, from the browser port (`simulate/treerings.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function TreeringsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.treerings as TreeringsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="treerings"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.treerings.at.beam")}</p>
          <p>{t("experiments.treerings.at.page")}</p>
        </>
      }
      whatHappens={<TreeringsModel />}
      computed={<TreeringsComputed />}
      sweetSpot={<TreeringsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TreeringsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The fourth wood sliding along the calendar of three until it lies right, for the overview. */
export function TreeringsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.treerings as TreeringsRequest | undefined;
  return start ? <TreeringsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

interface Controls {
  setup: Setup;
  shown: RingFigures;
  status: string;
  running: boolean;
  /** All woods are fixed: none left to slide. */
  done: boolean;
  /** How many years the calendar has. */
  years: number;
  onLag: (lag: number) => void;
  /** Other trees: the calendar begins anew. */
  onSetup: (next: Setup) => void;
  /** The reader is in the place's field. */
  onHold: () => void;
}

/** Where the wood lies, what the trees are like, and the figures, in the column beside the views. */
function TreeringsControls({ setup, shown, status, running, done, years, onLag, onSetup, onHold }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.treerings.play.${key}`);
  const { match, positions } = shown;
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("lag")}
          hint={p("lag_hint")}
          unit={p("years")}
          value={match.lag}
          min={0}
          max={positions - 1}
          step={1}
          digits={0}
          disabled={done}
          onChange={(v) => onLag(Math.round(within(v, [0, positions - 1])))}
        />
      </div>
      <SliderField
        label={p("rings")}
        hint={p("rings_hint")}
        unit=""
        value={setup.rings}
        min={RINGS[0]}
        max={RINGS[1]}
        step={1}
        digits={0}
        onChange={(v) => {
          const rings = Math.round(within(v, RINGS));
          onSetup({ ...setup, rings, overlap: Math.min(setup.overlap, mostOverlap(rings)) });
        }}
      />
      <SliderField
        label={p("overlap")}
        hint={p("overlap_hint")}
        unit={p("years")}
        value={setup.overlap}
        min={OVERLAP[0]}
        max={mostOverlap(setup.rings)}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, overlap: Math.round(within(v, [OVERLAP[0], mostOverlap(setup.rings)])) })}
      />
      <SliderField
        label={p("share")}
        hint={p("share_hint")}
        unit="%"
        value={setup.share_pct}
        min={SHARE_PCT[0]}
        max={SHARE_PCT[1]}
        step={1}
        digits={0}
        onChange={(v) => onSetup({ ...setup, share_pct: Math.round(within(v, SHARE_PCT)) })}
      />
      <StatusLine room={ROOM} aria-live={running ? "off" : "polite"}>
        {status}
      </StatusLine>
      <Figures
        tiles={[
          { key: "years", label: p("calendar_years"), value: years, digits: 0 },
          { key: "t", label: p("t"), value: match.t, digits: 2 },
          { key: "r", label: p("r"), value: match.r, digits: 2 },
          { key: "one", label: p("chance_one"), value: 100 * shown.chance_one, digits: 2, unit: "%" },
          { key: "any", label: p("chance_any"), value: 100 * shown.chance_any, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

/** The woods fixed, the place of the one in hand, and all that follows from them. */
function useCalendar(start: TreeringsRequest, preview: boolean) {
  const [setup, setSetup] = useState<Setup>(start);
  const [placed, setPlaced] = useState<readonly number[]>(() => (preview ? bestChain(start, PREVIEW.fixed) : [0]));
  // How many years back the wood in hand lies; beyond the last place it rests at the best one.
  const [at, setAt] = useState<number>(preview ? PREVIEW.from : 0);
  const done = placed.length === WOODS;
  // With all woods fixed, the last one is shown against the calendar it was laid on.
  const base = useMemo(() => (done ? placed.slice(0, -1) : placed), [done, placed]);
  const woods = useMemo(() => grow(setup), [setup]);
  const held = useMemo(() => calendar(setup, base), [setup, base]);
  const found = useMemo(() => scan(setup, base), [setup, base]);
  const best = useMemo(() => figures(found, 0).best.lag, [found]);
  const lag = done ? placed[WOODS - 1] : at > found.length - 1 ? best : Math.floor(at);
  const shown = useMemo(() => figures(found, lag), [found, lag]);
  return { setup, setSetup, placed, setPlaced, at, setAt, done, base, woods, held, found, best, shown };
}

function TreeringsPlay({ start, preview = false, paused = false }: { start: TreeringsRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { setup, setSetup, placed, setPlaced, at, setAt, done, base, woods, held, found, best, shown } = useCalendar(
    start,
    preview,
  );
  const status = useStatus(setup, placed, shown, running);

  useFrameLoop(running && !done, (dt) => {
    const next = at + dt * YEARS_S;
    if (preview) setAt(next > found.length - 1 + REST_S * YEARS_S ? 0 : next);
    else if (next < found.length - 1) setAt(next);
    else {
      setAt(best);
      setRunning(false);
    }
  });

  /** Lays the woods out anew, the next one `lag` years back. */
  const lay = (next: Setup, fixed: readonly number[], lag: number) => {
    setRunning(false);
    setSetup(next);
    setPlaced(fixed);
    setAt(lag);
  };
  const run = (on: boolean) => {
    // The search is over at the best place; asked for again, it begins at the start.
    if (on && at === best) setAt(0);
    setRunning(on);
  };

  // A check case's "Set it up": its trees, as many woods fixed as it says, the next one at its place.
  useCheckSetting("treerings", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    lay(next, bestChain(next, settingNumber(setting, "fixed", 1)), settingNumber(setting, "lag", 0));
    return true;
  });

  const wood = base.length;
  const scene = <MatchView wood={wood + 1} widths={woods[wood]} held={held} lag={shown.match.lag} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.treerings.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={at > 0} disabled={done} />
          <RestartButton onClick={() => lay(setup, [0], 0)} labels={{ restart: p("again") }} />
          <IconAction
            icon={Shuffle}
            label={p("another")}
            variant="secondary"
            onClick={() => lay({ ...setup, seed: (setup.seed % SEED[1]) + 1 }, [0], 0)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" variant="secondary" disabled={done} onClick={() => lay(setup, placed, best)}>
            {p("to_best")}
          </Button>
          <Button size="sm" disabled={done} onClick={() => lay(setup, [...placed, shown.match.lag], 0)}>
            {p("fix")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={placed.length === 1}
            onClick={() => lay(setup, placed.slice(0, -1), placed[placed.length - 1])}
          >
            {p("undo")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <CalendarView rings={setup.rings} found={found} placed={placed} hand={shown.match} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.treerings.whole.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TreeringsControls
            setup={setup}
            shown={shown}
            status={status}
            running={running}
            done={done}
            years={reach(setup, placed)}
            onLag={(lag) => lay(setup, placed, lag)}
            onSetup={(next) => lay(next, [0], 0)}
            onHold={() => setRunning(false)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
