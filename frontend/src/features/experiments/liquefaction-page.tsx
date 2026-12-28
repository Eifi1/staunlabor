import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LiquefactionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/liquefaction";
import { ExhibitFrame } from "./exhibit-frame";
import { LiquefactionComputed, LiquefactionModel, LiquefactionTrick } from "./liquefaction-sections";
import { PressureChart, SceneView } from "./liquefaction-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACCEL_G,
  BLOWS,
  DEEPEST_M,
  DEPTH_M,
  figures,
  MAGNITUDE,
  profile,
  WATER_M,
  type GroundFigures,
  type Setup,
} from "./simulate/liquefaction";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many cycles a second the ground is shaken by, on the page and in the preview; how long the preview's end stands, s. */
const CYCLES_A_SECOND = { page: 1, preview: 2 } as const;
const REST_S = 3;

/** Two places in Niigata on 16 June 1964, from Idriss and Boulanger's table: one turned to soup, no trace of it is known at the other's surface. */
const PLACES: readonly (readonly [string, Setup])[] = [
  ["kawagishi", { accel_g: 0.162, magnitude: 7.6, water_m: 2, blows: 6.8, depth_m: 3.8 }],
  ["old_town", { accel_g: 0.18, magnitude: 7.6, water_m: 1.8, blows: 22.7, depth_m: 7 }],
];

/** The sliders: their unit, ends, step, decimals and marks. */
const SLIDERS: readonly {
  key: keyof Setup;
  unit: string;
  range: readonly [number, number];
  step: number;
  digits: number;
  marks: number[];
}[] = [
  { key: "blows", unit: "", range: BLOWS, step: 0.1, digits: 1, marks: [6.8, 22.7] },
  { key: "water_m", unit: "m", range: WATER_M, step: 0.1, digits: 1, marks: [2] },
  { key: "magnitude", unit: "", range: MAGNITUDE, step: 0.1, digits: 1, marks: [7.6] },
  { key: "accel_g", unit: "g", range: ACCEL_G, step: 0.001, digits: 3, marks: [0.162] },
  { key: "depth_m", unit: "m", range: DEPTH_M, step: 0.1, digits: 1, marks: [3.8] },
];

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The ground that turns to soup (`experiments.liquefaction`): wet sand under an earthquake, cycle by cycle, from the browser port
 * (`simulate/liquefaction.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LiquefactionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.liquefaction as LiquefactionRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="liquefaction"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.liquefaction.at.niigata")}</p>
          <p>{t("experiments.liquefaction.at.page")}</p>
        </>
      }
      whatHappens={<LiquefactionModel />}
      computed={<LiquefactionComputed />}
      sweetSpot={<LiquefactionTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LiquefactionPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ground shaken until it is soup, again and again, for the overview. */
export function LiquefactionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.liquefaction as LiquefactionRequest | undefined;
  return start ? <LiquefactionPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is happening now, and the running sentences with the widest numbers they come to. */
function useStatus(setup: Setup, shown: GroundFigures, cycles: number): { status: string[]; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.liquefaction.play.status.${key}`, values);
  const depth = n(setup.depth_m);
  const whole = n(shown.cycles);
  // Not "100 %" before the sand is soup.
  const share = n(Math.min(99, 100 * shown.share), 0);
  const most = { n: whole, whole, depth, share: n(99, 0), top: n(DEEPEST_M), foot: n(DEEPEST_M) };
  const layers = [say("soup", most), say("band", most)];
  const lifted = say("shaft", { rise: n(shown.rise_m) });
  const widest = [say("shaking", most), ...layers, ...layers.map((line) => `${line} ${lifted}`)];
  if (shown.soup_top_m !== null && shown.soup_foot_m !== null) {
    const layer = { n: n(cycles), whole, top: n(shown.soup_top_m), foot: n(shown.soup_foot_m) };
    const soup = say(shown.soup_foot_m === DEEPEST_M ? "soup" : "band", layer);
    return {
      status: shown.rise_m >= 0.05 ? [soup, " ", lifted] : [soup],
      widest,
    };
  }
  if (shown.cycles_to === null) return { status: [say("dry", { depth })], widest };
  if (cycles === 0) {
    const kpa = { depth, grains: n(shown.grains_kpa, 0), water: n(shown.water_kpa, 0) };
    return { status: [say("rest", kpa)], widest };
  }
  return { status: [say(cycles < shown.cycles ? "shaking" : "held", { n: n(cycles), whole, depth, share })], widest };
}

