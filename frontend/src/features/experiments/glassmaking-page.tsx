import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GlassmakingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glassmaking";
import { ExhibitFrame } from "./exhibit-frame";
import { GlassmakingComputed, GlassmakingModel, GlassmakingTrick } from "./glassmaking-sections";
import { FurnaceView, NetworkView, ToughnessChart } from "./glassmaking-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEIGHT_M,
  LIME,
  RECIPES,
  SAND_MELTS_C,
  SODA,
  SPANS,
  SPANS_S,
  TEMPERATURE,
  type GlassFigures,
  type Recipe,
  type Setup,
  type Span,
} from "./simulate/glassmaking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { duration, powers } from "./windowglass-units";

/** The chosen time passes in so many seconds, whatever it is. */
const RUN_S = 6;
/** The preview: window glass at a heat at which a minute halves it; run, then held, seconds. */
const PREVIEW = { recipe: "glass", temperature_c: 900, span: "minute", again: 10 } as const;
/** How the time gone is counted: so many seconds a unit, so many digits. */
const COUNTED: Readonly<Record<Span, { per: number; digits: number }>> = {
  second: { per: 1, digits: 1 },
  minute: { per: 1, digits: 0 },
  hour: { per: 60, digits: 0 },
  day: { per: 3600, digits: 0 },
};
/** The widest numbers of the sentences that run with the clock. */
const WIDEST = { time: "0.0", height: "00.0" };
const ROOM: Room = {
  at: "experiments.glassmaking.play.status",
  widest: { still: WIDEST, lump: WIDEST, pool: { time: "0.0" } },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "soda" | "lime" | "temperature_c") => settingNumber(setting, key, current[key]);
  return {
    recipe: RECIPES.find((recipe) => recipe === setting.recipe) ?? current.recipe,
    soda: n("soda"),
    lime: n("lime"),
    temperature_c: n("temperature_c"),
    span: SPANS.find((span) => span === setting.span) ?? current.span,
  };
}

/** The time gone, its number and its unit written out. */
function useTime(setup: Setup, share: number): { time: string; unit: string } {
  const { t } = useTranslation();
  const locale = useLocale();
  const { per, digits } = COUNTED[setup.span];
  return {
    time: formatNumber((SPANS_S[setup.span] * share) / per, digits, locale),
    unit: t(`experiments.glassmaking.play.units.${setup.span}`),
  };
}

/**
 * Glass from sand (`experiments.glassmaking`): a lump in a furnace, of sand alone, with soda, and with soda and lime, from the browser port
 * (`simulate/glassmaking.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GlassmakingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glassmaking as GlassmakingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="glassmaking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glassmaking.at.sand")}</p>
          <p>{t("experiments.glassmaking.at.page")}</p>
        </>
      }
      whatHappens={<GlassmakingModel />}
      computed={<GlassmakingComputed />}
      sweetSpot={<GlassmakingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlassmakingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A lump of window glass sinks to half its height, again and again, for the overview. */
export function GlassmakingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glassmaking as GlassmakingRequest | undefined;
  return start ? <SinkingLump start={start} paused={paused} /> : <PreviewPending />;
}

function SinkingLump({ start, paused = false }: { start: GlassmakingRequest; paused?: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(!paused, (dt) => setSeconds((seconds + dt) % PREVIEW.again));
  const { recipe, temperature_c, span } = PREVIEW;
  const setup: Setup = { ...start, recipe, temperature_c, span };
  const share = Math.min(1, seconds / RUN_S);
  const { time, unit } = useTime(setup, share);
  return <FurnaceView setup={setup} shown={figures(setup, share)} time={`${time}\u00a0${unit}`} />;
}

/** What the furnace has done to the lump so far. */
function useStatus(setup: Setup, shown: GlassFigures, gone: { time: string; unit: string }): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const height = n(100 * shown.height_m, 1);
  const still = shown.state === "lump" && height === n(100 * HEIGHT_M, 1);
  const words: Record<string, string> = {
    ...gone,
    height,
    celsius: n(setup.temperature_c),
    melts: n(SAND_MELTS_C),
    softens: n(shown.softens_c),
  };
  return t(`experiments.glassmaking.play.status.${still ? "still" : shown.state}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** What is in the glass, and how long it stays in the furnace. */
function Toggles({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glassmaking.play.${key}`);
  return (
    <>
      <ToggleGroup<Recipe>
        label={p("recipe")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.recipe}
        onChange={(recipe) => onChange({ recipe })}
        options={RECIPES.map((recipe) => ({ value: recipe, label: p(`recipes.${recipe}`) }))}
      />
      <ToggleGroup<Span>
        label={p("span")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.span}
        onChange={(span) => onChange({ span })}
        options={SPANS.map((span) => ({ value: span, label: p(`spans.${span}`) }))}
      />
    </>
  );
}

