import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SunovenRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sunoven";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOIL_C, after, figures, type Cooker, type SunovenFigures } from "./simulate/sunoven";
import { SIDE } from "./stage";
import { SunovenComputed, SunovenModel, SunovenTrick } from "./sunoven-sections";
import { SceneView, WarmingChart, degrees, type Moment } from "./sunoven-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The run: the water, °C, the minutes since it was put on, the dish in the shade or not, the way so far, and the minutes the
 *  chart has to hold whatever the cooker needs. */
interface Run {
  water: number;
  minutes: number;
  shaded: boolean;
  trace: readonly Moment[];
  reach: number;
}

/** The sliders: which of the cooker's numbers, in which unit, from where to where, in which steps. */
const SLIDERS: readonly {
  key: keyof Cooker;
  unit: string;
  ends: readonly [number, number];
  step: number;
  digits: number;
}[] = [
  { key: "dish_m", unit: "m", ends: [0.4, 1.6], step: 0.05, digits: 2 },
  { key: "sun_w_m2", unit: "W/m²", ends: [200, 1000], step: 10, digits: 0 },
  { key: "water_kg", unit: "kg", ends: [0.5, 4], step: 0.5, digits: 1 },
  { key: "share", unit: "", ends: [0.1, 0.6], step: 0.01, digits: 2 },
  { key: "loss_w_k", unit: "W/K", ends: [0.5, 5], step: 0.02, digits: 2 },
  { key: "air_c", unit: "°C", ends: [0, 40], step: 1, digits: 0 },
];

/** How many minutes the chart may reach, how much longer than the boil it does, and in how many seconds the run crosses it. */
const HORIZONS_MIN = [10, 20, 40, 80, 160, 320, 640] as const;
const BEYOND = 1.25;
/** Where it never boils: the share of the way to the highest temperature the chart may leave out. */
const LEFT = 0.03;
const CROSSING_S = 14;
/** The way so far is kept in this many pieces across the chart. */
const PIECES = 200;
/** Water this close to the air counts as cold, °C. */
const COLD_K = 0.5;
/** The preview: where it begins, as a share of the time to the boil, where it begins again, and the seconds for that time. */
const PREVIEW = { from: 0.95, to: BEYOND, boil_s: 8 } as const;

const cold = (cooker: Cooker): Run => ({
  water: cooker.air_c,
  minutes: 0,
  shaded: false,
  trace: [[0, cooker.air_c]],
  reach: 0,
});

/** The minutes the chart shows: past the boil, or, where it never boils, until the water hardly warms any more. */
function horizonOf(cooker: Cooker, shown: SunovenFigures, reach: number): number {
  const { boil_min: boils, hottest_c: hottest } = shown;
  const nearly = (hottest ?? BOIL_C) - LEFT * ((hottest ?? BOIL_C) - cooker.air_c);
  const holds = (h: number) =>
    boils === null ? after(cooker, cooker.air_c, 60 * h, false) >= nearly : h >= BEYOND * boils;
  return HORIZONS_MIN.find((h) => h >= reach && holds(h)) ?? HORIZONS_MIN[HORIZONS_MIN.length - 1];
}

/** `minutes` later, at the chart's end at the latest. */
function later(cooker: Cooker, run: Run, minutes: number, horizon: number): Run {
  const now = Math.max(run.minutes, Math.min(horizon, run.minutes + minutes));
  const water = after(cooker, run.water, 60 * (now - run.minutes), run.shaded);
  const last = run.trace[run.trace.length - 1];
  const keep = !last || now - last[0] >= horizon / PIECES || now === horizon;
  return { ...run, water, minutes: now, trace: keep ? [...run.trace, [now, water]] : run.trace };
}

/** The cooker a check case asks for, over the reader's. */
function cookerFrom(setting: CheckSetting, now: Cooker): Cooker {
  const n = (key: keyof Cooker) => settingNumber(setting, key, now[key]);
  return {
    dish_m: n("dish_m"),
    sun_w_m2: n("sun_w_m2"),
    share: n("share"),
    water_kg: n("water_kg"),
    loss_w_k: n("loss_w_k"),
    air_c: n("air_c"),
  };
}

/** The moment a check case asks for: so warm at the start, so many minutes ago, in the sun or in the shade. */
function runFrom(setting: CheckSetting, cooker: Cooker): Run {
  const start = settingNumber(setting, "start_c", cooker.air_c);
  const minutes = settingNumber(setting, "minutes", 0);
  const shaded = setting.sky === "shade";
  const trace = Array.from({ length: PIECES + 1 }, (_, k): Moment => {
    const at = (minutes * k) / PIECES;
    return [at, after(cooker, start, 60 * at, shaded)];
  });
  return { water: after(cooker, start, 60 * minutes, shaded), minutes, shaded, trace, reach: minutes };
}

/**
 * Cooking with sunlight (`experiments.sunoven`): a mirror dish warms a pot of water, which boils only if the pot's losses do not
 * catch up before, from the browser port (`simulate/sunoven.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function SunovenPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sunoven as SunovenRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Cooker | null>(null);
  const cooker = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="sunoven"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sunoven.at.dish")}</p>
          <p>{t("experiments.sunoven.at.page")}</p>
        </>
      }
      whatHappens={<SunovenModel />}
      computed={<SunovenComputed />}
      sweetSpot={<SunovenTrick cooker={cooker} />}
    >
      {defaults.isPending || !cooker ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SunovenPlay cooker={cooker} onCooker={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The dish and its pot coming to the boil, for the overview. */
