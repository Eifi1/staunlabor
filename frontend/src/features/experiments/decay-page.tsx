import { type Dispatch, type SetStateAction, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices, Shuffle, SkipForward, StepForward } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { type Build, DecayComputed, DecayModel, DecayTrick, EXPECT_HUE, PER_THROW } from "./decay-sections";
import { BoxView } from "./decay-views";
import { CHECKS } from "./checks/decay";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DICE,
  EXHIBIT_DICE,
  EXHIBIT_MARKED,
  EXHIBIT_SIDES,
  MOST_DICE,
  type Curve,
  type Run,
  chance,
  curve,
  expected,
  figures,
  throwDice,
} from "./simulate/decay";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and faster for a slow die. */
const SPEEDS = [1, 5] as const;
type Speed = (typeof SPEEDS)[number];

/** A throw every so many seconds at real time, while the box is thrown until
 *  empty: long enough to see which dice the throw takes out. Drawn, not
 *  computed: the dice know only throws. */
const THROW_S = 0.8;

/** The preview: a throw every half second, the empty box held a moment, then
 *  the next seed's dice; its first frame three throws in, a box already
 *  thinned with the latest throw's dice in colour. */
const PREVIEW_THROW_S = 0.5;
const PREVIEW_HOLD_S = 1.5;
const PREVIEW_START_S = 3 * PREVIEW_THROW_S + 0.1;

/** The fewest dice the slider offers: fewer, and the run is over before the
 *  curve says anything. */
const FEWEST_DICE = 10;
const DICE_STEP = 10;
const COUNT_HUE = 2;
const CHART_HALF_LIVES = 4;

/**
 * Decay with dice (`experiments.decay`): a box of dice thrown again and
 * again, the dice showing a face taken out removed, every throw drawn from
 * the seeded generator of the browser port (`simulate/decay.ts`, held to the
 * engine by `simulate.test.ts`), the count beside the decay law and its band.
 * No route.
 */
