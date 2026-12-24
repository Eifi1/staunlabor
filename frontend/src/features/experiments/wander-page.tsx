import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Footprints, Shuffle, SkipForward, Users } from "lucide-react";
import { Button, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wander";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  type Crowd,
  DIMENSIONS,
  MOST_STEPS,
  type Walk,
  crowd,
  homeBy,
  homeChances,
  returnLimit,
  returnedBy,
  walk,
} from "./simulate/wander";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WanderComputed, WanderModel, WanderTrick } from "./wander-sections";
import { CubeView, DIMENSION_HUES, GridView, LineView } from "./wander-views";
import { IconAction, RunPauseButton } from "./play-controls";

/** The walk the page shows: its steps and its seed. */
type Setting = { steps: number; seed: number };
/** A crowd sent out, for the walk it was sent out for. */
type Sent = { key: string; walkers: number; runs: Crowd[] };

/** The shortest walk the slider sets. */
const FEWEST = 10;
/** The walk's pace: the whole walk in about eight seconds, never slower than
 *  twenty steps a second. */
const stepsPerS = (steps: number) => Math.max(20, steps / 8);
/** The words of each walker, by dimension. */
const WHERE = ["line", "grid", "space"] as const;
/** The views, by dimension. */
const VIEWS = [LineView, GridView, CubeView] as const;
/** The preview: a walker in the town, 300 steps at 60 a second, held a second,
 *  then the next seed's. */
const PREVIEW_STEPS = 300;
const PREVIEW_PER_S = 60;
const PREVIEW_HOLD_S = 1;
const ROUND_S = PREVIEW_STEPS / PREVIEW_PER_S + PREVIEW_HOLD_S;
/** The chart's samples: 40 a decade on its logarithmic axis of the steps. */
const CHART_PER_DECADE = 40;

const keyOf = (s: Setting) => `${s.steps} ${s.seed}`;
/** The decimals that show a chance to three figures: in space after a
 *  thousand steps it is some 0.002 %, which two decimals printed as naught. */
const threeFigures = (percent: number) =>
  percent > 0 ? Math.min(7, Math.max(1, 2 - Math.floor(Math.log10(percent)))) : 1;
const clampSteps = (v: number) => Math.min(MOST_STEPS, Math.max(FEWEST, Math.round(v)));

/**
 * The random walk (`experiments.wander`): three walkers from the seeded
 * generator of the browser port (`simulate/wander.ts`, held to the engine by
 * `simulate.test.ts`), on a line, in a town and in space, walking step by step;
 * a thousand of each sent out at a press; and the exact chance to have come home
 * by each step, held back until the thousand have walked. No route.
 */
export function WanderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.wander;
  const [here, setHere] = useState<Setting | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const held = useHeld();
  const setting: Setting | null = here ?? (data ? { steps: data.steps, seed: data.seed } : null);
  const send = (s: Setting, walkers: number) => {
    setSent({ key: keyOf(s), walkers, runs: DIMENSIONS.map((d) => crowd(d, s.steps, walkers, s.seed)) });
    held.show();
  };
  // A check case's "Set it up": the steps and the seed, the crowd if it names
  // one; the chance ever to return, which no walk sets, lets the chart out.
  useCheckSetting("wander", (c: CheckSetting) => {
    if (!setting) return false;
    const next = {
      steps: clampSteps(settingNumber(c, "steps", setting.steps)),
      seed: Math.round(settingNumber(c, "seed", setting.seed)) >>> 0,
    };
    setHere(next);
    if (typeof c.walkers === "number") send(next, Math.round(c.walkers));
    if (typeof c.steps !== "number") held.show();
    return true;
  });
  const crowds = sent && setting && sent.key === keyOf(setting) ? sent : null;
  return (
    <ExhibitFrame
      exhibit="wander"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wander.at.walker")}</p>
          <p>{t("experiments.wander.at.three")}</p>
          <p>{t("experiments.wander.at.home")}</p>
        </>
      }
      whatHappens={<WanderModel />}
      computed={<WanderComputed />}
      sweetSpot={<WanderTrick />}
    >
      {defaults.isPending || !data || !setting ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WalkersPlay
            setting={setting}
            onChange={setHere}
            crowds={crowds}
            onSend={() => send(setting, data.walkers)}
            walkers={data.walkers}
          />
          <ReturnCard steps={setting.steps} crowds={crowds} walkers={data.walkers} held={held} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** A walker in the town, walk after walk, each from the next seed. */
export function WanderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.wander;
  return data ? <WanderPreviewPlay seed={data.seed} paused={paused} /> : <PreviewPending />;
}

