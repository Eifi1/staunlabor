import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { KelvinDropperRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { KelvinComputed, KelvinModel, KelvinTrick } from "./kelvin-sections";
import { type Drop, KelvinView, NEGATIVE_HUE, POSITIVE_HUE, TRACE_S, TraceView } from "./kelvin-views";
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
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and a quarter of it to follow the drops. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** How long a spark stays drawn, in the reader's seconds. */
const SPARK_GLOW_S = 0.25;
/** The preview starts this long before the exhibit's first spark, so the
 *  overview's card shows one within its first seconds, and the link preview,
 *  held after 3 s (`write-previews.mjs`), catches its flash. */
const PREVIEW_LEAD_S = 2.9;

/** The sliders' ranges: drops a second from each jet, and the gap in mm. */
const RATE = { min: 10, max: 100, step: 5 } as const;
const GAP_MM = { min: 1, max: 10, step: 0.5 } as const;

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
