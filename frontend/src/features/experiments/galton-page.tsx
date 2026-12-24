import { type Dispatch, type SetStateAction, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDown, Shuffle, SkipForward } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/galton";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { type Build, GaltonBuild, GaltonComputed, GaltonModel, GaltonTrick } from "./galton-sections";
import { BoardView, RATE_PER_S, flightOf, landedBy } from "./galton-views";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { type Drop, drop, figures } from "./simulate/galton";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and faster for a long run. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];

/** The preview's runs, five times real time, and the full heap held a moment. */
const PREVIEW_SPEED = 5;
const PREVIEW_HOLD_S = 1.5;
/** Where the preview's first frame stands in its first run: a heap half
 *  grown and balls in flight, the still a reader without motion sees. */
const PREVIEW_START = 0.6;

/** The run's last landing. */
function endOf(rows: number, balls: number): number {
  return (balls - 1) / RATE_PER_S + flightOf(rows);
}

/**
 * The Galton board (`experiments.galton`): balls dropped one by one through
 * rows of pins, every turn drawn from the seeded generator of the browser port
 * (`simulate/galton.ts`, held to the engine by `simulate.test.ts`), the
 * binomial heap beside them. No route.
 */
export function GaltonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.galton;
  const [build, setBuild] = useState<Build | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  // A new run from "New balls" starts at once; a new build waits for its drop.
  const [go, setGo] = useState(false);
  const held = useHeld();
  const shown: Build | null = build ?? (data ? { rows: data.rows, p: data.p, balls: data.balls } : null);
  const seed = seedHere ?? data?.seed ?? 0;
  // A check case's "Set it up": the rows, the tilt and, for the exhibit's run,
  // its balls and seed.
  useCheckSetting("galton", (setting) => {
    if (!data || !shown) return false;
    setBuild({
      rows: Math.round(settingNumber(setting, "rows", shown.rows)),
      p: settingNumber(setting, "p", shown.p),
      balls: Math.round(settingNumber(setting, "balls", shown.balls)),
    });
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    setGo(false);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="galton"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.galton.at.funnel")}</p>
          <p>{t("experiments.galton.at.heap")}</p>
          <p>{t("experiments.galton.at.tilt")}</p>
        </>
      }
      whatHappens={<GaltonModel />}
      computed={<GaltonComputed />}
      sweetSpot={<GaltonTrick build={shown ?? { rows: 12, p: 0.5, balls: 500 }} />}
    >
      {defaults.isPending || !data || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new board or a new seed is a new run: the balls back in the funnel. */}
          <GaltonPlay
            key={`${shown.rows} ${shown.p} ${shown.balls} ${seed}`}
            build={shown}
            seed={seed}
            first={data.seed}
            held={held}
            startNow={go}
            onNewBalls={() => {
              setSeed((seed + 1) >>> 0);
              setGo(true);
            }}
          />
          <GaltonBuild
            build={shown}
            onChange={(next) => {
              setBuild(next);
              setGo(false);
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Run after run poured into the bins, each from the next seed. */
export function GaltonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.galton;
  return data ? (
    <GaltonPlay
      build={{ rows: data.rows, p: data.p, balls: data.balls }}
      seed={data.seed}
      first={data.seed}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

function GaltonPlay({
  build,
  seed,
  first,
  held,
  startNow = false,
  onNewBalls,
  preview = false,
  paused = false,
}: {
  build: Build;
  seed: number;
  /** The exhibit's first seed: the caption counts the runs from it. */
  first: number;
  held?: Held;
  startNow?: boolean;
  onNewBalls?: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { rows, p, balls } = build;
  const end = endOf(rows, balls);
  const loop = end + PREVIEW_HOLD_S;
  const start = preview ? PREVIEW_START * end : 0;
  const clock = useRef(start);
  const [time, setTime] = useState(start);
  const [dropped, setDropped] = useState(startNow);
  const { running: on, setRunning } = useRunning({ preview, paused, initially: startNow });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  // The preview pours run after run, each from the next seed.
  const runIndex = preview ? Math.floor(time / loop) : 0;
  const runSeed = (seed + runIndex) >>> 0;
  const runTime = preview ? time - runIndex * loop : dropped ? time : -1;
  const run = useMemo(() => drop(rows, p, balls, runSeed), [rows, p, balls, runSeed]);
  const done = !preview && runTime >= end;
  const running = preview ? on : dropped && on && !done;

  useFrameLoop(running, (dt) => {
    clock.current += dt * speed;
    setTime(clock.current);
    if (!preview && clock.current >= end) held?.show();
  });

  const view = (
    <BoardView
      rows={rows}
      p={p}
      balls={balls}
      turns={run.turns}
      bins={run.bins}
      time={Math.max(0, runTime)}
      expected={!preview && (held?.shown ?? false)}
    />
  );
  if (preview) return view;

  const landed = landedBy(Math.max(0, runTime), balls, flightOf(rows));

  const restart = () => {
    clock.current = 0;
    setTime(0);
    setDropped(false);
    setRunning(false);
  };
  const all = () => {
    clock.current = end;
    setTime(end);
    setDropped(true);
    held?.show();
  };
  return (
    <WidgetCard
      title={t("experiments.galton.play.title")}
      hint={t("experiments.galton.play.hint")}
      actions={
        <GaltonActions
          dropped={dropped}
          done={done}
          running={on}
          setRunning={setRunning}
          onDrop={() => {
            setDropped(true);
            setRunning(true);
          }}
          onRestart={restart}
          onAll={all}
          onNewBalls={onNewBalls}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.galton.play.caption", {
                rows,
                bins: rows + 1,
                balls,
                run: (((seed - first) >>> 0) + 1).toLocaleString(locale),
              })}
            </figcaption>
          </figure>
          <GaltonStatus dropped={dropped} done={done} balls={balls} mean={run.mean} />
        </div>
        <div className={SIDE.column}>
          <LandedFigures run={run} landed={landed} rows={rows} p={p} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The landed balls' mean bin and spread, null before the first lands. */
function landedFigures(bins: readonly number[], landed: number): { mean: number | null; spread: number | null } {
  if (landed === 0) return { mean: null, spread: null };
  let sum = 0;
  for (let i = 0; i < landed; i++) sum += bins[i];
  const mean = sum / landed;
  let squares = 0;
  for (let i = 0; i < landed; i++) squares += (bins[i] - mean) ** 2;
  return { mean, spread: Math.sqrt(squares / landed) };
}

/** The play's buttons: drop, or pause and again once dropped; all at once
 *  until the heap is full; new balls always. */
function GaltonActions({
  dropped,
  done,
  running,
  setRunning,
  onDrop,
  onRestart,
  onAll,
  onNewBalls,
}: {
  dropped: boolean;
  done: boolean;
  running: boolean;
  setRunning: Dispatch<SetStateAction<boolean>>;
  onDrop: () => void;
  onRestart: () => void;
  onAll: () => void;
  onNewBalls?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {dropped ? (
        <>
          {!done && <RunPauseButton running={running} onRunningChange={setRunning} />}
          <RestartButton onClick={onRestart} labels={{ restart: t("experiments.galton.play.again") }} />
        </>
      ) : (
        <Button size="sm" onClick={onDrop}>
          <ArrowDown className="size-4" aria-hidden />
          {t("experiments.galton.play.drop")}
        </Button>
      )}
      {!done && (
        <Button variant="secondary" size="sm" onClick={onAll}>
          <SkipForward className="size-4" aria-hidden />
          {t("experiments.galton.play.all")}
        </Button>
      )}
      <IconAction icon={Shuffle} label={t("experiments.galton.play.new")} variant="secondary" onClick={onNewBalls} />
    </>
  );
}

/** The landed balls' figures beside the board, and the expected ones the
 *  answer holds back. */
function LandedFigures({
  run,
  landed,
  rows,
  p,
  held,
}: {
  run: Drop;
  landed: number;
  rows: number;
  p: number;
  held?: Held;
}) {
  const { t } = useTranslation();
  const { mean, spread } = landedFigures(run.bins, landed);
  const expected = figures(rows, p);
  const hidden = !(held?.shown ?? true);
  return (
    <>
      <Figures
        tiles={[
          { key: "landed", label: t("experiments.galton.figures.landed"), value: landed, digits: 0 },
          { key: "mean", label: t("experiments.galton.figures.mean"), value: mean, digits: 2 },
          { key: "spread", label: t("experiments.galton.figures.spread"), value: spread, digits: 2 },
          {
            key: "expected_mean",
            label: t("experiments.galton.figures.expected_mean"),
            value: expected.mean,
            digits: 2,
            held: hidden,
          },
          {
            key: "expected_spread",
            label: t("experiments.galton.figures.expected_spread"),
            value: expected.spread,
            digits: 2,
            held: hidden,
          },
        ]}
      />
      {held && (
        <HeldAnswer held={held}>
          <p className="text-sm text-secondary">{t("experiments.galton.play.expected")}</p>
        </HeldAnswer>
      )}
    </>
  );
}

/** The line under the board: waiting, falling, or the run's mean bin. */
function GaltonStatus({
  dropped,
  done,
  balls,
  mean,
}: {
  dropped: boolean;
  done: boolean;
  balls: number;
  mean: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {!dropped
        ? t("experiments.galton.play.waiting")
        : done
          ? t("experiments.galton.play.done", {
              balls,
              mean: formatNumber(mean, 2, locale),
            })
          : t("experiments.galton.play.falling")}
    </p>
  );
}
