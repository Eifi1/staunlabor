import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MicrowaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/microwave";
import { ExhibitFrame } from "./exhibit-frame";
import { MicrowaveComputed, MicrowaveModel, MicrowaveTrick } from "./microwave-sections";
import { PlateView, RingsChart } from "./microwave-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  doseFigures,
  doses,
  heatMap,
  ovenFigures,
  type Gap,
  type MicrowaveFigures,
  type Oven,
  type Spot,
} from "./simulate/microwave";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the oven, how long it has heated, whether the plate turns, the pair measured. */
interface Setup {
  oven: Oven;
  time: number;
  turning: boolean;
  pair: number;
}

/** The heating ends here, in even times; one of them takes so many seconds on the page. */
const MOST_TIME = 2;
const EVEN_S = 12;
/** The preview begins with half the heating done and goes round again after a rest at the end. */
const PREVIEW = { from: 0.5, rate: 0.15, rest: 0.4 } as const;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
/** The light's speed as the page gives it: in whole thousands of kilometres a second. */
const thousandsKmS = (light: number) => Math.round(light / 1e6) * 1000;

const startOf = (oven: Oven): Setup => ({ oven, time: 0, turning: false, pair: 0 });

/** The setup a check case asks for, over the reader's. */
function setupFrom({ oven, time, turning }: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Oven) => settingNumber(setting, key, oven[key]);
  return {
    oven: {
      width_cm: n("width_cm"),
      depth_cm: n("depth_cm"),
      height_cm: n("height_cm"),
      food_cm: n("food_cm"),
      ghz: n("ghz"),
      quality: n("quality"),
    },
    time: settingNumber(setting, "time", time),
    turning: "turning" in setting ? setting.turning === "yes" : turning,
    pair: 0,
  };
}

/** Two spots that have both melted, the nearest pair first: those a visitor could lay a ruler between. */
function measurable(gaps: readonly Gap[], spots: readonly Spot[], time: number): Gap[] {
  return gaps.filter((g) => Math.min(spots[g.first].heat, spots[g.second].heat) * time >= 1);
}

/**
 * Hot and cold on one plate (`experiments.microwave`): a flat layer of cheese in a microwave oven, its
 * plate at rest or turning, from the browser port (`simulate/microwave.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MicrowavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.microwave as MicrowaveRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="microwave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.microwave.at.plate")}</p>
          <p>{t("experiments.microwave.at.play")}</p>
          <p>{t("experiments.microwave.at.stir")}</p>
        </>
      }
      whatHappens={<MicrowaveModel />}
      computed={<MicrowaveComputed />}
      sweetSpot={<MicrowaveTrick oven={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MicrowavePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The plate at rest melting in spots, again and again, for the overview. */
export function MicrowavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.microwave as MicrowaveRequest | undefined;
  return start ? <MicrowavePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

type Words = (key: string, o?: Record<string, string>) => string;

/** What the spots say: the pair's distance and the speed of light it gives, or why there is none to measure. */
function measureStatus(p: Words, figures: MicrowaveFigures, gap: Gap | undefined, locale: string): string {
  if (!gap) return figures.gaps.length === 0 ? p("status.no_pair") : p("status.pair_later");
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const off = Math.round(100 * gap.off);
  const verdict = off === 0 ? "right" : off > 0 ? "more" : "less";
  return `${p("status.pair", { cm: n(gap.cm, 1), c: n(thousandsKmS(gap.light), 0) })} ${p(`status.${verdict}`, { off: n(Math.abs(off), 0) })}`;
}

/** What the reader is told: how much has melted, then what the spots or the turning make of it. */
function statusOf(p: Words, setup: Setup, figures: MicrowaveFigures, gap: Gap | undefined, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (setup.time === 0) return p("status.cold");
  const melted = p("status.melted", { melted: n(100 * figures.melted, 0) });
  if (setup.turning) {
    return `${melted} ${p("status.turning", { least: n(figures.turned_least, 2), most: n(figures.turned_most, 2) })}`;
  }
  const cold = p("status.still", { cold: n(100 * figures.cold, 0) });
  return `${melted} ${cold} ${measureStatus(p, figures, gap, locale)}`;
}

/** One slider on the oven, by its key in {@link Oven}. */
const SLIDERS = [
  { key: "width_cm", word: "width", low: 20, high: 45, step: 0.1, digits: 1, marks: [26.7] },
  { key: "depth_cm", word: "depth", low: 20, high: 45, step: 0.1, digits: 1, marks: [27] },
  { key: "height_cm", word: "height", low: 12, high: 30, step: 0.1, digits: 1, marks: [18.8] },
  { key: "food_cm", word: "food", low: 0.5, high: 10, step: 0.1, digits: 1, marks: [5] },
  { key: "quality", word: "quality", low: 5, high: 200, step: 1, digits: 0, marks: [20] },
] as const;