export function SunovenPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sunoven as SunovenRequest | undefined;
  return start ? <SunovenLoop cooker={start} paused={paused} /> : <PreviewPending />;
}

function SunovenLoop({ cooker, paused = false }: { cooker: Cooker } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const boils = figures(cooker, cooker.air_c, false).boil_min ?? 0;
  const share = (PREVIEW.from + clock / PREVIEW.boil_s) % PREVIEW.to;
  const water = after(cooker, cooker.air_c, 60 * boils * share, false);
  return <SceneView cooker={cooker} water={water} shaded={false} shown={figures(cooker, water, false)} />;
}

/** What the pot does now or will do: cooling in the shade, boiling, about to boil, or never. */
function useStatus(cooker: Cooker, run: Run, shown: SunovenFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.sunoven.play.status.${key}`, values);
  if (run.shaded)
    return run.water - cooker.air_c < COLD_K ? s("shade_cold") : s("shade", { water: degrees(run.water, 0, locale) });
  if (shown.steam_g_min > 0) return s("boils", { steam: formatNumber(shown.steam_g_min, 1, locale) });
  if (shown.boil_min !== null)
    return s("will", { minutes: formatNumber(shown.boil_min, shown.boil_min < 10 ? 1 : 0, locale) });
  // Never rounded up to the boil: 99.97 °C is not yet 100.
  return s("never", { hottest: degrees(Math.min(99.9, shown.hottest_c ?? BOIL_C), 1, locale) });
}

function SunovenSliders({ cooker, onChange }: { cooker: Cooker; onChange: (next: Partial<Cooker>) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SLIDERS.map(({ key, unit, ends: [lo, hi], step, digits }) => (
        <SliderField
          key={key}
          label={t(`experiments.sunoven.play.${key}`)}
          unit={unit}
          value={cooker[key]}
          min={lo}
          max={hi}
          step={step}
          digits={digits}
          hint={t(`experiments.sunoven.play.${key}_hint`)}
          onChange={(v) => onChange({ [key]: Math.min(hi, Math.max(lo, v)) })}
        />
      ))}
    </>
  );
}

function SunovenTiles({ shown }: { shown: SunovenFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sunoven.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "sunlight", label: p("sunlight"), value: shown.sunlight_w, digits: 0, unit: "W" },
        { key: "net", label: p("net"), value: shown.net_w, digits: 0, unit: "W" },
        { key: "kj", label: p("kj"), value: shown.water_kj, digits: 0, unit: "kJ" },
        {
          key: "boil",
          label: p("boil"),
          value: shown.boil_min,
          digits: 1,
          unit: "min",
          note: shown.boil_min === null ? p("boil_never") : undefined,
        },
        {
          key: "hottest",
          label: p("hottest"),
          value: shown.hottest_c,
          digits: 0,
          unit: "°C",
          note: shown.hottest_c === null ? p("hottest_more") : undefined,
        },
        { key: "least", label: p("least"), value: shown.least_dish_m, digits: 2, unit: "m" },
      ]}
    />
  );
}

function SunovenPlay({ cooker, onCooker }: { cooker: Cooker; onCooker: (next: Cooker) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sunoven.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [run, setRun] = useState<Run>(() => cold(cooker));
  const shown = figures(cooker, run.water, run.shaded);
  const horizon = horizonOf(cooker, shown, run.reach);
  const status = useStatus(cooker, run, shown);
  const ended = run.minutes >= horizon;

  useFrameLoop(running && !ended, (dt) => setRun((now) => later(cooker, now, (dt * horizon) / CROSSING_S, horizon)));

  // A check case's "Set it up": its cooker and the moment at which its figure is read.
  useCheckSetting("sunoven", (setting) => {
    const next = cookerFrom(setting, cooker);
    setRunning(false);
    onCooker(next);
    setRun(runFrom(setting, next));
    return true;
  });

  /** A slider moved: another cooker, its water put on cold. */
  const change = (part: Partial<Cooker>) => {
    const next = { ...cooker, ...part };
    setRunning(false);
    onCooker(next);
    setRun(cold(next));
  };
  const setRunningOrAgain = (on: boolean) => {
    if (on && ended) setRun(cold(cooker));
    setRunning(on);
  };
  const shade = () => {
    setRun((now) => ({
      ...now,
      shaded: !now.shaded,
      trace: [...now.trace, [now.minutes, now.water]],
      // At the chart's end it grows, so that the change can be seen.
      reach: ended ? BEYOND * now.minutes : now.reach,
    }));
    setRunning(true);
  };

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !ended}
            onRunningChange={setRunningOrAgain}
            started={run.minutes > 0 && !ended}
          />
          <RestartButton onClick={() => setRun(cold(cooker))} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={shade}>
            {p(run.shaded ? "uncover" : "cover")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView cooker={cooker} water={run.water} shaded={run.shaded} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WarmingChart cooker={cooker} trace={run.trace} horizon={horizon} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SunovenSliders cooker={cooker} onChange={change} />
          <SunovenTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
