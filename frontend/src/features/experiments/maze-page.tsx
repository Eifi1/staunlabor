import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MazeRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/maze";
import { ExhibitFrame } from "./exhibit-frame";
import { ShareChart } from "./maze-charts";
import { CompareTable, MazeControls, MazeFigures, signed } from "./maze-column";
import { MazeComputed, MazeModel, MazeTrick } from "./maze-sections";
import { headingOf, MazeView, seenFrom } from "./maze-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  deadEndShare,
  ends,
  facts,
  flood,
  handShare,
  KINDS,
  maze,
  METHODS,
  mostIslands,
  tally,
  walk,
  WAYS,
  type Maze,
  type Plan,
  type Walk,
  type Way,
} from "./simulate/maze";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Method = MazeRequest["method"];

/** Whoever walks goes so many cells a second, but no walk lasts longer than so many seconds. */
const CELLS_S = 12;
const LONGEST_S = 14;
/** The preview: the hand's round and the counter's way out in turn, each so long, then a rest, s. */
const PREVIEW_WALK_S = 6;
const PREVIEW_REST_S = 3;
const PREVIEW_FROM_S = 5;

const seconds = (steps: number) => Math.min(LONGEST_S, steps / CELLS_S);
const SEEDS = 2 ** 32;

type Say = (key: string, o?: Record<string, string>) => string;

/**
 * A hand on the wall (`experiments.maze`): a drawn maze the reader walks himself, by the hand on
 * the wall, by Pledge's counter, by Trémaux's marks, at random or as water. All from the browser
 * port (`simulate/maze.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function MazePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.maze as MazeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="maze"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.maze.at.maze")}</p>
          <p>{t("experiments.maze.at.play")}</p>
        </>
      }
      whatHappens={<MazeModel />}
      computed={<MazeComputed />}
      sweetSpot={<MazeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MazePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

const planOf = ({ way, kind, side, islands, seed }: MazeRequest): Plan => ({ way, kind, side, islands, seed });

/** The page's maze walked by the hand, which comes round its island, and by the counter, which gets out. */
export function MazePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.maze as MazeRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(PREVIEW_FROM_S);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const round = PREVIEW_WALK_S + PREVIEW_REST_S;
  return (
    <PreviewWalk
      plan={planOf(start)}
      method={Math.floor(clock / round) % 2 === 0 ? "hand" : "pledge"}
      part={Math.min(1, (clock % round) / PREVIEW_WALK_S)}
    />
  );
}

function PreviewWalk({ plan, method, part }: { plan: Plan; method: "hand" | "pledge"; part: number }) {
  const { way, kind, side, islands, seed } = plan;
  const m = useMemo(() => maze({ way, kind, side, islands, seed }), [way, kind, side, islands, seed]);
  const walked = useMemo(() => walk(m, way, method, seed), [m, way, method, seed]);
  const at = Math.floor(part * (walked.cells.length - 1));
  return <Stage m={m} way={way} method={method} cells={walked.cells.slice(0, at + 1)} seen={null} />;
}

/** The maze with the way walked so far; the water spreads instead of walking. */
function Stage({
  m,
  way,
  method,
  cells,
  front = null,
  seen,
  onWalk,
}: {
  m: Maze;
  way: Way;
  method: Method;
  cells: readonly number[];
  front?: number | null;
  seen: ReadonlySet<number> | null;
  onWalk?: (cells: number[]) => void;
}) {
  const [start, goal] = ends(m, way);
  const far = useMemo(() => flood(m, start), [m, start]);
  const heading = cells.length > 1 ? headingOf(m.side, cells[cells.length - 2], cells[cells.length - 1]) : 0;
  return (
    <MazeView
      m={m}
      shown={{ cells, heading, start, goal, way, front, seen }}
      far={far}
      hand={method === "hand" || method === "pledge"}
      onWalk={onWalk}
    />
  );
}

/** What the reader is told: while something walks without a number that runs. */
function statusOf(
  s: Say,
  {
    method,
    walked,
    at,
    running,
    shortest,
  }: { method: Method; walked: Walk; at: number; running: boolean; shortest: number },
  locale: string,
): string {
  const n = (v: number) => formatNumber(v, 0, locale);
  const steps = n(at);
  if (method === "self") {
    if (walked.arrived) return s("there", { steps, shortest: n(shortest) });
    return at === 0 ? s("your_turn") : s("on_your_way", { steps });
  }
  const last = walked.cells.length - 1;
  if (running) return s(method === "water" ? "rising" : "walking");
  if (at === 0) return s("ready");
  if (at < last) return s("paused", { steps });
  if (method === "water") return s("water", { shortest: n(shortest) });
  if (walked.arrived) return s("there", { steps, shortest: n(shortest) });
  if (method === "drunk") return s("lost", { steps });
  const turns = signed(walked.turns[last], locale);
  if (method === "pledge") return s("runs_on", { turns });
  return s(walked.turns[last] < 0 ? "round_island" : "round_outer", { steps, turns });
}

/** The plan a check case asks for, over the reader's. */
function planFrom(current: Plan, setting: CheckSetting): Plan {
  const side = settingNumber(setting, "side", current.side);
  return {
    way: WAYS.find((way) => way === setting.way) ?? current.way,
    kind: KINDS.find((kind) => kind === setting.kind) ?? current.kind,
    side,
    islands: Math.min(settingNumber(setting, "islands", current.islands), mostIslands(side)),
    seed: settingNumber(setting, "seed", current.seed),
  };
}