/** How hot the furnace is, and how much soda and lime there is, where there is any. */
function Sliders({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glassmaking.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={setup.temperature_c}
        min={TEMPERATURE[0]}
        max={TEMPERATURE[1]}
        step={5}
        digits={1}
        onChange={(v) => onChange({ temperature_c: clamp(v, TEMPERATURE) })}
      />
      {setup.recipe !== "sand" && (
        <SliderField
          label={p("soda")}
          unit="mol%"
          value={setup.soda}
          min={SODA[0]}
          max={SODA[1]}
          step={0.1}
          digits={1}
          hint={p("soda_hint")}
          onChange={(v) => onChange({ soda: clamp(v, SODA) })}
        />
      )}
      {setup.recipe === "glass" && (
        <SliderField
          label={p("lime")}
          unit="mol%"
          value={setup.lime}
          min={LIME[0]}
          max={LIME[1]}
          step={0.1}
          digits={1}
          hint={p("lime_hint")}
          onChange={(v) => onChange({ lime: clamp(v, LIME) })}
        />
      )}
    </>
  );
}

/** What the glass is like, whatever the clock shows. */
function GlassTiles({ setup, shown }: { setup: Setup; shown: GlassFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glassmaking.play.${key}`);
  const at = (key: string, value: number): Tile => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits: 0,
    unit: "°C",
  });
  const half = shown.half_s === null ? null : duration(shown.half_s, { days: p("days"), years: p("years") });
  // Sand that has not melted has no viscosity of its own: the figure is quartz glass's.
  const toughness = setup.recipe === "sand" ? "viscosity_sand" : "viscosity";
  return (
    <Figures
      tiles={[
        { key: "viscosity", label: p(`tiles.${toughness}`), ...powers(10 ** shown.log_viscosity, "Pa·s") },
        { key: "half", label: p("tiles.half"), value: null, digits: 0, ...half },
        at("softens", shown.softens_c),
        at("works", shown.works_c),
        at("melts", shown.melts_c),
        { key: "broken", label: p("tiles.broken"), value: 100 * shown.broken_share, digits: 1, unit: "%" },
        { key: "co2", label: p("tiles.co2"), value: shown.co2_g_per_kg, digits: 0, unit: "g" },
      ]}
    />
  );
}

function GlassmakingPlay({ start }: { start: GlassmakingRequest }) {
  const { t } = useTranslation();
  // The lump lies there as the chosen time has left it; the run shows how it got there.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [share, setShare] = useState(1);
  const shown = useMemo(() => figures(setup, share), [setup, share]);
  const gone = useTime(setup, share);
  const status = useStatus(setup, shown, gone);

  useFrameLoop(running, (dt) => {
    const next = share + dt / RUN_S;
    // A hair short of the end is the end.
    const over = next > 1 - 1e-9;
    setShare(over ? 1 : next);
    if (over) setRunning(false);
  });
  /** Starts or stops the clock; a time that is over begins anew. */
  const run = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };
  /** A new glass or a new heat: shown as the chosen time leaves it, so the numbers under the hand stand still. */
  const change: Change = (next) => {
    setRunning(false);
    setShare(1);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its glass, its heat and its time, gone.
  useCheckSetting("glassmaking", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.glassmaking.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={share > 0 && share < 1} onRunningChange={run} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Toggles setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FurnaceView setup={setup} shown={shown} time={`${gone.time}\u00a0${gone.unit}`} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <NetworkView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.glassmaking.network.water.${setup.recipe}`)}{" "}
              {t("experiments.glassmaking.network.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ToughnessChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.glassmaking.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Sliders setup={setup} onChange={change} />
          <GlassTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
