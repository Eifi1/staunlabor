import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices, Shuffle, SkipForward, StepForward } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { DiceDecayRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DICE,
  EXHIBIT_DICE,
  EXHIBIT_MARKED,
  EXHIBIT_SIDES,
  MOST_DICE,
  chance,
  continuous,
  curve,
  expected,
  figures,
  throwDice,
  type Run,
} from "./simulate/decay";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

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

/** The drawing: its width and margin, the widest a box is for its height,
 *  and the largest cell a die takes. */
const VIEW = { width: 320, margin: 8, aspect: 1.6, cell: 30 } as const;
/** From this cell size on, a die shows its face: pips on a six-sided one,
 *  the number on the others. */
const FACE_FROM = 14;

const OUT_HUE = 1;
const COUNT_HUE = 2;
const EXPECT_HUE = 4;
const CONTINUOUS_HUE = 6;

/** The chart's samples between two throws, for the decay law drawn smooth,
 *  and the half-lives it shows before the throws carry it further. */
const PER_THROW = 4;
const CHART_HALF_LIVES = 4;

type Build = Omit<DiceDecayRequest, "seed">;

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

/** The box's grid: as many columns as keep it about `VIEW.aspect` times as
 *  wide as tall, each die a cell, the cell at most `VIEW.cell`. */
function layout(dice: number) {
  const columns = Math.ceil(Math.sqrt(dice * VIEW.aspect));
  const rows = Math.ceil(dice / columns);
  const cell = Math.min(VIEW.cell, (VIEW.width - 2 * VIEW.margin) / columns);
  const left = (VIEW.width - columns * cell) / 2;
  return { columns, rows, cell, left, height: rows * cell + 2 * VIEW.margin };
}

/** A die's outline, centred on the origin, `r` its half size: the shape its
 *  faces have (a triangle for four, a square for six, a diamond for eight, a
 *  kite for ten, a pentagon for twelve, a hexagon for twenty), schematic. */
function outline(sides: number, r: number): string {
  const polygon = (corners: [number, number][]) =>
    corners.map(([x, y]) => `${(x * r).toFixed(2)},${(y * r).toFixed(2)}`).join(" ");
  const regular = (n: number, turn: number) =>
    polygon(
      Array.from({ length: n }, (_, i) => {
        const a = turn + (2 * Math.PI * i) / n;
        return [Math.sin(a), -Math.cos(a)] as [number, number];
      }),
    );
  switch (sides) {
    case 4:
      return polygon([
        [0, -1],
        [1, 0.75],
        [-1, 0.75],
      ]);
    case 8:
      return regular(4, 0);
    case 10:
      return polygon([
        [0, -1],
        [0.85, 0.05],
        [0, 1],
        [-0.85, 0.05],
      ]);
    case 12:
      return regular(5, 0);
    case 20:
      return regular(6, Math.PI / 6);
    default:
      return regular(4, Math.PI / 4);
  }
}

/** Where a six-sided die's pips sit for each face, in its half size. */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ],
};

/** The box from above: every die still in at its place, showing the face the
 *  latest throw gave it, those the throw takes out in colour; the places of
 *  the dice already out stay empty. */