const MANY: readonly Method[] = ["self", ...METHODS];

/** The fifty mazes of the reader's sort: a slider in the hand goes ahead of them. */
function useCompared({ way, kind, side, islands }: Plan) {
  const sort = useDeferredValue(`${way} ${kind} ${side} ${islands}`);
  return useMemo(() => {
    const [w, k, n, i] = sort.split(" ");
    const plan = { way: w, kind: k, side: Number(n), islands: Number(i), seed: 0 } as Plan;
    return { tallies: tally(plan), shares: handShare(plan), deadEnds: deadEndShare(plan) };
  }, [sort]);
}

function MazePlay({ start }: { start: MazeRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [plan, setPlan] = useState<Plan>(() => planOf(start));
  const [method, setMethod] = useState<Method>(start.method);
  const [gone, setGone] = useState(0);
  const [own, setOwn] = useState<readonly number[]>([]);
  const [inside, setInside] = useState(false);
  // The page waits: the walk is the reader's to start.
  const { running, setRunning } = useRunning({ initially: false });
  const m = useMemo(() => maze(plan), [plan]);
  const shown = useMemo(() => facts(plan), [plan]);
  const compared = useCompared(plan);
  const [from, goal] = ends(m, plan.way);
  const self = method === "self";
  const walked = useMemo<Walk>(() => {
    if (method !== "self") return walk(m, plan.way, method, plan.seed);
    const cells = own.length > 0 ? own : [from];
    return { cells, turns: [], arrived: cells[cells.length - 1] === goal };
  }, [method, m, plan, own, from, goal]);
  const total = walked.cells.length - 1;
  const at = self ? total : Math.min(total, Math.floor(gone));

  useFrameLoop(running && !self, (dt) => {
    const next = Math.min(total, gone + (dt * total) / seconds(total));
    setGone(next);
    if (next >= total) setRunning(false);
  });

  /** Another maze, another way or another walker starts from the start. */
  const anew = (next: Partial<Plan>, by: Method = method) => {
    setRunning(false);
    setGone(0);
    setOwn([]);
    setMethod(by);
    setPlan({ ...plan, ...next });
  };

  // A check case's "Set it up": its maze, walked to the end.
  useCheckSetting("maze", (setting) => {
    anew(planFrom(plan, setting), MANY.find((name) => name === setting.method) ?? method);
    setGone(Number.MAX_SAFE_INTEGER);
    return true;
  });

  const p: Say = (key, o) => t(`experiments.maze.play.${key}`, o);
  const cells = useMemo(() => walked.cells.slice(0, at + 1), [walked, at]);
  const seen = useMemo(
    () => (self && inside && !walked.arrived ? seenFrom(m, cells) : null),
    [self, inside, walked.arrived, m, cells],
  );
  const water = method === "water";
  const counted = method === "hand" || method === "pledge";
  return (
    <WidgetCard
      title={p("title")}
      hint={p(self ? "hint_self" : "hint")}
      actions={
        <>
          {!self && (
            <RunPauseButton
              running={running}
              onRunningChange={(next) => {
                if (next && at >= total) setGone(0);
                setRunning(next);
              }}
              started={at > 0 && at < total}
            />
          )}
          <RestartButton onClick={() => anew({})} disabled={at === 0} />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => anew({ seed: (plan.seed + 1) % SEEDS })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("method")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={method}
            onChange={(next: Method) => anew({}, next)}
            options={MANY.map((name) => ({ value: name, label: p(`methods.${name}`) }))}
          />
          <p className="text-sm">{p(`rule.${method}`)}</p>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={plan.way}
            onChange={(way: Way) => anew({ way })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <Stage
              m={m}
              way={plan.way}
              method={method}
              // The water first, the shortest way once it is there.
              cells={water && at < total ? [from] : cells}
              front={water ? at : null}
              seen={seen}
              onWalk={
                self
                  ? (next) => {
                      const end = walked.arrived ? -1 : next.indexOf(goal);
                      if (!walked.arrived) setOwn([...walked.cells, ...(end < 0 ? next : next.slice(0, end + 1))]);
                    }
                  : undefined
              }
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ShareChart shares={compared.shares} islands={plan.islands} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.maze.chart.caption", { way: p(`ways.${plan.way}`) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {self && (
            <Switch label={p("inside")} description={p("inside_hint")} checked={inside} onCheckedChange={setInside} />
          )}
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(
              (key, o) => p(`status.${key}`, o),
              { method, walked, at, running, shortest: shown.shortest },
              locale,
            )}
          </p>
          <Figures
            tiles={[
              { key: "steps", label: p("steps"), value: at, digits: 0 },
              ...(counted
                ? [{ key: "turns", label: p("turns"), value: walked.turns[at], digits: 0, note: p("turns_note") }]
                : []),
            ]}
          />
          <MazeControls plan={plan} change={(next) => anew(next)} />
          <MazeFigures plan={plan} facts={shown} deadEnds={compared.deadEnds} />
          <CompareTable tallies={compared.tallies} method={method} />
        </div>
      </div>
    </WidgetCard>
  );
}
