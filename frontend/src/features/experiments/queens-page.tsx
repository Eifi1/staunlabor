import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { QueensRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/queens";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BoardView, TreeView } from "./queens-board";
import { QueensColumn } from "./queens-column";
import { QueensComputed, QueensModel, QueensTrick } from "./queens-sections";
import {
  begun,
  emptied,
  jumped,
  PACES,
  pathOf,
  queensOn,
  ran,
  setupFrom,
  squaresOf,
  tapped,
  type Pace,
  type Setup,
} from "./queens-state";
import { newSearch, step, type Search } from "./simulate/queens";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The overview's search: slower than the page's fast one, and begun so many steps before the first solution. */
const PREVIEW_PACE = { step: 0.16, rest: 2.5 };
const PREVIEW_FROM = 194;

/**
 * Eight queens at peace (`experiments.queens`): a board the reader sets queens
 * on so that none threatens another, or has searched, row by row and back again
 * at the first clash, from the browser port (`simulate/queens.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function QueensPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.queens as QueensRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="queens"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.queens.at.board")}</p>
          <p>{t("experiments.queens.at.page")}</p>
          <p>{t("experiments.queens.at.history")}</p>
        </>
      }
      whatHappens={<QueensModel />}
      computed={<QueensComputed />}
      sweetSpot={<QueensTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QueensPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The search shortly before its first solution, then on, for the overview. */
export function QueensPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.queens as QueensRequest | undefined;
  return start ? <PreviewBoard start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewBoard({ start, paused }: { start: QueensRequest } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const from = useMemo(() => {
    let search = newSearch(start.n);
    for (let k = 0; k < PREVIEW_FROM; k++) search = step(search);
    return search;
  }, [start]);
  const [[search, waited], setClock] = useState<[Search, number]>([from, 0]);
  useFrameLoop(running, (dt) => {
    const [next, left] = ran(search, waited + dt, PREVIEW_PACE);
    setClock([next.done ? from : next, left]);
  });
  return <BoardView n={start.n} squares={squaresOf(start.n, search.queens)} row={search.queens.length} />;
}

/** Holds the state itself: kept by the page, every step of a search would set the text and its formulas anew. */
function QueensPlay({ start }: { start: QueensRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.queens.play.${key}`);
  const [setup, setSetup] = useState<Setup>(() => emptied(start.n));
  const { n, search } = setup;
  const [pace, setPace] = useState<Pace>("slow");
  const [waited, setWaited] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const active = running && search !== null && !search.done;
  useFrameLoop(active, (dt) => {
    if (!search) return;
    const [next, left] = ran(search, waited + dt, PACES[pace]);
    setWaited(left);
    if (next !== search) setSetup({ ...setup, search: next });
  });
  /** Any change by hand halts the search. */
  const change = (next: Setup) => {
    setRunning(false);
    setSetup(next);
  };
  useCheckSetting("queens", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });
  const run = (on: boolean) => {
    setWaited(0);
    setRunning(on);
    if (on) setSetup(begun(setup));
  };
  const squares = queensOn(setup);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={active}
            onRunningChange={run}
            started={search !== null && !search.done}
            labels={{ start: p("search") }}
          />
          <RestartButton
            labels={{ restart: p("clear") }}
            disabled={!search && squares.length === 0}
            onClick={() => change(emptied(n))}
          />
          <Button variant="secondary" size="sm" onClick={() => change(jumped(setup))}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("pace")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pace}
            onChange={(next: Pace) => setPace(next)}
            options={(Object.keys(PACES) as Pace[]).map((key) => ({ value: key, label: p(`paces.${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BoardView
              n={n}
              squares={squares}
              row={search && !search.done && search.queens.length < n ? search.queens.length : -1}
              onTap={(square) => change(tapped(setup, square))}
            />
            <figcaption className="text-center text-caption text-muted">{p("board_caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <TreeView n={n} queens={pathOf(setup)} seen={search?.boards ?? 0} />
            <figcaption className="text-center text-caption text-muted">{p("tree_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <QueensColumn setup={setup} onSide={(side) => change(emptied(side))} />
        </div>
      </div>
    </WidgetCard>
  );
}