function WanderPreviewPlay({ seed, paused }: { seed: number; paused: boolean }) {
  // A third of the way into the first walk, so the still has a way to show.
  const clock = useRef(PREVIEW_STEPS / 3 / PREVIEW_PER_S);
  const [at, setAt] = useState(PREVIEW_STEPS / 3 / PREVIEW_PER_S);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setAt(clock.current);
  });
  const round = Math.floor(at / ROUND_S);
  const path = useMemo(() => walk(2, PREVIEW_STEPS, (seed + round) >>> 0).path, [seed, round]);
  const step = Math.min(PREVIEW_STEPS, Math.floor((at - round * ROUND_S) * PREVIEW_PER_S));
  return <GridView path={path} step={step} />;
}

/** The three walkers, walking together, and their controls beside them. */
function WalkersPlay({
  setting,
  onChange,
  crowds,
  onSend,
  walkers,
}: {
  setting: Setting;
  onChange: (next: Setting) => void;
  crowds: Sent | null;
  onSend: () => void;
  walkers: number;
}) {
  const { t } = useTranslation();
  const { steps, seed } = setting;
  const walks = useMemo(() => DIMENSIONS.map((d) => walk(d, steps, seed)), [steps, seed]);
  // The walk on show belongs to the setting it was started in; any change
  // shows the new walk whole.
  const key = keyOf(setting);
  const [run, setRun] = useState<{ key: string; step: number } | null>(null);
  const clock = useRef(0);
  const { running, setRunning } = useRunning({ initially: false });
  const step = run && run.key === key ? run.step : steps;
  const walking = step < steps;
  useFrameLoop(running && walking, (dt) => {
    clock.current += dt * stepsPerS(steps);
    const next = Math.min(steps, Math.floor(clock.current));
    if (next !== step) setRun({ key, step: next });
  });
  // Under reduced motion the walk is shown whole at once.
  const start = () => {
    clock.current = 0;
    setRun({ key, step: startsRunning() ? 0 : steps });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.wander.play.title")}
      hint={t("experiments.wander.play.hint", { walkers })}
      actions={
        <>
          <Button size="sm" onClick={start}>
            <Footprints className="size-4" aria-hidden />
            {t("experiments.wander.play.walk")}
          </Button>
          {walking && <RunPauseButton running={running} onRunningChange={setRunning} />}
          {walking && (
            <Button variant="secondary" size="sm" onClick={() => setRun(null)}>
              <SkipForward className="size-4" aria-hidden />
              {t("experiments.wander.play.end")}
            </Button>
          )}
          <IconAction
            icon={Shuffle}
            label={t("experiments.wander.play.new")}
            variant="secondary"
            onClick={() => onChange({ steps, seed: (seed + 1) >>> 0 })}
          />
          <IconAction
            icon={Users}
            label={t("experiments.wander.play.crowd", { walkers })}
            variant="secondary"
            onClick={onSend}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-start">
            {walks.map((w, i) => (
              <WalkerFigure key={w.dimension} walk={w} step={step} where={WHERE[i]} />
            ))}
          </div>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.wander.play.steps")}
            unit=""
            value={steps}
            min={FEWEST}
            max={MOST_STEPS}
            step={1}
            digits={0}
            log
            onChange={(v) => onChange({ steps: clampSteps(v), seed })}
          />
          <WalkFigures steps={steps} step={step} />
          {crowds && <CrowdFigures crowds={crowds} />}
        </div>
      </div>
    </WidgetCard>
  );
}

/** One walker's view, its name and where it stands at the step on show. */
function WalkerFigure({ walk: w, step, where }: { walk: Walk; step: number; where: (typeof WHERE)[number] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const View = VIEWS[w.dimension - 1];
  const point = w.path[step];
  const distance = formatNumber(Math.sqrt(point.reduce((s, x) => s + x * x, 0)), 1, locale);
  const home = w.first_return > 0 && w.first_return <= step;
  return (
    <figure className="space-y-1">
      <View path={w.path} step={step} />
      <figcaption className="text-center text-caption text-muted">
        <span className="font-medium text-secondary">{t(`experiments.wander.play.${where}`)}</span>{" "}
        {home
          ? t("experiments.wander.play.home", { distance, first: w.first_return })
          : t("experiments.wander.play.out", { distance })}
      </figcaption>
    </figure>
  );
}

/** The step on show, the chance to stand at home after the steps as set, and
 *  the typical distance √N: nothing of these gives the answer away. */
function WalkFigures({ steps, step }: { steps: number; step: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.wander.figures.${key}`);
  return (
    <Figures
      title={t("experiments.wander.figures.title", { steps })}
      tiles={[
        { key: "step", label: f("step"), value: step, digits: 0 },
        ...DIMENSIONS.map((d, i) => {
          const percent = 100 * homeChances(d, steps)[steps];
          return { key: `now${d}`, label: f(`now_${WHERE[i]}`), value: percent, digits: threeFigures(percent) };
        }),
        { key: "typical", label: f("typical"), value: Math.sqrt(steps), digits: 1 },
      ]}
    />
  );
}

/** What the crowd found: the share home at least once, and the root of the
 *  mean squared distance, for each walker. */
function CrowdFigures({ crowds }: { crowds: Sent }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.wander.crowd.${key}`);
  return (
    <Figures
      title={t("experiments.wander.crowd.title", { walkers: crowds.walkers })}
      tiles={crowds.runs.flatMap((c, i) => [
        { key: `home${c.dimension}`, label: f(`home_${WHERE[i]}`), value: 100 * c.home, digits: 1 },
        { key: `rms${c.dimension}`, label: f(`rms_${WHERE[i]}`), value: c.rms, digits: 1 },
      ])}
    />
  );
}

/** The share that has come home by each step, exact for the three walkers and
 *  measured for the crowd once it has walked, with the limits: held with the
 *  answer, which it is, until the crowd has walked or the reader asks. */
function ReturnCard({
  steps,
  crowds,
  walkers,
  held,
}: {
  steps: number;
  crowds: Sent | null;
  walkers: number;
  held: Held;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const by = DIMENSIONS.map((d) => formatNumber(100 * returnedBy(d, steps)[steps], 1, locale));
  return (
    <WidgetCard title={t("experiments.wander.chance.title")} hint={t("experiments.wander.chance.hint", { walkers })}>
      <HeldAnswer held={held}>
        <ReturnChart steps={steps} crowds={crowds} />
        <p className="text-sm text-secondary">
          {t("experiments.wander.chance.sum", {
            steps,
            line: by[0],
            grid: by[1],
            space: by[2],
            limit: formatNumber(100 * returnLimit(3), 2, locale),
          })}
        </p>
      </HeldAnswer>
    </WidgetCard>
  );
}

/** The chart's steps: `CHART_PER_DECADE` a decade from 2 to the most, each once. */
function chartSteps(): number[] {
  const at = new Set<number>([MOST_STEPS]);
  const top = Math.log10(MOST_STEPS) * CHART_PER_DECADE;
  for (let k = Math.ceil(Math.log10(2) * CHART_PER_DECADE); k <= top; k++) {
    at.add(Math.round(10 ** (k / CHART_PER_DECADE)));
  }
  return [...at].sort((a, b) => a - b);
}

function ReturnChart({ steps, crowds }: { steps: number; crowds: Sent | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.wander.chance.${key}`);
  const rows = useMemo(() => {
    const exact = DIMENSIONS.map((d) => returnedBy(d, MOST_STEPS));
    return chartSteps().map((n) => {
      const row: Record<string, number> = { x: Math.log10(n) };
      DIMENSIONS.forEach((d, i) => (row[`d${d}`] = 100 * exact[i][n]));
      if (crowds && n <= crowds.runs[0].steps) {
        crowds.runs.forEach((r) => (row[`c${r.dimension}`] = 100 * homeBy(r.first_returns, n)));
      }
      return row;
    });
  }, [crowds]);
  const series = [
    ...DIMENSIONS.map((d, i) => ({
      key: `d${d}`,
      label: t(`experiments.wander.play.${WHERE[i]}`),
      color: hue(DIMENSION_HUES[i]),
    })),
    ...(crowds
      ? DIMENSIONS.map((d, i) => ({
          key: `c${d}`,
          label: c(`crowd_${WHERE[i]}`),
          color: hue(DIMENSION_HUES[i]),
          dashed: true,
        }))
      : []),
  ];
  const space = 100 * returnLimit(3);
  return (
    <>
      <SeriesChart
        rows={rows}
        series={series}
        references={[
          { value: 100, label: c("certain") },
          { value: space, label: `p₃ = ${formatNumber(space, 2, locale)} %`, color: hue(DIMENSION_HUES[2]) },
          { axis: "x", value: Math.log10(steps), label: "N", dash: 2 },
        ]}
        axes={[{ id: "y", title: c("value"), domain: [0, 100], format: (v) => formatNumber(v, 0, locale) }]}
        x={logX({ key: "x", title: c("steps"), locale })}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}