/** The time, the oven's sliders, what is seen and the figures, in the column beside the views. */
function MicrowaveControls({
  setup,
  onSetup,
  figures,
  gap,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  figures: MicrowaveFigures;
  gap: Gap | undefined;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Words = (key, o) => t(`experiments.microwave.play.${key}`, o);
  const { oven, time, turning } = setup;
  const [least, most] = turning ? [figures.turned_least, figures.turned_most] : [figures.least, figures.most];
  return (
    <>
      <SliderField
        label={p("time")}
        unit=""
        value={time}
        min={0}
        max={MOST_TIME}
        step={0.01}
        digits={2}
        marks={[1]}
        hint={p("time_hint")}
        onChange={(v) => onSetup({ ...setup, time: clamp(v, 0, MOST_TIME) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(p, setup, figures, gap, locale)}
      </p>
      {SLIDERS.map(({ key, word, low, high, step, digits, marks }) => (
        <SliderField
          key={key}
          label={p(word)}
          unit={key === "quality" ? "" : "cm"}
          value={oven[key]}
          min={low}
          max={high}
          step={step}
          digits={digits}
          marks={[...marks]}
          log={key === "quality"}
          hint={p(`${word}_hint`)}
          onChange={(v) => onSetup({ ...setup, oven: { ...oven, [key]: clamp(v, low, high) }, pair: 0 })}
        />
      ))}
      <Figures
        tiles={[
          { key: "most", label: p("most_tile"), value: most, digits: 2, note: p("mean_note") },
          { key: "least", label: p("least_tile"), value: least, digits: 2, note: p("mean_note") },
          {
            key: "cold",
            label: p("cold_tile"),
            value: 100 * (turning ? figures.turned_cold : figures.cold),
            digits: 0,
            unit: "%",
          },
          { key: "half", label: p("half_tile"), value: figures.half_cm, digits: 1, unit: "cm" },
          {
            key: "patterns",
            label: p("patterns_tile"),
            value: figures.patterns,
            digits: 0,
            note: p("patterns_note", { ghz: formatNumber(figures.nearest[0], 3, locale) }),
          },
        ]}
      />
    </>
  );
}

/** The oven's heat, worked out once per oven, and what the plate has taken by now. */
function usePlate({ oven, turning }: Setup, time: number) {
  const heat = useMemo(() => heatMap(oven), [oven]);
  const fixed = useMemo(() => ovenFigures(oven, heat), [oven, heat]);
  const taken = useMemo(() => doses(heat, time, turning), [heat, time, turning]);
  const figures = useMemo(() => ({ ...fixed, ...doseFigures(taken) }), [fixed, taken]);
  return { heat, taken, figures };
}

function MicrowavePlay({ start, preview = false, paused = false }: { start: Oven } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(() => ({ ...startOf(start), time: preview ? PREVIEW.from : 0 }));
  const time = Math.min(MOST_TIME, setup.time);
  const { heat, taken, figures } = usePlate(setup, time);
  const done = !preview && time >= MOST_TIME;

  useFrameLoop(running && !done, (dt) => {
    setSetup((now) => {
      if (!preview) return { ...now, time: Math.min(MOST_TIME, now.time + dt / EVEN_S) };
      const next = now.time + dt * PREVIEW.rate;
      return { ...now, time: next > MOST_TIME + PREVIEW.rest ? PREVIEW.from : next };
    });
  });

  // A check case's "Set it up": its oven, heated for one even time with the plate at rest.
  useCheckSetting("microwave", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const pairs = setup.turning ? [] : measurable(figures.gaps, figures.spots, time);
  const gap = pairs.length > 0 ? pairs[setup.pair % pairs.length] : undefined;
  const measured = useMemo(
    () => (gap ? { gap, from: figures.spots[gap.first], to: figures.spots[gap.second] } : null),
    [gap, figures.spots],
  );
  const plate = (
    <PlateView
      oven={setup.oven}
      heat={heat}
      taken={taken}
      time={time}
      turning={setup.turning}
      melted={figures.melted}
      measured={measured}
    />
  );
  if (preview) return plate;

  const p = (key: string) => t(`experiments.microwave.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !done}
            onRunningChange={(next) => {
              if (next && done) setSetup({ ...setup, time: 0 });
              setRunning(next);
            }}
            started={time > 0 && !done}
          />
          <RestartButton onClick={() => setSetup({ ...setup, time: 0 })} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={pairs.length < 2}
            onClick={() => setSetup({ ...setup, pair: (setup.pair + 1) % pairs.length })}
          >
            {p("next_pair")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("plate")}
            labelPlacement="above"
            size="sm"
            value={setup.turning ? "turns" : "still"}
            onChange={(v: "still" | "turns") => setSetup({ ...setup, turning: v === "turns" })}
            options={[
              { value: "still", label: p("still") },
              { value: "turns", label: p("turns") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {plate}
            <figcaption className="text-center text-caption text-muted">
              {p(setup.turning ? "caption_turning" : "caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RingsChart heat={heat} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.microwave.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MicrowaveControls setup={setup} onSetup={setSetup} figures={figures} gap={gap} />
        </div>
      </div>
    </WidgetCard>
  );
}
