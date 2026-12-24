import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PressRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/press";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PressComputed, PressModel, PressTrick } from "./press-sections";
import { PushChart, SceneView, twoFigures, type Stroke } from "./press-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Press, type PressFigures } from "./simulate/press";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the press, and the strokes pumped. */
interface Setup {
  press: Press;
  strokes: number;
}

/** A stroke being drawn: how long already, and how high the car stood before it. */
interface Pumping {
  t: number;
  from_m: number;
}

/** The sliders' ends: both pistons in cm, the load in kg, the air in mL. */
const NARROW_CM = { lowest: 0.5, highest: 4 } as const;
const WIDE_CM = { lowest: 5, highest: 30 } as const;
const LOAD_KG = { lowest: 100, highest: 3000 } as const;
const AIR_ML = { lowest: 0, highest: 15 } as const;
/** The most strokes counted where the car never gets to the top. */
const MOST_PUMPED = 100_000;
/** How long a stroke is drawn, in seconds, and which share of it the way down takes. */
const STROKE_S = 1.2;
const DOWN = 0.6;
/** The preview: strokes a second, the car up in `rise` seconds, then held to the loop's end. */
const PREVIEW = { rate: 2, rise: 4, loop: 5.5 } as const;
const AT_TOP: Stroke = { down: 0, rising: false };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The pump at `share` (0 to 1) of a stroke down and back up. */
function strokeAt(share: number): Stroke {
  return share <= DOWN ? { down: share / DOWN, rising: false } : { down: (1 - share) / (1 - DOWN), rising: true };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom({ press, strokes }: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    press: {
      narrow_m: n("narrow_m", press.narrow_m),
      wide_m: n("wide_m", press.wide_m),
      stroke_m: n("stroke_m", press.stroke_m),
      load_kg: n("load_kg", press.load_kg),
      air_ml: n("air_ml", press.air_ml),
    },
    strokes: Math.round(n("strokes", strokes)),
  };
}

/**
 * A finger lifts a car (`experiments.press`): a hand pump and a car lift joined
 * by oil, pumped stroke by stroke, from the browser port (`simulate/press.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function PressPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.press as PressRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? { press: start, strokes: 0 } : null);
  return (
    <ExhibitFrame
      exhibit="press"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.press.at.pump")}</p>
          <p>{t("experiments.press.at.valves")}</p>
          <p>{t("experiments.press.at.history")}</p>
        </>
      }
      whatHappens={<PressModel />}
      computed={<PressComputed />}
      sweetSpot={<PressTrick press={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PressPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The pump at work and the car going up, for the overview. */
export function PressPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.press as PressRequest | undefined;
  return start ? <PreviewScene press={start} paused={paused} /> : <PreviewPending />;
}

function PreviewScene({ press, paused = false }: { press: Press } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  const top = figures(press, 0).top_strokes ?? 0;
  const shown = figures(press, Math.round(top * Math.min(1, clock / PREVIEW.rise)));
  const stroke = clock < PREVIEW.rise ? strokeAt((clock * PREVIEW.rate) % 1) : AT_TOP;
  return <SceneView press={press} shown={shown} stroke={stroke} height={shown.height_m} />;
}

