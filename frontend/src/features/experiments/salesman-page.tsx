import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { SalesmanRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/salesman";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { LengthsView, TriedView, type LengthRow } from "./salesman-charts";
import { SalesmanColumn } from "./salesman-column";
import { SalesmanComputed, SalesmanModel, SalesmanTrick } from "./salesman-sections";
import { BoardView } from "./salesman-views";
import {
  BOARDS,
  begin,
  board as boardOf,
  crossings,
  goOn,
  length,
  lowerBound,
  meanLength,
  nearest,
  shortest,
  untangle,
  untangled,
  type Board,
  type Search,
  type Tour,
} from "./simulate/salesman";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What is known of a board without the reader's doing. */
export interface Known {
  board: Board;
  /** The shortest trip, or null on the board of a hundred, where the page cannot find it. */
  shortest: { tour: Tour; km: number; steps: number } | null;
  /** The shortest trip's length, or one that none can go below. */
  least: number;
  mean: number;
}

/** Trips tried a second: one to watch, a blur, and as fast as the words reckon with. */
const SPEEDS = [4, 1000, 1_000_000] as const;
type Speed = (typeof SPEEDS)[number];
const SEEDS = 2 ** 32;

function know(setup: SalesmanRequest): Known {
  const board = boardOf(setup.board, setup.n, setup.seed);
  const mean = meanLength(board.km);
  if (setup.board === "hundred") {
    const known = length(board.km, untangled(board.km, nearest(board.km, 0)));
    return { board, shortest: null, least: lowerBound(board.km, known), mean };
  }
  const best = shortest(board.km);
  return { board, shortest: best, least: best.km, mean };
}

/** The setup a check case asks for. */
function setupFrom(current: SalesmanRequest, setting: CheckSetting): SalesmanRequest {
  return {
    board: BOARDS.find((name) => name === setting.board) ?? current.board,
    n: settingNumber(setting, "n", current.n),
    seed: settingNumber(setting, "seed", current.seed),
  };
}

/**
 * The shortest round trip (`experiments.salesman`): a string round the pins of
 * a board, wound by the reader, by quick rules or by trying every trip there
 * is. From the browser port (`simulate/salesman.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is
 * held back: the count of the trips stands beside the board, and buttons lay
 * every string.
 */
export function SalesmanPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.salesman as SalesmanRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<SalesmanRequest | null>(null);
  const setup = chosen ?? start;
  const pins = setup?.board === "burma" ? 14 : setup?.board === "hundred" ? 100 : (setup?.n ?? 10);
  return (
    <ExhibitFrame
      exhibit="salesman"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.salesman.at.board")}</p>
          <p>{t("experiments.salesman.at.play")}</p>
        </>
      }
      whatHappens={<SalesmanModel />}
      computed={<SalesmanComputed />}
      sweetSpot={<SalesmanTrick pins={pins} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SalesmanPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The string wound to the nearest town each time, then untangled, again and again, for the overview. */
export function SalesmanPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.salesman as SalesmanRequest | undefined;
  return start ? <SalesmanFilm setup={start} paused={paused} /> : <PreviewPending />;
}

/** Pictures a second of the preview, and how many of them each untangled string stands. */
const FILM = { rate: 3, hold: 4 } as const;

function filmOf(board: Board): Tour[] {
  const tour = nearest(board.km, 0);
  const pictures: Tour[] = tour.map((_, k) => tour.slice(0, k + 1));
  let held: Tour = tour;
  for (;;) {
    for (let k = 0; k < FILM.hold; k++) pictures.push(held);
    const after = untangle(board.km, held);
    if (after === held) return pictures;
    held = after;
  }
}

function SalesmanFilm({ setup, paused = false }: { setup: SalesmanRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const board = useMemo(() => boardOf(setup.board, setup.n, setup.seed), [setup]);
  const pictures = useMemo(() => filmOf(board), [board]);
  const [t, setT] = useState(0);
  useFrameLoop(running, (dt) => setT((t + dt * FILM.rate) % pictures.length));
  const order = pictures[Math.floor(t)];
  const closed = order.length === board.km.length;
  return (
    <BoardView
      name={setup.board}
      board={board}
      order={order}
      crossed={crossings(board.points, order, closed)}
      trial={null}
    />
  );
}

/** The string after a press on `pin`: on to it; back to it if it hangs there already; off it if it is the last. */
function pressed(order: Tour, pin: number, pins: number): Tour {
  const stop = order.indexOf(pin);
  if (order.length === pins) return stop === 0 ? [] : [pin];
  if (stop < 0) return [...order, pin];
  return stop === order.length - 1 ? order.slice(0, stop) : order.slice(0, stop + 1);
}

/** The strings to compare; the one in the reader's hand first, the shortest last. */
function rowsOf(known: Known, order: Tour, closed: boolean, search: Search): LengthRow[] {
  const { km } = known.board;
  const quick = nearest(km, order[0] ?? 0);
  return [
    { key: "yours", km: closed ? length(km, order) : null },
    { key: "nearest", km: length(km, quick) },
    { key: "untangled", km: length(km, untangled(km, quick)) },
    { key: "tried", km: search.tried ? search.best_km : null },
    { key: known.shortest ? "shortest" : "bound", km: known.least },
  ];
}

function SalesmanPlay({ setup, onSetup }: { setup: SalesmanRequest; onSetup: (next: SalesmanRequest) => void }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const known = useMemo(() => know(setup), [setup]);
  const { board } = known;
  const [order, setOrder] = useState<Tour>([]);
  const [search, setSearch] = useState<Search>(() => begin(board.km));
  // What a frame's part of a trip leaves over, at four a second.
  const [part, setPart] = useState(0);
  const [speed, setSpeed] = useState<Speed>(4);
  const pins = board.km.length;
  const closed = order.length === pins;

  useFrameLoop(running, (dt) => {
    const due = part + Math.min(dt, 0.05) * speed;
    const next = goOn(board.km, search, Math.floor(due));
    setPart(due % 1);
    setSearch(next);
    if (next.tried) setOrder(next.best);
    if (next.done) setRunning(false);
  });

  const lay = (next: Tour) => {
    setRunning(false);
    setOrder(next);
  };
  const clear = (km: Board["km"]) => {
    lay([]);
    setSearch(begin(km));
  };
  const change = (next: SalesmanRequest) => {
    clear(boardOf(next.board, next.n, next.seed).km);
    onSetup(next);
  };
  useCheckSetting("salesman", (setting) => {
    const next = setupFrom(setup, setting);
    const { board: at, shortest: best } = know(next);
    const tried = goOn(at.km, begin(at.km), settingNumber(setting, "tried", 0));
    onSetup(next);
    setSearch(tried);
    lay(setting.lay === "nearest" ? nearest(at.km, 0) : setting.lay === "shortest" ? (best?.tour ?? []) : tried.best);
    return true;
  });

  const go = (on: boolean) => {
    if (on && search.done) setSearch(begin(board.km));
    setRunning(on);
  };
  const p = (key: string) => t(`experiments.salesman.play.${key}`);
  const crossed = crossings(board.points, order, closed);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={search.tried > 0 && !search.done}
            labels={{ start: p("try_all") }}
          />
          <RestartButton labels={{ restart: p("clear") }} onClick={() => clear(board.km)} />
          <Button
            variant="secondary"
            size="sm"
            disabled={!closed || running || untangle(board.km, order) === order}
            onClick={() => lay(untangle(board.km, order))}
          >
            {p("untangle")}
          </Button>
          {(setup.board === "random" || setup.board === "hundred") && (
            <IconAction
              icon={Shuffle}
              variant="secondary"
              label={p("again")}
              onClick={() => change({ ...setup, seed: (setup.seed + 1) % SEEDS })}
            />
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("board")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.board}
            onChange={(board: SalesmanRequest["board"]) => change({ ...setup, board })}
            options={BOARDS.map((name) => ({ value: name, label: p(`boards.${name}`) }))}
          />
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("speed")}
            labelOf={(s) => p(`speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BoardView
              name={setup.board}
              board={board}
              order={order}
              crossed={crossed}
              trial={running ? search.order : null}
              onPress={(pin) => lay(pressed(order, pin, pins))}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(`caption_boards.${setup.board}`)}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <LengthsView rows={rowsOf(known, order, closed, search)} />
            <figcaption className="text-center text-caption text-muted">{p("caption_lengths")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TriedView search={search} mean={known.mean} least={known.least} />
            <figcaption className="text-center text-caption text-muted">{p("caption_tried")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SalesmanColumn
            setup={setup}
            onSetup={change}
            known={known}
            order={order}
            crossed={crossed.length}
            search={search}
            running={running}
            onLay={lay}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
