import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { KelvinDropperRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  REMAINDER_V,
  START_V,
  advance,
  betweenV,
  breakdownV,
  dropChargesC,
  figures,
  start,
  toSparkS,
  type Cans,
  type Dropper,
} from "./simulate/kelvin";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** Real time, and a quarter of it to follow the drops. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** How long a spark stays drawn, in the reader's seconds. */
const SPARK_GLOW_S = 0.25;
/** The trace under the drawing: the last this many seconds of the run. */
const TRACE_S = 20;
/** The preview starts this long before the exhibit's first spark, so the
 *  overview's card shows one within its first seconds, and the link preview,
 *  held after 3 s (`write-previews.mjs`), catches its flash. */
const PREVIEW_LEAD_S = 2.9;

const POSITIVE_HUE = 0;
const NEGATIVE_HUE = 1;
const VOLTAGE_HUE = 2;

const CHART_POINTS = 601;
/** The trick's chart: the first spark and this many after it, at most this long. */
const CHART_SPARKS = 3;
const CHART_MAX_S = 120;

/** The sliders' ranges: drops a second from each jet, and the gap in mm. */
const RATE = { min: 10, max: 100, step: 5 } as const;
const GAP_MM = { min: 1, max: 10, step: 0.5 } as const;

/** A drop tearing off inside its ring, on its way into the can. */
interface Drop {
  born: number;
  q: number;
}

interface Sim {
  cans: Cans;
  /** Since the water started, s. */
  clock: number;
  sparks: number;
  /** The reader's seconds the last spark is still drawn. */
  glow: number;
  /** When the next pair of drops tears off. */
  nextDrop: number;
  left: Drop[];
  right: Drop[];
  /** `[t, U]`: the voltage between the cans, a point a frame and two at each spark. */
  trace: [number, number][];
}

function freshSim(from: Cans = start(), clock = 0): Sim {
  return {
    cans: from,
    clock,
    sparks: 0,
    glow: 0,
    nextDrop: clock,
    left: [],
    right: [],
    trace: [[clock, betweenV(from)]],
  };
}

/** The build a check case's setting asks for, the rest as `dropper`. */
function dropperOf(dropper: Dropper, setting: CheckSetting): Dropper {
  return {
    ...dropper,
    drops_per_s: settingNumber(setting, "drops_per_s", dropper.drops_per_s),
    gap_m: settingNumber(setting, "gap_m", dropper.gap_m),
  };
}

/** How strongly something at `volts` is drawn, 0 to 1: by its logarithm from
 *  the start's stray volt to a can's voltage at the spark, so the steady
 *  growth by `e` a second shows as a steady brightening. */
function level(volts: number, dropper: Dropper): number {
  const top = Math.log(breakdownV(dropper) / 2 / START_V);
  return Math.max(0, Math.min(1, Math.log(Math.max(Math.abs(volts), START_V) / START_V) / top));
}

/**
 * Kelvin's thunderstorm (`experiments.kelvin`): two jets dripping through
 * rings into cross-connected cans, stepped exactly frame by frame by the
 * browser port (`simulate/kelvin.ts`, held to the engine by
 * `simulate.test.ts`), the drop rate and the gap changed while it runs. No route.
 */