export function DecayPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.decay;
  const [build, setBuild] = useState<Build | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  // "New dice" starts throwing at once; a new box waits for its first throw.
  const [go, setGo] = useState(false);
  const held = useHeld();
  const shown: Build | null = build ?? (data ? { dice: data.dice, sides: data.sides, marked: data.marked } : null);
  const seed = seedHere ?? data?.seed ?? 0;
  // A check case's "Set it up": the box's dice, the die, its faces taken out
  // and, for a run, its seed.
  useCheckSetting("decay", (setting) => {
    if (!data || !shown) return false;
    const sides = Math.round(settingNumber(setting, "sides", shown.sides));
    setBuild({
      dice: Math.round(settingNumber(setting, "dice", shown.dice)),
      sides,
      marked: Math.min(sides - 1, Math.round(settingNumber(setting, "marked", shown.marked))),
    });
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    setGo(false);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="decay"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.decay.at.box")}</p>
          <p>{t("experiments.decay.at.fall")}</p>
          <p>{t("experiments.decay.at.atoms")}</p>
        </>
      }
      whatHappens={<DecayModel />}
      computed={<DecayComputed />}
      sweetSpot={<DecayTrick build={shown ?? { dice: EXHIBIT_DICE, sides: EXHIBIT_SIDES, marked: EXHIBIT_MARKED }} />}
    >
      {defaults.isPending || !data || !shown ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* A new box or a new seed is a new run: every die back in the box. */}
          <DecayPlay
            key={`${shown.dice} ${shown.sides} ${shown.marked} ${seed}`}
            build={shown}
            seed={seed}
            first={data.seed}
            held={held}
            startNow={go}
            onNewDice={() => {
              setSeed((seed + 1) >>> 0);
              setGo(true);
            }}
          />
          <DecayChange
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

/** Run after run thrown until the box is empty, each from the next seed. */
export function DecayPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.decay;
  return data ? (
    <DecayPlay
      build={{ dice: data.dice, sides: data.sides, marked: data.marked }}
      seed={data.seed}
      first={data.seed}
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

function DecayPlay({
  build,
  seed,
  first,
  held,
  startNow = false,
  onNewDice,
  preview = false,
  paused = false,
}: {
  build: Build;
  seed: number;
  /** The exhibit's first seed: the caption counts the runs from it. */
  first: number;
  held?: Held;
  startNow?: boolean;
  onNewDice?: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { dice, sides, marked } = build;
  const p = chance(sides, marked);
  const start = preview ? PREVIEW_START_S : 0;
  const clock = useRef(start);
  const [time, setTime] = useState(start);
  const [thrownHere, setThrown] = useState(0);
  const { running: on, setRunning } = useRunning({ preview, paused, initially: startNow });
  const [speed, setSpeed] = useState<Speed>(1);
  // The preview throws run after run, each from the next seed.
  const previewRun = useMemo(
    () => (preview ? throwDice(dice, sides, marked, seed) : null),
    [preview, dice, sides, marked, seed],
  );
  const loop = previewRun ? (previewRun.counts.length - 1) * PREVIEW_THROW_S + PREVIEW_HOLD_S : 1;
  const runIndex = preview ? Math.floor(time / loop) : 0;
  const runSeed = (seed + runIndex) >>> 0;
  const run = useMemo(
    () => (runIndex === 0 && previewRun ? previewRun : throwDice(dice, sides, marked, runSeed)),
    [previewRun, runIndex, dice, sides, marked, runSeed],
  );
  const last = run.counts.length - 1;
  const thrown = preview ? Math.min(last, Math.floor((time - runIndex * loop) / PREVIEW_THROW_S)) : thrownHere;
  const done = thrown >= last;
  const rolling = preview ? on : on && !done;

  // Lets the answer out once the box is half empty, the visitor's own half-life.
  const reach = (next: number) => {
    if (next >= last || 2 * run.counts[next] <= dice) held?.show();
  };
  useFrameLoop(rolling, (dt) => {
    if (preview) {
      clock.current += dt;
      setTime(clock.current);
      return;
    }
    clock.current += dt * speed;
    if (clock.current < THROW_S) return;
    clock.current -= THROW_S;
    const next = Math.min(last, thrownHere + 1);
    setThrown(next);
    reach(next);
    if (next >= last) setRunning(false);
  });

  const view = <BoxView sides={sides} run={run} thrown={thrown} />;
  if (preview) return view;

  const left = run.counts[thrown];
  const outNow = thrown > 0 ? run.counts[thrown - 1] - left : null;
  const stay = done ? averageStay(run, dice) : null;
  const average = curve(dice, p, last);
  const f = figures(dice, sides, marked);
  const answer = held?.shown ?? false;

  const once = () => {
    const next = Math.min(last, thrown + 1);
    setThrown(next);
    setRunning(false);
    reach(next);
  };
  const all = () => {
    setThrown(last);
    setRunning(false);
    reach(last);
  };
  const restart = () => {
    clock.current = 0;
    setThrown(0);
    setRunning(false);
  };

  return (
    <WidgetCard
      title={t("experiments.decay.play.title")}
      hint={t("experiments.decay.play.hint")}
      actions={
        <DecayActions
          done={done}
          running={on}
          thrown={thrown}
          setRunning={setRunning}
          onOnce={once}
          onAll={all}
          onRestart={restart}
          onNewDice={onNewDice}
        />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.decay.play.caption", {
                dice,
                die: t("experiments.decay.change.die_option", { sides }),
                run: (((seed - first) >>> 0) + 1).toLocaleString(locale),
              })}
            </figcaption>
          </figure>
          <DecayStatus dice={dice} thrown={thrown} last={last} left={left} out={outNow} stay={stay} />
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "throws", label: t("experiments.decay.figures.throws"), value: thrown, digits: 0 },
              { key: "left", label: t("experiments.decay.figures.left"), value: left, digits: 0 },
              { key: "out", label: t("experiments.decay.figures.out"), value: outNow, digits: 0 },
              { key: "stay", label: t("experiments.decay.figures.stay"), value: stay, digits: 2 },
              {
                key: "expected_left",
                label: t("experiments.decay.figures.expected_left"),
                value: average.mean[thrown],
                digits: 1,
                held: !answer,
              },
              {
                key: "expected_spread",
                label: t("experiments.decay.figures.expected_spread"),
                value: average.spread[thrown],
                digits: 1,
                held: !answer,
              },
              {
                key: "half_life",
                label: t("experiments.decay.figures.half_life"),
                value: f.half_life,
                digits: 2,
                held: !answer,
              },
            ]}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm text-secondary">{t("experiments.decay.play.expected")}</p>
            </HeldAnswer>
          )}
        </div>
      </div>
      <DecayChart
        run={run}
        thrown={thrown}
        dice={dice}
        p={p}
        average={average}
        halfLife={f.half_life}
        answer={answer}
      />
    </WidgetCard>
  );
}