/** What the reader is told: the push it takes, how high the car stands and how far the finger went. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  strokes: number,
  shown: PressFigures,
  locale: string,
) {
  const s = (key: string, values: Record<string, string>) => t(`experiments.press.play.status.${key}`, values);
  const two = (v: number) => twoFigures(v, locale);
  const force = two(shown.force_n);
  if (!shown.lifts) return s("stuck", { force });
  if (strokes === 0) return s("start", { force, kg: two(shown.force_kg), lift: two(shown.lift_m * 1000) });
  const n = formatNumber(strokes, 0, locale);
  const path = formatNumber(shown.path_m, 1, locale);
  if (shown.top_strokes !== null && strokes >= shown.top_strokes) return s("top", { n, path });
  const mm = shown.height_m * 1000;
  const height = mm < 10 ? `${two(mm)} mm` : `${formatNumber(mm / 10, 1, locale)} cm`;
  return s("lifted", { n, height, path });
}

/** The sliders. Any of them lets the car down, since the strokes pumped belong to the press they were pumped with. */
function PressSliders({ press, onPress }: { press: Press; onPress: (next: Press) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.press.play.${key}`);
  return (
    <>
      <SliderField
        label={p("narrow")}
        unit="cm"
        value={press.narrow_m * 100}
        min={NARROW_CM.lowest}
        max={NARROW_CM.highest}
        step={0.1}
        digits={1}
        marks={[1, 2]}
        hint={p("narrow_hint")}
        onChange={(v) => onPress({ ...press, narrow_m: clamp(v, NARROW_CM.lowest, NARROW_CM.highest) / 100 })}
      />
      <SliderField
        label={p("wide")}
        unit="cm"
        value={press.wide_m * 100}
        min={WIDE_CM.lowest}
        max={WIDE_CM.highest}
        step={1}
        digits={0}
        marks={[10, 24]}
        hint={p("wide_hint")}
        onChange={(v) => onPress({ ...press, wide_m: clamp(v, WIDE_CM.lowest, WIDE_CM.highest) / 100 })}
      />
      <SliderField
        label={p("load")}
        unit="kg"
        value={press.load_kg}
        min={LOAD_KG.lowest}
        max={LOAD_KG.highest}
        step={50}
        digits={0}
        marks={[2000]}
        hint={p("load_hint")}
        onChange={(v) => onPress({ ...press, load_kg: clamp(v, LOAD_KG.lowest, LOAD_KG.highest) })}
      />
      <SliderField
        label={p("air")}
        unit="mL"
        value={press.air_ml}
        min={AIR_ML.lowest}
        max={AIR_ML.highest}
        step={0.5}
        digits={1}
        marks={[3, 10]}
        hint={p("air_hint")}
        onChange={(v) => onPress({ ...press, air_ml: clamp(v, AIR_ML.lowest, AIR_ML.highest) })}
      />
    </>
  );
}

/** What is seen, and the figures, under the sliders. */
function PressReadout({ setup, shown }: { setup: Setup; shown: PressFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.press.play.${key}`);
  const never = shown.top_strokes === null ? p("never") : undefined;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup.strokes, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "force", label: p("force"), value: shown.force_n, digits: 1, unit: "N" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: shown.ratio < 100 ? 1 : 0, unit: "×" },
          { key: "pressure", label: p("pressure"), value: shown.pressure_pa / 1e5, digits: 2, unit: "bar" },
          { key: "lift", label: p("lift"), value: shown.lift_m * 1000, digits: 3, unit: "mm" },
          { key: "top", label: p("top"), value: shown.top_strokes, digits: 0, note: never },
          { key: "path", label: p("path"), value: shown.top_path_m, digits: 1, unit: "m", note: never },
          { key: "lost", label: p("lost"), value: 100 * shown.lost_share, digits: 0, unit: "%" },
          { key: "give", label: p("give"), value: 100 * shown.give, digits: 2, unit: "%" },
        ]}
      />
    </>
  );
}

function PressPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [pumping, setPumping] = useState<Pumping | null>(null);
  const { press, strokes } = setup;
  const shown = figures(press, strokes);
  const most = shown.top_strokes ?? MOST_PUMPED;

  useFrameLoop(pumping !== null, (dt) =>
    setPumping((now) => (now && now.t + dt < STROKE_S ? { ...now, t: now.t + dt } : null)),
  );

  const change = (next: Setup) => {
    setPumping(null);
    onSetup(next);
  };
  /** Pumps `more` strokes at once; one is drawn, the car rising by all of them. */
  const pump = (more: number) => {
    onSetup({ press, strokes: Math.min(most, strokes + more) });
    setPumping(startsRunning() ? { t: 0, from_m: shown.height_m } : null);
  };

  // A check case's "Set it up": its press and its strokes.
  useCheckSetting("press", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const stroke = pumping ? strokeAt(pumping.t / STROKE_S) : AT_TOP;
  const risen = pumping && !stroke.rising ? stroke.down : 1;
  const from = pumping ? pumping.from_m : shown.height_m;
  const height = from + risen * (shown.height_m - from);

  const p = (key: string, o?: Record<string, string>) => t(`experiments.press.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {[1, 10, 100].map((more) => (
            <Button
              key={more}
              variant={more === 1 ? undefined : "secondary"}
              size="sm"
              disabled={strokes >= most}
              aria-label={more === 1 ? p("pump") : p("pump_many", { n: String(more) })}
              onClick={() => pump(more)}
            >
              +{formatNumber(more, 0, locale)}
            </Button>
          ))}
          <RestartButton labels={{ restart: p("let_down") }} onClick={() => change({ press, strokes: 0 })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView press={press} shown={shown} stroke={stroke} height={height} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PushChart press={press} shown={shown} stroke={stroke} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.press.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PressSliders press={press} onPress={(next) => change({ press: next, strokes: 0 })} />
          <PressReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
