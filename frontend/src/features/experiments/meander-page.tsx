import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MeanderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/meander";
import { ExhibitFrame } from "./exhibit-frame";
import { MeanderComputed, MeanderModel, MeanderTrick } from "./meander-sections";
import { RiverView, SinuosityChart } from "./meander-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEEPEST_M,
  FEWEST_BENDS,
  LARGEST_M,
  MEANDERING,
  MOST_BENDS,
  MOST_YR,
  NARROWEST_M,
  SHALLOWEST_M,
  SMALLEST_M,
  STEP_YR,
  TIDY_STEPS,
  WIDEST_M,
  figures,
  run,
  start as firstRiver,
  type River,
  type RiverFigures,
  type Setup,
  type Start,
} from "./simulate/meander";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.meander.play.status",
  widest: {
    straight: { years: "00" },
    meandering: { years: "000" },
  },
};

/** The drawing's clock: years in a second; and how far the button leaps, years. */
const YEARS_A_SECOND = 10;
const LEAP_YR = 50;
/** Under this sinuosity the river still looks straight on the map. */
const STRAIGHT = 1.02;
/** The preview's river: a first bend twice as high as it is wide, so that the loops come soon. */
const PREVIEW_SIZE_M = 400;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The river now, its sinuosity through the years so far, and the time not yet computed, years. */
interface Journey {
  river: River;
  past: ReadonlyArray<readonly [number, number]>;
  rest: number;
}

function begin(setup: Setup): Journey {
  const river = firstRiver(setup);
  return { river, past: [[0, figures(setup, river).sinuosity]], rest: 0 };
}

/** The journey `years` on, in whole tidied stretches; what is left over waits for the next frame. */
function onward(setup: Setup, journey: Journey, years: number): Journey {
  const stretch = TIDY_STEPS * STEP_YR;
  let { river } = journey;
  const past = [...journey.past];
  // A hair more, or 50 years would stop a stretch short of themselves.
  let rest = journey.rest + years + 1e-9;
  while (rest >= stretch && river.steps * STEP_YR < MOST_YR - stretch / 2) {
    river = run(setup, river, TIDY_STEPS);
    const shown = figures(setup, river);
    past.push([shown.years, shown.sinuosity]);
    rest -= stretch;
  }
  return { river, past, rest: rest % stretch };
}

/**
 * Why a river winds (`experiments.meander`): a river seen from above whose bends grow, move and cut themselves off,
 * from the browser port (`simulate/meander.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function MeanderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.meander as MeanderRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="meander"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.meander.at.river")}</p>
          <p>{t("experiments.meander.at.page")}</p>
        </>
      }
      whatHappens={<MeanderModel />}
      computed={<MeanderComputed />}
      sweetSpot={<MeanderTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MeanderPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** A river winding itself up, again and again, for the overview. */
export function MeanderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.meander as MeanderRequest | undefined;
  if (!start) return <PreviewPending />;
  return <MeanderPlay setup={{ ...start, size_m: PREVIEW_SIZE_M }} preview paused={paused} />;
}