/** How long a die stayed in the box on average, in throws, once all are out. */
function averageStay(run: Run, dice: number): number {
  let sum = 0;
  for (const life of run.lifetimes) sum += life;
  return sum / dice;
}

/** The play's buttons: one throw, until empty (or pause), all at once while
 *  dice are left; again once one is thrown; new dice always. */
function DecayActions({
  done,
  running,
  thrown,
  setRunning,
  onOnce,
  onAll,
  onRestart,
  onNewDice,
}: {
  done: boolean;
  running: boolean;
  thrown: number;
  setRunning: Dispatch<SetStateAction<boolean>>;
  onOnce: () => void;
  onAll: () => void;
  onRestart: () => void;
  onNewDice?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {!done && (
        <Button size="sm" onClick={onOnce}>
          <StepForward className="size-4" aria-hidden />
          {t("experiments.decay.play.once")}
        </Button>
      )}
      {!done &&
        (running ? (
          <RunPauseButton running onRunningChange={setRunning} />
        ) : (
          <IconAction
            icon={Dices}
            label={t("experiments.decay.play.until")}
            variant="secondary"
            onClick={() => setRunning(true)}
          />
        ))}
      {!done && (
        <Button variant="secondary" size="sm" onClick={onAll}>
          <SkipForward className="size-4" aria-hidden />
          {t("experiments.decay.play.all")}
        </Button>
      )}
      {thrown > 0 && <RestartButton onClick={onRestart} labels={{ restart: t("experiments.decay.play.again") }} />}
      <IconAction icon={Shuffle} label={t("experiments.decay.play.new")} variant="secondary" onClick={onNewDice} />
    </>
  );
}

/** The line under the box: waiting, the latest throw, or the run's end with
 *  the average stay. */
function DecayStatus({
  dice,
  thrown,
  last,
  left,
  out,
  stay,
}: {
  dice: number;
  thrown: number;
  last: number;
  left: number;
  out: number | null;
  stay: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const status =
    thrown === 0
      ? t("experiments.decay.play.waiting", { dice })
      : thrown >= last
        ? t("experiments.decay.play.done", {
            count: last,
            throws: last,
            stay: formatNumber(stay ?? 0, 2, locale),
          })
        : t("experiments.decay.play.status", { throw: thrown, out: out ?? 0, left });
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {status}
    </p>
  );
}

/** The dice left after each throw as dots; once the answer is out, the
 *  expected curve, its spread and the half mark beside them. */