function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.liquefaction.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ key, unit, range, step, digits, marks }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={range[0]}
          max={range[1]}
          step={step}
          digits={digits}
          marks={marks}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ [key]: Number(clamp(v, range).toFixed(digits)) })}
        />
      ))}
    </>
  );
}

function Tiles({ shown }: { shown: GroundFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.liquefaction.play.tiles.${key}`),
    value,
    digits,
    unit,
    note: value === null ? t("experiments.liquefaction.play.tiles.dry") : undefined,
  });
  return (
    <Figures
      tiles={[
        tile("grains", shown.grains_kpa, 0, "kPa"),
        tile("water", shown.water_kpa, 0, "kPa"),
        tile("cycles_to", shown.cycles_to, 1),
        tile("cycles", shown.cycles, 1),
        tile("safety", shown.safety, 2),
        tile("rise", shown.rise_m, 1, "m"),
      ]}
    />
  );
}

function LiquefactionPlay({ start, preview = false, paused = false }: { start: LiquefactionRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** The cycles shaken so far, and in the preview how long the end has been in sight, s. */
  const [cycles, setCycles] = useState(0);
  const [rested, setRested] = useState(0);
  const shown = figures(setup, cycles);
  const layers = profile(setup, cycles);
  const end = shown.cycles;
  const { status, widest } = useStatus(setup, shown, cycles);

  useFrameLoop(running, (dt) => {
    if (cycles >= end) {
      if (!preview) {
        setRunning(false);
        return;
      }
      const over = rested + dt >= REST_S;
      setRested(over ? 0 : rested + dt);
      if (over) setCycles(0);
      return;
    }
    const next = Math.min(end, cycles + dt * (preview ? CYCLES_A_SECOND.preview : CYCLES_A_SECOND.page));
    setCycles(next);
    if (next >= end && !preview) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. For a reader who asked for reduced motion it goes straight to the end. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setCycles(end);
      return;
    }
    if (on && cycles >= end) setCycles(0);
    setRunning(on);
  };
  /** Another ground or another earthquake: at rest again. */
  const begin = (next: Setup, at = 0) => {
    setRunning(false);
    setSetup(next);
    setCycles(Math.min(at, figures(next, 0).cycles));
  };
  /** Another depth to look at changes nothing in the ground: the shaking goes on. */
  const change = (next: Partial<Setup>) => {
    if ("depth_m" in next) setSetup({ ...setup, ...next });
    else begin({ ...setup, ...next });
  };

  // A check case's "Set it up": its ground after its cycles, held still.
  useCheckSetting("liquefaction", (setting) => {
    if (preview) return false;
    const of = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    const next = {
      accel_g: of("accel_g"),
      magnitude: of("magnitude"),
      water_m: of("water_m"),
      blows: of("blows"),
      depth_m: of("depth_m"),
    };
    begin(next, settingNumber(setting, "cycles", 0));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} layers={layers} cycles={cycles} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.liquefaction.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={cycles > 0 && cycles < end} onRunningChange={go} />
          <RestartButton onClick={() => setCycles(0)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {PLACES.map(([key, place]) => (
            <Button key={key} size="sm" variant="secondary" onClick={() => begin(place)}>
              {p(`places.${key}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <PressureChart setup={setup} layers={layers} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