/** What the reader is told: how long the river has become, its loops, and what even bends of this length do. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: RiverFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.meander.play.status.${key}`, values);
  const shape = shown.sinuosity < STRAIGHT ? "straight" : shown.sinuosity < MEANDERING ? "curved" : "meandering";
  const parts = [s(shape, { years: n(shown.years, 0), times: n(shown.sinuosity, 2) })];
  if (shown.cut_offs === 1) parts.push(s("cut_one"));
  if (shown.cut_offs > 1) parts.push(s("cut_many", { count: n(shown.cut_offs, 0) }));
  if (shown.even_m !== null && shown.even_percent !== null)
    parts.push(
      s(shown.even_percent > 0 ? "even_grow" : "even_fade", {
        length: n(shown.even_m, 0),
        percent: n(Math.abs(shown.even_percent), 1),
      }),
    );
  return parts.join(" ");
}

/** The first bend, the river's width and depth, what is seen and the figures, in the column beside the views. */
function MeanderControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: RiverFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.meander.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("size")}
        unit="m"
        value={setup.size_m}
        min={SMALLEST_M}
        max={LARGEST_M}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("size_hint")}
        onChange={(v) => onSetup({ ...setup, size_m: clamp(v, SMALLEST_M, LARGEST_M) })}
      />
      {setup.start === "even" && (
        <SliderField
          label={p("bends")}
          unit=""
          value={setup.bends}
          min={FEWEST_BENDS}
          max={MOST_BENDS}
          step={1}
          digits={0}
          marks={[5, 10]}
          hint={p("bends_hint")}
          onChange={(v) => onSetup({ ...setup, bends: Math.round(clamp(v, FEWEST_BENDS, MOST_BENDS)) })}
        />
      )}
      <SliderField
        label={p("width")}
        unit="m"
        value={setup.width_m}
        min={NARROWEST_M}
        max={WIDEST_M}
        step={10}
        digits={0}
        marks={[200]}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ ...setup, width_m: clamp(v, NARROWEST_M, WIDEST_M) })}
      />
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={SHALLOWEST_M}
        max={DEEPEST_M}
        step={0.5}
        digits={1}
        marks={[6]}
        hint={p("depth_hint")}
        onChange={(v) => onSetup({ ...setup, depth_m: clamp(v, SHALLOWEST_M, DEEPEST_M) })}
      />
      <StatusLine room={ROOM}>{statusOf(t, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "sinuosity", label: p("sinuosity"), value: shown.sinuosity, digits: 2 },
          { key: "length", label: p("length"), value: shown.length_km, digits: 1, unit: "km" },
          { key: "belt", label: p("belt"), value: shown.belt_m, digits: 0, unit: "m" },
          { key: "cut_offs", label: p("cut_offs"), value: shown.cut_offs, digits: 0 },
          { key: "fastest", label: p("fastest"), value: shown.fastest_m, digits: 0, unit: "m" },
          { key: "widths", label: p("widths"), value: shown.fastest_widths, digits: 1 },
          { key: "growth", label: p("growth"), value: shown.growth_percent, digits: 1, unit: p("percent") },
          { key: "drift", label: p("drift"), value: shown.drift_m_yr, digits: 0, unit: p("per_year") },
          { key: "shortest", label: p("shortest"), value: shown.shortest_m, digits: 0, unit: "m" },
          { key: "memory", label: p("memory"), value: shown.memory_m, digits: 0, unit: "m" },
        ]}
      />
    </>
  );
}

function MeanderPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [journey, setJourney] = useState(() => begin(setup));
  const shown = figures(setup, journey.river);
  const over = shown.years >= MOST_YR - STEP_YR;
  useFrameLoop(running && (preview || !over), (dt) =>
    setJourney(over ? begin(setup) : onward(setup, journey, dt * YEARS_A_SECOND)),
  );

  /** Any change begins a river of its own at year naught. */
  const change = (next: Setup) => {
    setJourney(begin(next));
    onSetup?.(next);
  };

  // A check case's "Set it up": its river, and the years it has run by then.
  useCheckSetting("meander", (setting) => {
    if (preview || !onSetup) return false;
    const n = (key: "size_m" | "bends" | "width_m" | "depth_m") => settingNumber(setting, key, setup[key]);
    const kind = (["one", "crooked", "even"] as const).find((name) => name === setting.start) ?? setup.start;
    const next: Setup = {
      start: kind,
      size_m: n("size_m"),
      bends: Math.round(n("bends")),
      width_m: n("width_m"),
      depth_m: n("depth_m"),
    };
    setRunning(false);
    onSetup(next);
    setJourney(onward(next, begin(next), settingNumber(setting, "years", 0)));
    return true;
  });

  const scene = <RiverView setup={setup} river={journey.river} shown={shown} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.meander.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint", { most: String(MOST_YR) })}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={setRunning}
            started={shown.years > 0}
            disabled={over}
          />
          <RestartButton onClick={() => setJourney(begin(setup))} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => setJourney(onward(setup, journey, LEAP_YR))}
          >
            {p("leap", { years: String(LEAP_YR) })}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("start")}
            labelPlacement="above"
            size="sm"
            value={setup.start}
            onChange={(v: Start) => change({ ...setup, start: v })}
            options={[
              { value: "one", label: p("start_one") },
              { value: "crooked", label: p("start_crooked") },
              { value: "even", label: p("start_even") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { years: String(YEARS_A_SECOND) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SinuosityChart past={journey.past} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.meander.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MeanderControls setup={setup} onSetup={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