function DecayChart({
  run,
  thrown,
  dice,
  p,
  average,
  halfLife,
  answer,
}: {
  run: Run;
  thrown: number;
  dice: number;
  p: number;
  average: Curve;
  halfLife: number;
  answer: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const last = run.counts.length - 1;
  // The chart's frame: four half-lives, a sixteenth left on average, and on
  // with the throws past them; not the run's own end, which would tell the
  // reader beforehand when the box is empty.
  const shownTo = Math.min(last, Math.max(thrown, Math.ceil(CHART_HALF_LIVES * halfLife)));
  const rows = [];
  for (let j = 0; j <= shownTo * PER_THROW; j++) {
    const x = j / PER_THROW;
    const k = j % PER_THROW === 0 ? j / PER_THROW : null;
    rows.push({
      x,
      count: k !== null && k <= thrown ? run.counts[k] : undefined,
      expected: expected(dice, p, x),
      upper: k !== null ? average.mean[k] + average.spread[k] : undefined,
      lower: k !== null ? average.mean[k] - average.spread[k] : undefined,
    });
  }
  return (
    <>
      <p className="text-sm text-secondary">{t("experiments.decay.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        connectNulls
        series={[
          {
            key: "count",
            label: t("experiments.decay.chart.count"),
            color: hue(COUNT_HUE),
            strokeWidth: 0,
            dot: (point) => <circle cx={point.cx} cy={point.cy} r={3} fill={point.color} />,
          },
          ...(answer
            ? [
                { key: "expected", label: t("experiments.decay.chart.expected"), color: hue(EXPECT_HUE) },
                {
                  key: "upper",
                  label: t("experiments.decay.chart.upper"),
                  color: hue(EXPECT_HUE),
                  dash: 2,
                  strokeWidth: 1,
                },
                {
                  key: "lower",
                  label: t("experiments.decay.chart.lower"),
                  color: hue(EXPECT_HUE),
                  dash: 2,
                  strokeWidth: 1,
                },
              ]
            : []),
        ]}
        references={answer ? [{ value: dice / 2, label: t("experiments.decay.chart.half") }] : []}
        axes={[
          {
            id: "y",
            title: t("experiments.decay.chart.dice"),
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "x", title: t("experiments.decay.chart.throws"), format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}

/** The faces that take a die out, as the status names them: the highest
 *  `marked` of `sides`. */
function useFaces(sides: number, marked: number): string {
  const { t } = useTranslation();
  if (marked === 1) return t("experiments.decay.change.faces_one", { face: sides });
  if (marked === 2) return t("experiments.decay.change.faces_two", { a: sides - 1, b: sides });
  return t("experiments.decay.change.faces_range", { from: sides - marked + 1, to: sides });
}

function DecayChange({ build, onChange }: { build: Build; onChange: (next: Build) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const faces = useFaces(build.sides, build.marked);
  return (
    <WidgetCard title={t("experiments.decay.change.title")} hint={t("experiments.decay.change.hint")}>
      <ToggleGroup
        label={t("experiments.decay.change.die")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(build.sides)}
        onChange={(v: string) => {
          const sides = Number(v);
          onChange({ ...build, sides, marked: Math.min(build.marked, sides - 1) });
        }}
        options={DICE.map((sides) => ({
          value: String(sides),
          label: t("experiments.decay.change.die_option", { sides }),
        }))}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.decay.change.dice")}
          unit=""
          value={build.dice}
          min={FEWEST_DICE}
          max={MOST_DICE}
          step={DICE_STEP}
          digits={0}
          hint={t("experiments.decay.change.dice_hint")}
          onChange={(v) => onChange({ ...build, dice: Math.round(v) })}
        />
        <SliderField
          label={t("experiments.decay.change.marked")}
          unit=""
          value={build.marked}
          min={1}
          max={build.sides - 1}
          step={1}
          digits={0}
          hint={t("experiments.decay.change.marked_hint")}
          onChange={(v) => onChange({ ...build, marked: Math.round(v) })}
        />
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.decay.change.status", {
          faces,
          p: formatNumber(chance(build.sides, build.marked), 3, locale),
        })}
      </p>
    </WidgetCard>
  );
}