function BoxView({ sides, run, thrown }: { sides: number; run: Run; thrown: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const dice = run.lifetimes.length;
  const { columns, cell, left, height } = layout(dice);
  const r = cell * (sides === 6 ? 0.4 : 0.46);
  const showFace = cell >= FACE_FROM;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.decay.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {run.lifetimes.map((life, i) => {
        if (thrown > 0 && life < thrown) return null;
        const out = thrown > 0 && life === thrown;
        const face = thrown > 0 ? run.faces[i][thrown - 1] : 0;
        // The face of a die going out in the surface's colour on its own,
        // which the muted ink would not stand out from.
        const ink = out ? { fill: "var(--bg-surface)" } : { className: "fill-current" };
        // A die lands a little askew, differently on every throw: drawn, not computed.
        const wobble = ((i * 37 + thrown * 11) % 13) - 6;
        const x = left + ((i % columns) + 0.5) * cell + wobble * cell * 0.012;
        const y = VIEW.margin + (Math.floor(i / columns) + 0.5) * cell - wobble * cell * 0.008;
        return (
          <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${thrown > 0 ? wobble * 2 : 0})`}>
            <polygon
              points={outline(sides, r)}
              fill={out ? hue(OUT_HUE) : "var(--bg-surface)"}
              stroke="currentColor"
              strokeWidth={1}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {showFace &&
              face > 0 &&
              (sides === 6 ? (
                PIPS[face].map(([px, py], k) => (
                  <circle key={k} cx={px * r * 0.55} cy={py * r * 0.55} r={r * 0.17} {...ink} />
                ))
              ) : (
                <text
                  y={sides === 4 ? r * 0.35 : 0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={r * (face >= 10 ? 0.8 : 0.95)}
                  {...ink}
                >
                  {face}
                </text>
              ))}
          </g>
        );
      })}
    </svg>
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
  const hue = useChartHue();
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
  let stay: number | null = null;
  if (done) {
    let sum = 0;
    for (const life of run.lifetimes) sum += life;
    stay = sum / dice;
  }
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

  // The chart's frame: four half-lives, a sixteenth left on average, and on
  // with the throws past them; not the run's own end, which would tell the
  // reader beforehand when the box is empty.
  const shownTo = Math.min(last, Math.max(thrown, Math.ceil(CHART_HALF_LIVES * f.half_life)));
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
  const status =
    thrown === 0
      ? t("experiments.decay.play.waiting", { dice })
      : done
        ? t("experiments.decay.play.done", {
            count: last,
            throws: last,
            stay: formatNumber(stay ?? 0, 2, locale),
          })
        : t("experiments.decay.play.status", { throw: thrown, out: outNow ?? 0, left });
  return (
    <WidgetCard
      title={t("experiments.decay.play.title")}
      hint={t("experiments.decay.play.hint")}
      actions={
        <>
          {!done && (
            <Button size="sm" onClick={once}>
              <StepForward className="size-4" aria-hidden />
              {t("experiments.decay.play.once")}
            </Button>
          )}
          {!done &&
            (on ? (
              <RunPauseButton running onRunningChange={setRunning} />
            ) : (
              <Button variant="secondary" size="sm" onClick={() => setRunning(true)}>
                <Dices className="size-4" aria-hidden />
                {t("experiments.decay.play.until")}
              </Button>
            ))}
          {!done && (
            <Button variant="secondary" size="sm" onClick={all}>
              <SkipForward className="size-4" aria-hidden />
              {t("experiments.decay.play.all")}
            </Button>
          )}
          {thrown > 0 && <RestartButton onClick={restart} labels={{ restart: t("experiments.decay.play.again") }} />}
          <Button variant="secondary" size="sm" onClick={onNewDice}>
            <Shuffle className="size-4" aria-hidden />
            {t("experiments.decay.play.new")}
          </Button>
        </>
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
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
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
    </WidgetCard>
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

function DecayModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.decay.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.decay.model.intro")}</p>
      <Equation
        tex={String.raw`p = \frac{m}{s}`}
        reads={t("experiments.decay.model.chance")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "1" },
          { tex: "m", meaning: s("m"), unit: "1" },
          { tex: "s", meaning: s("s"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \langle N_k \rangle = N_0\,(1-p)^k = N_0\,e^{-\lambda k} \\ \lambda = \ln\frac{1}{1-p} \end{gathered}`}
        reads={t("experiments.decay.model.law")}
        symbols={[
          { tex: String.raw`\langle N_k \rangle`, meaning: s("mean"), unit: "1" },
          { tex: "N_0", meaning: s("n0"), unit: "1" },
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: s("per_throw") },
          { tex: "e", meaning: s("e"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`k_{1/2} = \frac{\ln 2}{\lambda} = \frac{\ln 2}{\ln\frac{1}{1-p}}`}
        reads={t("experiments.decay.model.half_life")}
        symbols={[{ tex: "k_{1/2}", meaning: s("half"), unit: s("throws") }]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sigma = \sqrt{N\,p\,(1-p)} \\ \sigma_k = \sqrt{N_0\,(1-p)^k\,\bigl(1-(1-p)^k\bigr)} \end{gathered}`}
        reads={t("experiments.decay.model.spread")}
        symbols={[
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "1" },
          { tex: "N", meaning: s("n"), unit: "1" },
          { tex: String.raw`\sigma_k`, meaning: s("sigma_k"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dN}{dt} = -\lambda\,N`}
        reads={t("experiments.decay.model.limit")}
        symbols={[
          { tex: String.raw`\frac{dN}{dt}`, meaning: s("rate"), unit: s("per_throw") },
          { tex: "t", meaning: s("t"), unit: s("throws") },
        ]}
      />
    </>
  );
}

function DecayComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.decay.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \langle N_{k+1} \rangle = (1-p)\,\langle N_k \rangle \\ \sigma_{k+1}^2 = (1-p)^2\,\sigma_k^2 + p\,(1-p)\,\langle N_k \rangle \end{gathered}`}
        reads={c("steps")}
        symbols={[{ tex: String.raw`\sigma_k^2`, meaning: c("variance"), unit: "1" }]}
      />
      <p>{c("random")}</p>
      <Equation
        tex={String.raw`a = \lfloor u\,s \rfloor + 1`}
        reads={c("face")}
        symbols={[
          { tex: "a", meaning: c("a"), unit: "1" },
          { tex: "u", meaning: c("u"), unit: "1" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function DecayTrick({ build }: { build: Build }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { dice, sides, marked } = build;
  const f = figures(dice, sides, marked);
  const rows = useMemo(() => {
    const p = chance(sides, marked);
    const end = Math.ceil(3 * f.continuous_half_life);
    return Array.from({ length: end * PER_THROW + 1 }, (_, j) => {
      const x = j / PER_THROW;
      return {
        x,
        dice: (100 * expected(dice, p, x)) / dice,
        continuous: (100 * continuous(dice, p, x)) / dice,
      };
    });
  }, [dice, sides, marked, f.continuous_half_life]);
  return (
    <>
      <p>{t("experiments.decay.sweet.memory")}</p>
      <p>{t("experiments.decay.sweet.rate")}</p>
      <Figures
        tiles={[
          { key: "half", label: t("experiments.decay.sweet.half"), value: f.half_life, digits: 2 },
          {
            key: "continuous",
            label: t("experiments.decay.sweet.continuous"),
            value: f.continuous_half_life,
            digits: 2,
          },
          { key: "life", label: t("experiments.decay.sweet.life"), value: f.mean_life, digits: 2 },
          { key: "empty", label: t("experiments.decay.sweet.empty", { dice }), value: f.empty_after, digits: 1 },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.decay.chart.trick_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          {
            key: "dice",
            label: t("experiments.decay.chart.law"),
            color: hue(EXPECT_HUE),
            dot: (point) =>
              Number.isInteger(point.x) ? <circle cx={point.cx} cy={point.cy} r={2.5} fill={point.color} /> : null,
          },
          {
            key: "continuous",
            label: t("experiments.decay.chart.continuous"),
            color: hue(CONTINUOUS_HUE),
            dashed: true,
          },
        ]}
        references={[{ value: 50, label: t("experiments.decay.chart.half") }]}
        axes={[
          {
            id: "y",
            title: t("experiments.decay.chart.share"),
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "x", title: t("experiments.decay.chart.throws"), format: (v) => formatNumber(v, 0, locale) }}
      />
      <p>{t("experiments.decay.sweet.band")}</p>
      <p>{t("experiments.decay.sweet.empty_text")}</p>
    </>
  );
}
