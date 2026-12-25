import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/needle";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  FLOOR_STRIPS,
  FLOOR_WIDTH,
  LONGEST,
  MOST_NEEDLES,
  SHORTEST,
  crossings,
  estimate,
  figures,
  mean,
  needles,
  share,
  spread,
  type Needle,
} from "./simulate/needle";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";
import { Equation } from "@eifi1/ui-kit/math";

/** What a press drops: one needle, ten, a hundred, a thousand. */
const BATCHES = [1, 10, 100, 1000] as const;

/** From this many needles the expected share and the band are out: enough for
 *  the reader's own count to have said something first. */
const HELD_UNTIL = 100;

/** The most needles drawn: the latest, so the floor stays a floor at a
 *  hundred thousand (two thousand long needles hid it under one colour); the
 *  count takes them all. */
const DRAWN = 1000;

/** The chart: from ten needles on, the first-order band being too narrow
 *  below (the estimate scatters half as wide again at ten), at this many
 *  points a decade. */
const CHART_FROM = 10;
const CHART_PER_DECADE = 24;

/** The drawing: pixels per line spacing, and the floor's margin past the
 *  centres' area, in spacings. */
const PX = 40;
const MARGIN = 0.25;

const CROSS_HUE = 1;
const ESTIMATE_HUE = 2;
const PI_HUE = 4;

/** The preview: needles laid at this rate up to its most, held, then a new
 *  throw; its first frame a floor already a third full. */
const PREVIEW_RATE = 60;
const PREVIEW_MOST = 600;
const PREVIEW_HOLD_S = 2;
const PREVIEW_START_S = 4;

/** The slider's step, and a mark at the needle as long as the spacing. */
const RATIO_STEP = 0.05;

/**
 * Buffon's needle (`experiments.needle`): needles dropped on a floor of lines
 * from the seeded generator of the browser port (`simulate/needle.ts`, held to
 * the engine by `simulate.test.ts`), each crossing counted, and π estimated
 * from the count with the band it keeps to. No route.
 */
