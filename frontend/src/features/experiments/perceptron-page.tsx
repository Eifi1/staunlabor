import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { PerceptronRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/perceptron";
import { ExhibitFrame } from "./exhibit-frame";
import { RoundsView } from "./perceptron-charts";
import { PerceptronColumn } from "./perceptron-column";
import { PerceptronComputed, PerceptronModel, PerceptronTrick } from "./perceptron-sections";
import { LayersView, PlaneView, SumView } from "./perceptron-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEGIN,
  BOARDS,
  CORNERS,
  MOST_OWN,
  OWN,
  OWN_PER,
  SIDE as EDGE,
  board as boardOf,
  done,
  fresh,
  goOn,
  joined,
  most,
  order as orderOf,
  own as ownBoard,
  type Board,
  type Dot,
  type Lesson,
} from "./simulate/perceptron";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Dots shown a second: to follow, to watch the line settle, and to the end. */
const SPEEDS = [3, 30, 1000] as const;
type Speed = (typeof SPEEDS)[number];

/** The dots the reader changes: those set on the own board, and the corners' kinds. */
interface Drawn {
  own: readonly Dot[];
  corners: readonly Dot[];
}
const DRAWN: Drawn = { own: OWN, corners: CORNERS };

function boardFrom(setup: PerceptronRequest, drawn: Drawn): Board {
  if (setup.board === "own") return ownBoard(drawn.own);
  const board = boardOf(setup.board, setup.n, setup.gap, setup.seed);
  return setup.board === "corners" ? { ...board, dots: drawn.corners } : board;
}

/** The setup a check case asks for. */
function setupFrom(current: PerceptronRequest, setting: CheckSetting): PerceptronRequest {
  return {
    board: BOARDS.find((name) => name === setting.board) ?? current.board,
    n: settingNumber(setting, "n", current.n),
    gap: settingNumber(setting, "gap", current.gap),
    seed: settingNumber(setting, "seed", current.seed),
    step: settingNumber(setting, "step", current.step),
  };
}

/** The dots a case sets on the own board, "x,y,kind" each; the board's first ones if it names none. */
function dotsFrom(setting: CheckSetting): readonly Dot[] {
  if (typeof setting.dots !== "string" || !setting.dots) return OWN;
  return setting.dots.split(" ").map((dot): Dot => {
    const [x, y, kind] = dot.split(",").map(Number);
    return [x, y, kind];
  });
}

/**
 * The machine that learns from its mistakes (`experiments.perceptron`):
 * Rosenblatt's perceptron on dots of two kinds, on a board with a hidden rule,
 * one of the reader's own, the four corners no line parts, and two pairs of
 * irises. From the browser port (`simulate/perceptron.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is
 * held back: how it learns is what the play shows, step by step.
 */
export function PerceptronPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.perceptron as PerceptronRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="perceptron"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.perceptron.at.dots")}</p>
          <p>{t("experiments.perceptron.at.play")}</p>
        </>
      }
      whatHappens={<PerceptronModel />}
      computed={<PerceptronComputed />}
      sweetSpot={<PerceptronTrick start={start} />}
    >
      {start ? <PerceptronPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** The machine at the start's dots, three a second, to its last mistake and round again, for the overview. */
export function PerceptronPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.perceptron as PerceptronRequest | undefined;
  return start ? <PerceptronFilm start={start} paused={paused} /> : <PreviewPending />;
}

/** Dots a second in the preview, and how many of them the finished line stands. */
const FILM = { rate: 6, hold: 24 } as const;

function PerceptronFilm({ start, paused = false }: { start: PerceptronRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const at = useMemo(() => boardOf(start.board, start.n, start.gap, start.seed), [start]);
  const row = useMemo(() => orderOf(at.dots.length, start.seed), [at, start.seed]);
  const whole = useMemo(() => goOn(at, row, BEGIN, 10_000).looks, [at, row]);
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((time + dt * FILM.rate) % (whole + FILM.hold)));
  const looks = Math.floor(time);
  const lesson = useMemo(() => goOn(at, row, BEGIN, looks), [at, row, looks]);
  return <PlaneView name={start.board} at={at} lesson={lesson} />;
}

/** The own board's dot nearest to a place in units, on its grid and within its edge. */
function dotAt(x: number, y: number, kind: 1 | -1): Dot {
  const part = (v: number) => Math.round(OWN_PER * Math.min(EDGE, Math.max(-EDGE, v)));
  return [part(x), part(y), kind];
}