export function KelvinPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<KelvinDropperRequest | null>(null);
  // A check case's "Set it up" starts the water anew: a new play.
  const [run, setRun] = useState(0);
  const held = useHeld();
  const dropper = build ?? defaults.data?.kelvin ?? null;
  useTakeCheckRequest("kelvin", dropper, (setting, current) => {
    const next = dropperOf(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
    setRun((n) => n + 1);
  });
  return (
    <ExhibitFrame
      exhibit="kelvin"
      atTheExhibit={
        <>
          <p>{t("experiments.kelvin.at.build")}</p>
          <p>{t("experiments.kelvin.at.sparks")}</p>
          <p>{t("experiments.kelvin.at.origin")}</p>
        </>
      }
      whatHappens={<KelvinModel />}
      computed={<KelvinComputed />}
      sweetSpot={
        dropper ? <KelvinTrick dropper={dropper} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !dropper ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* The sliders change the running twin; only a case's "Set it up" starts it anew. */}
          <KelvinPlay key={run} dropper={dropper} onChange={setBuild} onSpark={held.show} />
          <KelvinFigures dropper={dropper} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's water running, shortly before its first spark. */
export function KelvinPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const dropper = defaults.data?.kelvin;
  return dropper ? <KelvinPlay dropper={dropper} preview paused={paused} /> : <PreviewPending />;
}

/** The reservoir, the two jets, the rings, the cans wired crosswise and the
 *  spark gap between them; the drops coloured by the sign of their charge. */
function KelvinView({
  dropper,
  cans,
  clock,
  left,
  right,
  glow,
}: {
  dropper: Dropper;
  cans: Cans;
  clock: number;
  left: readonly Drop[];
  right: readonly Drop[];
  glow: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const fall = figures(dropper).fall_s;
  const signed = (volts: number) => hue(volts >= 0 ? POSITIVE_HUE : NEGATIVE_HUE);
  // The gap in the drawing: wider as it is set, not to scale.
  const gap = 1 + 1.8 * dropper.gap_m * 1000;
  const ballL = 150 - gap / 2 - 4;
  const ballR = 150 + gap / 2 + 4;
  const zigzag = Array.from({ length: 6 }, (_, k) => {
    const x = 150 - gap / 2 + (gap * k) / 5;
    return `${x},${k === 0 || k === 5 ? 178 : k % 2 ? 174 : 182}`;
  }).join(" ");
  const drops = (list: readonly Drop[], x: number) =>
    list.map((d) => {
      const share = Math.min(1, (clock - d.born) / fall);
      return (
        <circle
          key={`${x}-${d.born}`}
          cx={x}
          cy={72 + 78 * share * share}
          r={2.4}
          fill={signed(d.q)}
          fillOpacity={0.3 + 0.7 * level(d.q / dropper.coupling_f, dropper)}
        />
      );
    });
  const can = (x: number, volts: number) => (
    <g>
      <rect
        x={x}
        y={150}
        width={60}
        height={56}
        rx={3}
        fill={signed(volts)}
        fillOpacity={0.4 * level(volts, dropper)}
      />
      <text
        x={x + 30}
        y={186}
        textAnchor="middle"
        fontSize={8 + 14 * level(volts, dropper)}
        fill={signed(volts)}
        fillOpacity={0.3 + 0.7 * level(volts, dropper)}
      >
        {volts >= 0 ? "+" : "−"}
      </text>
    </g>
  );
  return (
    <svg viewBox="0 0 300 222" role="img" aria-label={t("experiments.kelvin.view")} className={VIEW_FRAME}>
      {/* The reservoir and its two pipes, the water at no voltage. */}
      <rect x={110} y={4} width={80} height={14} rx={2} className="fill-current" fillOpacity={0.15} />
      <g fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke">
        <rect x={110} y={4} width={80} height={14} rx={2} />
        <polyline points="130,18 130,26 100,26 100,44" />
        <polyline points="170,18 170,26 200,26 200,44" />
        {/* The jets, whole down into the rings. */}
        <line x1={100} y1={44} x2={100} y2={68} strokeOpacity={0.6} strokeWidth={2} />
        <line x1={200} y1={44} x2={200} y2={68} strokeOpacity={0.6} strokeWidth={2} />
        {/* The cans, open at the top, on their insulating feet; the floor. */}
        <path d="M 70 150 V 206 H 130 V 150" />
        <path d="M 170 150 V 206 H 230 V 150" />
        <line x1={20} y1={216} x2={280} y2={216} />
        {/* The balls of the spark gap on their arms. */}
        <line x1={130} y1={178} x2={ballL} y2={178} />
        <line x1={170} y1={178} x2={ballR} y2={178} />
      </g>
      <rect x={85} y={206} width={30} height={10} className="fill-current" fillOpacity={0.3} />
      <rect x={185} y={206} width={30} height={10} className="fill-current" fillOpacity={0.3} />
      {can(70, cans.left_v)}
      {can(170, cans.right_v)}
      {/* The wires crosswise: the left ring to the right can, the right ring to the left can. */}
      <g stroke="currentColor" strokeWidth={1} vectorEffect="non-scaling-stroke">
        <line x1={116} y1={68} x2={170} y2={150} />
        <line x1={184} y1={68} x2={130} y2={150} />
      </g>
      {/* The rings, each at the voltage of the can it is wired to. */}
      <ellipse
        cx={100}
        cy={68}
        rx={16}
        ry={5}
        fill="none"
        stroke={signed(cans.right_v)}
        strokeWidth={3}
        strokeOpacity={0.3 + 0.7 * level(cans.right_v, dropper)}
        vectorEffect="non-scaling-stroke"
      />
      <ellipse
        cx={200}
        cy={68}
        rx={16}
        ry={5}
        fill="none"
        stroke={signed(cans.left_v)}
        strokeWidth={3}
        strokeOpacity={0.3 + 0.7 * level(cans.left_v, dropper)}
        vectorEffect="non-scaling-stroke"
      />
      {drops(left, 100)}
      {drops(right, 200)}
      <circle cx={ballL} cy={178} r={4} className="fill-current" />
      <circle cx={ballR} cy={178} r={4} className="fill-current" />
      {glow && (
        <g className="text-warning" fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke">
          <polyline points={zigzag} strokeWidth={6} strokeOpacity={0.35} />
          <polyline points={zigzag} strokeWidth={2} />
        </g>
      )}
      {/* The cans' voltages named beside them, clear of the falling drops. */}
      <g fontSize={9} fill="currentColor" fontStyle="italic" textAnchor="middle">
        <text x={56} y={182}>
          V
          <tspan fontSize={6} dy={2}>
            L
          </tspan>
        </text>
        <text x={244} y={182}>
          V
          <tspan fontSize={6} dy={2}>
            R
          </tspan>
        </text>
      </g>
    </svg>
  );
}

/** The voltage between the cans over the last seconds: slow rises that shoot
 *  up, each cut off by a spark at the breakdown voltage. */
function TraceView({ trace, clock, top }: { trace: readonly [number, number][]; clock: number; top: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = clock - TRACE_S;
  const y = (volts: number) => 58 - (50 * Math.min(Math.abs(volts), top * 1.05)) / top;
  const points = trace
    .filter(([s]) => s >= from)
    .map(([s, u]) => `${((s - from) / TRACE_S) * 300},${y(u)}`)
    .join(" ");
  const kv = formatNumber(top / 1000, 1, locale);
  return (
    <svg
      viewBox="0 0 300 64"
      role="img"
      aria-label={t("experiments.kelvin.play.trace", { seconds: TRACE_S, kv })}
      className={VIEW_FRAME}
    >
      <line x1={0} y1={58} x2={300} y2={58} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      <line
        x1={0}
        y1={8}
        x2={300}
        y2={8}
        stroke="currentColor"
        strokeDasharray="4 3"
        vectorEffect="non-scaling-stroke"
      />
      <text x={4} y={18} fontSize={8} fill="currentColor">
        {kv} kV
      </text>
      <polyline
        points={points}
        fill="none"
        stroke={hue(VOLTAGE_HUE)}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function KelvinPlay({
  dropper,
  onChange,
  onSpark,
  preview = false,
  paused = false,
}: {
  dropper: Dropper;
  onChange?: (next: Dropper) => void;
  onSpark?: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const first = () => {
    if (!preview) return freshSim();
    const lead = Math.max(0, figures(dropper).first_spark_s - PREVIEW_LEAD_S);
    return freshSim(advance(dropper, start(), lead).cans, lead);
  };
  const sim = useRef<Sim | null>(null);
  const [view, setView] = useState<Sim>(() => {
    const begin = first();
    return { ...begin, left: [], right: [], trace: [...begin.trace] };
  });
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const fall = figures(dropper).fall_s;

  const show = (s: Sim) => setView({ ...s, left: [...s.left], right: [...s.right], trace: [...s.trace] });
  const restart = () => {
    sim.current = freshSim();
    show(sim.current);
  };

  useFrameLoop(running, (dt) => {
    sim.current ??= first();
    const s = sim.current;
    const h = dt * speed;
    const begin = s.clock;
    // The drops tearing off in this frame take the charge the cans give them now.
    while (s.nextDrop <= begin + h) {
      const [qLeft, qRight] = dropChargesC(dropper, s.cans);
      s.left.push({ born: s.nextDrop, q: qLeft });
      s.right.push({ born: s.nextDrop, q: qRight });
      s.nextDrop += 1 / dropper.drops_per_s;
    }
    const step = advance(dropper, s.cans, h);
    for (const spark of step.sparks)
      s.trace.push([begin + spark.at_s, spark.peak_v], [begin + spark.at_s, Math.sign(spark.peak_v) * REMAINDER_V]);
    s.cans = step.cans;
    s.clock = begin + h;
    s.trace.push([s.clock, betweenV(s.cans)]);
    if (step.sparks.length > 0) {
      s.sparks += step.sparks.length;
      s.glow = SPARK_GLOW_S;
      onSpark?.();
    } else {
      s.glow = Math.max(0, s.glow - dt);
    }
    s.left = s.left.filter((d) => d.born > s.clock - fall);
    s.right = s.right.filter((d) => d.born > s.clock - fall);
    const keep = s.trace.findIndex(([at]) => at >= s.clock - TRACE_S);
    if (keep > 1) s.trace = s.trace.slice(keep - 1);
    show(s);
  });

  // The case's run: the water started anew on the case's build.
  useCheckSetting("kelvin", (setting) => {
    if (preview || !sameBuild(dropperOf(dropper, setting), dropper)) return false;
    restart();
    setRunning(true);
    return true;
  });

  const drawing = (
    <KelvinView
      dropper={dropper}
      cans={view.cans}
      clock={view.clock}
      left={view.left}
      right={view.right}
      glow={view.glow > 0}
    />
  );
  if (preview) return drawing;

  const between = betweenV(view.cans);
  const wait = toSparkS(dropper, view.cans);
  const swatch = (index: number) => (
    <span aria-hidden className="inline-block size-2 rounded-full" style={{ backgroundColor: hue(index) }} />
  );
  return (
    <WidgetCard
      title={t("experiments.kelvin.play.title")}
      hint={t("experiments.kelvin.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={restart} labels={{ restart: t("experiments.kelvin.play.restart") }} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {drawing}
            <TraceView trace={view.trace} clock={view.clock} top={breakdownV(dropper)} />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <span className="flex flex-wrap justify-center gap-x-4 gap-y-1">
                <span className="flex items-center gap-1">
                  {swatch(POSITIVE_HUE)}
                  {t("experiments.kelvin.play.positive")}
                </span>
                <span className="flex items-center gap-1">
                  {swatch(NEGATIVE_HUE)}
                  {t("experiments.kelvin.play.negative")}
                </span>
              </span>
              <span className="block">{t("experiments.kelvin.play.caption", { seconds: TRACE_S })}</span>
            </figcaption>
          </figure>
          {view.sparks === 0 && (
            <p className="text-sm text-secondary" role="status">
              {t("experiments.kelvin.play.waiting", { start: formatNumber(START_V, 0, locale) })}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.kelvin.play.rate")}
            unit="1/s"
            value={dropper.drops_per_s}
            min={RATE.min}
            max={RATE.max}
            step={RATE.step}
            digits={0}
            hint={t("experiments.kelvin.play.rate_hint")}
            onChange={(v) => onChange?.({ ...dropper, drops_per_s: v })}
          />
          <SliderField
            label={t("experiments.kelvin.play.gap")}
            unit="mm"
            value={dropper.gap_m * 1000}
            min={GAP_MM.min}
            max={GAP_MM.max}
            step={GAP_MM.step}
            digits={1}
            hint={t("experiments.kelvin.play.gap_hint")}
            onChange={(v) => onChange?.({ ...dropper, gap_m: v / 1000 })}
          />
          <Figures
            tiles={[
              { key: "time", label: t("experiments.kelvin.play.time"), value: view.clock, digits: 1, unit: "s" },
              {
                key: "between",
                label: t("experiments.kelvin.play.between"),
                value: Math.abs(between) / 1000,
                digits: 2,
                unit: "kV",
              },
              { key: "sparks", label: t("experiments.kelvin.play.sparks"), value: view.sparks, digits: 0 },
              { key: "next", label: t("experiments.kelvin.play.next"), value: wait, digits: 1, unit: "s" },
              {
                key: "charge",
                label: t("experiments.kelvin.play.charge"),
                value: Math.abs(dropChargesC(dropper, view.cans)[0]) * 1e12,
                digits: 1,
                unit: "pC",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the build gives: the growth, the breakdown, the waits, the spark. */
function KelvinFigures({ dropper, held }: { dropper: Dropper; held: Held }) {
  const { t } = useTranslation();
  const shown = figures(dropper);
  return (
    <WidgetCard title={t("experiments.kelvin.figures.title")} hint={t("experiments.kelvin.figures.hint")}>
      <Figures
        tiles={[
          {
            key: "growth",
            label: t("experiments.kelvin.figures.growth"),
            value: shown.growth_per_s,
            digits: 2,
            unit: "1/s",
          },
          {
            key: "breakdown",
            label: t("experiments.kelvin.figures.breakdown"),
            value: shown.breakdown_v / 1000,
            digits: 1,
            unit: "kV",
          },
          {
            key: "first",
            label: t("experiments.kelvin.figures.first"),
            value: shown.first_spark_s,
            digits: 1,
            unit: "s",
          },
          {
            key: "interval",
            label: t("experiments.kelvin.figures.interval"),
            value: shown.interval_s,
            digits: 1,
            unit: "s",
            held: !held.shown,
          },
          {
            key: "spark",
            label: t("experiments.kelvin.figures.spark"),
            value: shown.spark_j * 1000,
            digits: 2,
            unit: "mJ",
          },
          {
            key: "drop",
            label: t("experiments.kelvin.figures.drop"),
            value: shown.drop_charge_c * 1e9,
            digits: 2,
            unit: "nC",
          },
          {
            key: "share",
            label: t("experiments.kelvin.figures.share"),
            value: shown.field_share * 100,
            digits: 1,
            unit: "%",
          },
        ]}
      />
      <HeldAnswer held={held}>{null}</HeldAnswer>
    </WidgetCard>
  );
}

function KelvinModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.kelvin.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.kelvin.model.intro")}</p>
      <Equation
        tex={String.raw`q = -c\,V_\mathrm{Ring}`}
        reads={t("experiments.kelvin.model.drop")}
        symbols={[
          { tex: "q", meaning: s("q"), unit: "C" },
          { tex: "c", meaning: s("c"), unit: "F" },
          { tex: String.raw`V_\mathrm{Ring}`, meaning: s("ring"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`C\,\frac{dV_L}{dt} = -n\,c\,V_R, \qquad C\,\frac{dV_R}{dt} = -n\,c\,V_L`}
        reads={t("experiments.kelvin.model.cans")}
        symbols={[
          { tex: "C", meaning: s("C"), unit: "F" },
          { tex: "V_L, V_R", meaning: s("v"), unit: "V" },
          { tex: "n", meaning: s("n"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`U = V_L - V_R:\ \ \frac{dU}{dt} = \alpha\,U, \qquad S = V_L + V_R:\ \ \frac{dS}{dt} = -\alpha\,S, \qquad \alpha = \frac{n\,c}{C}`}
        reads={t("experiments.kelvin.model.grows")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "V" },
          { tex: "S", meaning: s("S"), unit: "V" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`U(t) = U_0\,e^{\alpha t}`}
        reads={t("experiments.kelvin.model.exponential")}
        symbols={[{ tex: "U_0", meaning: s("U0"), unit: "V" }]}
      />
      <Equation
        tex={String.raw`V_b = E_b\,d`}
        reads={t("experiments.kelvin.model.breakdown")}
        symbols={[
          { tex: "V_b", meaning: s("Vb"), unit: "V" },
          { tex: "E_b", meaning: s("Eb"), unit: "V/m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T = \frac{1}{\alpha}\,\ln\frac{V_b}{V_r}`}
        reads={t("experiments.kelvin.model.interval")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "s" },
          { tex: "V_r", meaning: s("Vr"), unit: "V" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{dE}{dt} = n\,(q_L V_L + q_R V_R), \qquad E = \frac{C}{2}\,\left(V_L^2 + V_R^2\right)`}
        reads={t("experiments.kelvin.model.energy")}
        symbols={[
          { tex: "E", meaning: s("E"), unit: "J" },
          { tex: "q_L, q_R", meaning: s("qLR"), unit: "C" },
        ]}
      />
    </>
  );
}

function KelvinComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.kelvin.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`U(t + \Delta t) = U(t)\,e^{\alpha \Delta t}, \qquad S(t + \Delta t) = S(t)\,e^{-\alpha \Delta t}, \qquad \tau = \frac{1}{\alpha}\,\ln\frac{V_b}{|U(t)|}`}
        reads={c("exact")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: c("dt"), unit: "s" },
          { tex: String.raw`\tau`, meaning: c("tau"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("drops")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The voltage between the cans from the start, on a logarithmic scale: every
 *  rise a straight line of the same slope. */
function KelvinTrick({ dropper }: { dropper: Dropper }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(dropper);
  const span = Math.min(CHART_MAX_S, shown.first_spark_s + CHART_SPARKS * shown.interval_s + shown.interval_s / 2);
  const rows = useMemo(() => {
    const out: { s: number; lg: number }[] = [];
    let cans = start();
    const h = span / (CHART_POINTS - 1);
    out.push({ s: 0, lg: Math.log10(Math.abs(betweenV(cans))) });
    for (let k = 0; k < CHART_POINTS - 1; k++) {
      const step = advance(dropper, cans, h);
      for (const spark of step.sparks) {
        out.push({ s: k * h + spark.at_s, lg: Math.log10(Math.abs(spark.peak_v)) });
        out.push({ s: k * h + spark.at_s, lg: Math.log10(REMAINDER_V) });
      }
      cans = step.cans;
      out.push({ s: (k + 1) * h, lg: Math.log10(Math.abs(betweenV(cans))) });
    }
    return out;
  }, [dropper, span]);
  const top = Math.log10(shown.breakdown_v);
  return (
    <>
      <p>{t("experiments.kelvin.sweet.cross")}</p>
      <p>{t("experiments.kelvin.sweet.numbers")}</p>
      <p>{t("experiments.kelvin.sweet.gap")}</p>
      <p>{t("experiments.kelvin.sweet.energy")}</p>
      <Equation
        tex={String.raw`\frac{q\,V}{m\,g\,h} = \frac{c\,(V_b/2)^2}{m\,g\,h}`}
        reads={t("experiments.kelvin.sweet.share")}
        symbols={[
          { tex: "m", meaning: t("experiments.kelvin.symbols.m"), unit: "kg" },
          { tex: "g", meaning: t("experiments.kelvin.symbols.g"), unit: "m/s²" },
          { tex: "h", meaning: t("experiments.kelvin.symbols.h"), unit: "m" },
        ]}
      />
      <p className="text-sm text-secondary">{t("experiments.kelvin.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "lg", label: t("experiments.kelvin.chart.between"), color: hue(VOLTAGE_HUE) }]}
        axes={[
          {
            id: "y",
            title: t("experiments.kelvin.chart.axis"),
            unit: "V",
            domain: [0, Math.ceil(top + 0.2)],
            tickValues: ([lo, hi]) =>
              Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, k) => Math.ceil(lo) + k),
            format: (v) => formatNumber(10 ** v, 0, locale),
          },
        ]}
        references={[
          { key: "breakdown", value: top, label: t("experiments.kelvin.chart.breakdown") },
          { key: "remainder", value: Math.log10(REMAINDER_V), label: t("experiments.kelvin.chart.remainder") },
        ]}
        x={{
          key: "s",
          title: `${t("experiments.kelvin.chart.time")} (s)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}