export function NeedlePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.needle;
  const [ratioHere, setRatio] = useState<number | null>(null);
  const [seedHere, setSeed] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  // The needles of the latest press, drawn brighter than the rest.
  const [fresh, setFresh] = useState(0);
  const held = useHeld();
  const ratio = ratioHere ?? data?.ratio ?? 1;
  const seed = seedHere ?? data?.seed ?? 0;
  const lay = (next: number) => {
    setFresh(next - count);
    setCount(next);
    if (next >= HELD_UNTIL) held.show();
  };
  // A check case's "Set it up": the needles' length, how many lie on the floor
  // and, where the case names it, the throw's seed.
  useCheckSetting("needle", (setting) => {
    if (!data) return false;
    setRatio(settingNumber(setting, "ratio", ratio));
    setSeed(Math.round(settingNumber(setting, "seed", seed)));
    const next = Math.min(MOST_NEEDLES, Math.round(settingNumber(setting, "needles", count)));
    setFresh(next);
    setCount(next);
    if (next >= HELD_UNTIL) held.show();
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="needle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.needle.at.floor")}</p>
          <p>{t("experiments.needle.at.pi")}</p>
          <p>{t("experiments.needle.at.buffon")}</p>
        </>
      }
      whatHappens={<NeedleModel />}
      computed={<NeedleComputed />}
      sweetSpot={<NeedleTrick />}
    >
      {defaults.isPending || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <NeedlePlay
            ratio={ratio}
            seed={seed}
            first={data.seed}
            count={count}
            fresh={fresh}
            held={held}
            onLay={lay}
            onPickUp={() => {
              setSeed((seed + 1) >>> 0);
              setCount(0);
              setFresh(0);
            }}
          />
          <NeedleChange ratio={ratio} onChange={setRatio} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Throw after throw laid on the floor, each from the next seed. */
export function NeedlePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.needle;
  return data ? <NeedlePreviewPlay ratio={data.ratio} seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function NeedlePreviewPlay({ ratio, seed, paused }: { ratio: number; seed: number; paused: boolean }) {
  const clock = useRef(PREVIEW_START_S);
  const [time, setTime] = useState(PREVIEW_START_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const loop = PREVIEW_MOST / PREVIEW_RATE + PREVIEW_HOLD_S;
  const run = Math.floor(time / loop);
  const count = Math.min(PREVIEW_MOST, Math.floor((time - run * loop) * PREVIEW_RATE));
  const runSeed = (seed + run) >>> 0;
  const all = useMemo(() => needles(PREVIEW_MOST, runSeed), [runSeed]);
  const laid = all.slice(0, count);
  return <FloorView ratio={ratio} laid={laid} counts={laid.map((n) => crossings(n, ratio))} fresh={10} />;
}

/** The floor from above: its lines, and the latest needles, those across a
 *  line in colour, the latest press brighter. */
function FloorView({ ratio, laid, counts, fresh }: { ratio: number; laid: Needle[]; counts: number[]; fresh: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const from = Math.max(0, laid.length - DRAWN);
  const bright = Math.max(from, laid.length - fresh);
  // Four paths, not a line per needle: two thousand segments in one `d` each.
  const paths = { oldCross: "", oldMiss: "", newCross: "", newMiss: "" };
  for (let i = from; i < laid.length; i++) {
    const n = laid[i];
    const hx = 0.5 * ratio * n.dx;
    const hy = 0.5 * ratio * n.dy;
    const d = `M${((n.x - hx) * PX).toFixed(1)},${((n.y - hy) * PX).toFixed(1)}L${((n.x + hx) * PX).toFixed(1)},${((n.y + hy) * PX).toFixed(1)}`;
    const crossing = counts[i] > 0;
    if (i >= bright) {
      if (crossing) paths.newCross += d;
      else paths.newMiss += d;
    } else if (crossing) paths.oldCross += d;
    else paths.oldMiss += d;
  }
  const left = -MARGIN * PX;
  const width = (FLOOR_WIDTH + 2 * MARGIN) * PX;
  const height = (FLOOR_STRIPS + 2 * MARGIN) * PX;
  return (
    <svg
      viewBox={`${left} ${left} ${width} ${height}`}
      role="img"
      aria-label={t("experiments.needle.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: FLOOR_STRIPS + 1 }, (_, k) => (
        <line
          key={k}
          x1={left}
          y1={k * PX}
          x2={left + width}
          y2={k * PX}
          stroke="currentColor"
          strokeOpacity={0.7}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <path
        d={paths.oldMiss}
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeWidth={1}
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={paths.oldCross}
        stroke={hue(CROSS_HUE)}
        strokeOpacity={0.55}
        strokeWidth={1}
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={paths.newMiss}
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={paths.newCross}
        stroke={hue(CROSS_HUE)}
        strokeWidth={1.75}
        strokeLinecap="round"
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function NeedlePlay({
  ratio,
  seed,
  first,
  count,
  fresh,
  held,
  onLay,
  onPickUp,
}: {
  ratio: number;
  seed: number;
  /** The exhibit's first seed: the caption counts the throws from it. */
  first: number;
  count: number;
  fresh: number;
  held: Held;
  onLay: (next: number) => void;
  onPickUp: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const laid = useMemo(() => (count > 0 ? needles(count, seed) : []), [count, seed]);
  const counts = useMemo(() => laid.map((n) => crossings(n, ratio)), [laid, ratio]);
  let hits = 0;
  let total = 0;
  for (const c of counts) {
    if (c > 0) hits += 1;
    total += c;
  }
  const expected = figures(ratio);
  const guess = total > 0 ? estimate(ratio, count, total) : null;

  // The running estimate, sampled evenly on the logarithmic axis.
  const chartRows = useMemo(() => {
    if (counts.length < CHART_FROM) return [];
    const sums: number[] = [];
    let sum = 0;
    for (const c of counts) sums.push((sum += c));
    const at = new Set<number>();
    const top = Math.log10(counts.length);
    for (let k = Math.log10(CHART_FROM) * CHART_PER_DECADE; k <= top * CHART_PER_DECADE; k++) {
      at.add(Math.round(10 ** (k / CHART_PER_DECADE)));
    }
    at.add(counts.length);
    return [...at]
      .sort((a, b) => a - b)
      .map((n) => {
        const crossed = sums[n - 1];
        const band = spread(ratio, n);
        return {
          x: Math.log10(n),
          estimate: crossed > 0 ? estimate(ratio, n, crossed) : undefined,
          pi: Math.PI,
          upper: Math.PI + band,
          lower: Math.PI - band,
        };
      });
  }, [counts, ratio]);

  // `count` picks the singular or plural; `needles` is the count as the page writes numbers.
  const needlesText = formatNumber(count, 0, locale);
  const status =
    count === 0
      ? t("experiments.needle.play.waiting")
      : guess === null
        ? t("experiments.needle.play.none", { count, needles: needlesText })
        : t("experiments.needle.play.status", {
            count,
            needles: needlesText,
            estimate: formatNumber(guess, 4, locale),
          });
  return (
    <WidgetCard
      title={t("experiments.needle.play.title")}
      hint={t("experiments.needle.play.hint")}
      actions={
        <>
          {BATCHES.map((batch) => (
            <Button
              key={batch}
              size="sm"
              variant={batch === 1 ? undefined : "secondary"}
              disabled={count >= MOST_NEEDLES}
              aria-label={t("experiments.needle.play.drop", {
                count: batch,
                batch: formatNumber(batch, 0, locale),
              })}
              onClick={() => onLay(Math.min(MOST_NEEDLES, count + batch))}
            >
              +{formatNumber(batch, 0, locale)}
            </Button>
          ))}
          <IconAction
            icon={RotateCcw}
            label={t("experiments.needle.play.pick_up")}
            variant="secondary"
            disabled={count === 0}
            onClick={onPickUp}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FloorView ratio={ratio} laid={laid} counts={counts} fresh={fresh} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.needle.play.caption", { run: (((seed - first) >>> 0) + 1).toLocaleString(locale) })}
              {count > DRAWN && ` ${t("experiments.needle.play.drawn", { drawn: formatNumber(DRAWN, 0, locale) })}`}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <Figures
            tiles={[
              { key: "needles", label: t("experiments.needle.figures.needles"), value: count, digits: 0 },
              { key: "crossings", label: t("experiments.needle.figures.crossings"), value: total, digits: 0 },
              {
                key: "share",
                label: t("experiments.needle.figures.share"),
                value: count > 0 ? (100 * hits) / count : null,
                digits: 1,
              },
              { key: "estimate", label: t("experiments.needle.figures.estimate"), value: guess, digits: 4 },
              {
                key: "expected_share",
                label: t("experiments.needle.figures.expected_share"),
                value: 100 * expected.share,
                digits: 1,
                held: !held.shown,
              },
              {
                key: "expected_spread",
                label: t("experiments.needle.figures.expected_spread"),
                value: count > 0 ? spread(ratio, count) : null,
                digits: 4,
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>
            <p className="text-sm text-secondary">{t("experiments.needle.play.expected")}</p>
          </HeldAnswer>
        </div>
      </div>
      <p className="text-sm text-secondary">{t("experiments.needle.chart.hint")}</p>
      <SeriesChart
        rows={chartRows}
        series={[
          { key: "estimate", label: t("experiments.needle.chart.estimate"), color: hue(ESTIMATE_HUE), curve: "linear" },
          ...(held.shown
            ? [
                { key: "pi", label: t("experiments.needle.chart.pi"), color: hue(PI_HUE), dashed: true },
                {
                  key: "upper",
                  label: t("experiments.needle.chart.upper"),
                  color: hue(PI_HUE),
                  dash: 2,
                  strokeWidth: 1,
                },
                {
                  key: "lower",
                  label: t("experiments.needle.chart.lower"),
                  color: hue(PI_HUE),
                  dash: 2,
                  strokeWidth: 1,
                },
              ]
            : []),
        ]}
        axes={[{ id: "y", title: t("experiments.needle.chart.value"), format: (v) => formatNumber(v, 2, locale) }]}
        x={logX({ key: "x", title: t("experiments.needle.chart.needles"), locale: locale })}
      />
    </WidgetCard>
  );
}

function NeedleChange({ ratio, onChange }: { ratio: number; onChange: (next: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <WidgetCard title={t("experiments.needle.change.title")} hint={t("experiments.needle.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.needle.change.ratio")}
          unit=""
          value={ratio}
          min={SHORTEST}
          max={LONGEST}
          step={RATIO_STEP}
          digits={2}
          marks={[1]}
          hint={t("experiments.needle.change.ratio_hint")}
          onChange={onChange}
        />
      </div>
      <p className="text-sm text-secondary">
        {ratio <= 1
          ? t("experiments.needle.change.short", { ratio: formatNumber(ratio, 2, locale) })
          : t("experiments.needle.change.long", {
              ratio: formatNumber(ratio, 2, locale),
              most: Math.ceil(ratio),
            })}
      </p>
    </WidgetCard>
  );
}

function NeedleModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.needle.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.needle.model.intro")}</p>
      <Equation
        tex={String.raw`P = \frac{2\,l}{\pi\,d} \qquad (l \le d)`}
        reads={t("experiments.needle.model.buffon")}
        symbols={[
          { tex: "P", meaning: s("P"), unit: "1" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\pi \approx \frac{2\,l\,N}{d\,C}`}
        reads={t("experiments.needle.model.estimate")}
        symbols={[
          { tex: "N", meaning: s("N"), unit: "1" },
          { tex: "C", meaning: s("C"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`P = \frac{2}{\pi}\arccos\frac{d}{l} + \frac{2}{\pi}\,\frac{l}{d}\Bigl(1 - \sqrt{1 - (d/l)^2}\Bigr) \qquad (l > d)`}
        reads={t("experiments.needle.model.long")}
        symbols={[{ tex: String.raw`\arccos`, meaning: s("arccos"), unit: "rad" }]}
      />
      <Equation
        tex={String.raw`\bar k = \frac{2\,l}{\pi\,d}`}
        reads={t("experiments.needle.model.mean")}
        symbols={[{ tex: String.raw`\bar k`, meaning: s("k_mean"), unit: "1" }]}
      />
      <Equation
        tex={String.raw`\sigma_N = \pi\,\sqrt{\frac{\pi\,d - 2\,l}{2\,l\,N}} \qquad (l \le d)`}
        reads={t("experiments.needle.model.spread")}
        symbols={[{ tex: String.raw`\sigma_N`, meaning: s("sigma"), unit: "1" }]}
      />
    </>
  );
}

function NeedleComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.needle.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`a^2 + b^2 < 1, \qquad \sin\theta = \frac{b}{\sqrt{a^2 + b^2}}`}
        reads={c("direction")}
        symbols={[
          { tex: "a, b", meaning: c("ab"), unit: "1" },
          { tex: String.raw`\theta`, meaning: c("theta"), unit: "rad" },
        ]}
      />
      <Equation
        tex={String.raw`k = \lfloor y + h \rfloor - \lceil y - h \rceil + 1, \qquad h = \frac{l}{2\,d}\,\lvert\sin\theta\rvert`}
        reads={c("count")}
        symbols={[
          { tex: "k", meaning: c("k"), unit: "1" },
          { tex: "y", meaning: c("y"), unit: "1" },
          { tex: "h", meaning: c("h"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`\sigma_N = \frac{\pi\,s}{\bar k\,\sqrt{N}}`}
        reads={c("band")}
        symbols={[{ tex: "s", meaning: c("s"), unit: "1" }]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick's chart: points along the needle's length, from the shortest to the longest. */
const TRICK_STEPS = 140;

/** Lazzarini's 1901 report: needles 5/6 of the spacing, 3408 of them, and the
 *  1808 crossings his 355/113 needs (`checks/needle.py`, the case "lazzarini"). */
const LAZZARINI = { ratio: 5 / 6, needles: 3408, crossed: 1808 } as const;

function NeedleTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lazzariniGuess = estimate(LAZZARINI.ratio, LAZZARINI.needles, LAZZARINI.crossed);
  const rows = useMemo(
    () =>
      Array.from({ length: TRICK_STEPS + 1 }, (_, i) => {
        const ratio = SHORTEST + ((LONGEST - SHORTEST) * i) / TRICK_STEPS;
        return { x: ratio, share: 100 * share(ratio), mean: 100 * mean(ratio) };
      }),
    [],
  );
  return (
    <>
      <p>{t("experiments.needle.sweet.ring")}</p>
      <p>{t("experiments.needle.sweet.slow")}</p>
      <p>{t("experiments.needle.sweet.lazzarini")}</p>
      <Figures
        tiles={[
          {
            key: "guess",
            label: t("experiments.needle.sweet.guess"),
            value: lazzariniGuess,
            digits: 7,
          },
          {
            key: "spread",
            label: t("experiments.needle.sweet.spread"),
            value: spread(LAZZARINI.ratio, LAZZARINI.needles),
            digits: 3,
          },
          {
            key: "miss",
            label: t("experiments.needle.sweet.miss"),
            value: Math.abs(lazzariniGuess - Math.PI),
            digits: 8,
          },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.needle.chart.trick_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "share", label: t("experiments.needle.chart.share"), color: hue(CROSS_HUE) },
          { key: "mean", label: t("experiments.needle.chart.mean"), color: hue(PI_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.needle.chart.per_needle"),
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "x", title: t("experiments.needle.chart.ratio"), format: (v) => formatNumber(v, 1, locale) }}
      />
    </>
  );
}