function PerceptronPlay({ start }: { start: PerceptronRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState(start);
  const [drawn, setDrawn] = useState(DRAWN);
  const [shuffled, setShuffled] = useState(0);
  const [lesson, setLesson] = useState<Lesson>(BEGIN);
  // What a frame's part of a dot leaves over, at three a second.
  const [part, setPart] = useState(0);
  const [speed, setSpeed] = useState<Speed>(3);
  const [two, setTwo] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [brush, setBrush] = useState<1 | -1>(1);

  const { board: name, n, gap, seed } = setup;
  const at = useMemo(() => boardFrom({ board: name, n, gap, seed, step: 1 }, drawn), [name, n, gap, seed, drawn]);
  const row = useMemo(() => orderOf(at.dots.length, shuffled), [at, shuffled]);
  const limit = useMemo(() => most(at), [at]);
  const unseen = useMemo(() => (name === "rule" ? fresh(gap, seed) : null), [name, gap, seed]);
  const layered = two && name === "corners";

  useFrameLoop(running, (dt) => {
    const due = part + Math.min(dt, 0.05) * speed;
    const next = goOn(at, row, lesson, Math.floor(due));
    setPart(due % 1);
    setLesson(next);
    if (done(at, next)) setRunning(false);
  });

  const forget = () => {
    setRunning(false);
    setLesson(BEGIN);
  };
  const change = (next: PerceptronRequest) => {
    forget();
    setTwo(false);
    setSetup(next);
  };
  const paint = (next: Partial<Drawn>) => {
    forget();
    setDrawn({ ...drawn, ...next });
  };
  /** One dot more keeps what was learnt: the machine meets it in the next round. */
  const add = (dot: Dot) => {
    if (drawn.own.length >= MOST_OWN || drawn.own.some(([x, y]) => x === dot[0] && y === dot[1])) return;
    setDrawn({ ...drawn, own: [...drawn.own, dot] });
    setLesson(joined(lesson));
  };
  /** A corner changes its kind; an own dot takes the brush's, or goes if it has it already. */
  const pressed = (k: number) => {
    if (name === "corners") {
      paint({ corners: drawn.corners.map((dot, j): Dot => (j === k ? [dot[0], dot[1], -dot[2]] : dot)) });
      return;
    }
    const [x, y, kind] = drawn.own[k];
    const rest = drawn.own.filter((_, j) => j !== k);
    paint({ own: kind === brush ? rest : drawn.own.map((dot, j): Dot => (j === k ? [x, y, brush] : dot)) });
  };
  useCheckSetting("perceptron", (setting) => {
    const next = setupFrom(setup, setting);
    const dots = { own: dotsFrom(setting), corners: CORNERS };
    const board = boardFrom(next, dots);
    const order = settingNumber(setting, "order", 0);
    setRunning(false);
    setSetup(next);
    setDrawn(dots);
    setShuffled(order);
    setTwo(setting.layers === "two");
    setLesson(goOn(board, orderOf(board.dots.length, order), BEGIN, settingNumber(setting, "looks", 0)));
    return true;
  });

  const go = (on: boolean) => {
    if (on && done(at, lesson)) setLesson(BEGIN);
    setRunning(on);
  };
  const p = (key: string) => t(`experiments.perceptron.play.${key}`);
  const free = () => dotAt(2 * EDGE * (Math.random() - 0.5), 2 * EDGE * (Math.random() - 0.5), brush);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={go}
            started={lesson.looks > 0 && !done(at, lesson)}
            labels={{ start: p("show") }}
            disabled={layered || !at.dots.length}
          />
          <RestartButton labels={{ restart: p("forget") }} onClick={forget} />
          <Button
            variant="secondary"
            size="sm"
            disabled={layered || running || !at.dots.length || done(at, lesson)}
            onClick={() => setLesson(goOn(at, row, lesson, 2 * row.length, true))}
          >
            {p("next")}
          </Button>
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("shuffle")}
            disabled={layered}
            onClick={() => {
              forget();
              setShuffled(shuffled + 1);
            }}
          />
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
            value={name}
            onChange={(board: PerceptronRequest["board"]) => change({ ...setup, board })}
            options={BOARDS.map((value) => ({ value, label: p(`boards.${value}`) }))}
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
            <PlaneView
              name={name}
              at={at}
              lesson={lesson}
              two={layered}
              reveal={reveal}
              onPlace={name === "own" ? (x, y) => add(dotAt(x, y, brush)) : undefined}
              onPress={name === "own" || name === "corners" ? pressed : undefined}
            />
            <figcaption className="text-center text-caption text-muted">{p(`captions.${name}`)}</figcaption>
          </figure>
          <figure className="space-y-1">
            {layered ? <LayersView at={at} /> : <SumView at={at} lesson={lesson} step={setup.step} />}
            <figcaption className="text-center text-caption text-muted">
              {p(layered ? "captions.layers" : "captions.sum")}
            </figcaption>
          </figure>
          {!layered && (
            <figure className="space-y-1">
              <RoundsView lesson={lesson} />
              <figcaption className="text-center text-caption text-muted">{p("captions.rounds")}</figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <PerceptronColumn
            setup={setup}
            onSetup={change}
            onStep={(step) => setSetup({ ...setup, step })}
            at={at}
            lesson={lesson}
            limit={limit}
            unseen={unseen}
            two={layered}
            running={running}
            reveal={reveal}
            onReveal={setReveal}
            onTwo={(on) => {
              setRunning(false);
              setTwo(on);
            }}
            own={{ brush, onBrush: setBrush, onThrow: () => add(free()), onWipe: () => paint({ own: [] }) }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
