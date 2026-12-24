import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BimetalRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BimetalComputed, BimetalModel, BimetalTrick } from "./bimetal-sections";
import { CoilView, SceneView } from "./bimetal-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bimetal";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, METALS, REF_C, type BimetalFigures, type Metal, type Strip } from "./simulate/bimetal";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the temperature in °C, each layer and the contact's gap in mm, the length in mm. */
const TEMP_C = { lowest: -40, highest: 200 } as const;
const THICK_MM = { lowest: 0.1, highest: 2 } as const;
const LENGTH_MM = { lowest: 20, highest: 300 } as const;
const GAP_MM = { lowest: 0.5, highest: 20 } as const;
/** How fast a run warms and cools the strip, K/s; the preview's swing. */
const RATE_K_S = 20;
const PREVIEW_C = { lowest: -20, highest: 160 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The strip a check case asks for, over the reader's. */
function stripFrom(current: Strip, setting: CheckSetting): Strip {
  const n = (key: keyof Strip) => settingNumber(setting, key, current[key] as number);
  const metal = (value: unknown, fallback: Metal) => METALS.find((m) => m === value) ?? fallback;
  return {
    top: metal(setting.top, current.top),
    bottom: metal(setting.bottom, current.bottom),
    top_m: n("top_m"),
    bottom_m: n("bottom_m"),
    length_m: n("length_m"),
    temp_c: n("temp_c"),
    gap_m: n("gap_m"),
  };
}

/** The same total thickness split so that the strip bends most: `h_top/h_bottom` the port's best ratio. */
function bestSplit(strip: Strip, shown: BimetalFigures): Strip {
  const total = strip.top_m + strip.bottom_m;
  const top = (total * shown.best_ratio) / (1 + shown.best_ratio);
  const lo = THICK_MM.lowest / 1000;
  const hi = THICK_MM.highest / 1000;
  return { ...strip, top_m: clamp(top, lo, hi), bottom_m: clamp(total - top, lo, hi) };
}

/** Whether the strip already has its best split, to a part in a thousand. */
const atBest = (strip: Strip, shown: BimetalFigures) =>
  Math.abs(strip.top_m / strip.bottom_m / shown.best_ratio - 1) < 1e-3;

/**
 * The strip of two metals (`experiments.bimetal`): a strip of two metals
 * bonded, clamped at one end, warmed and cooled, with a thermostat's contact
 * over its tip and the same strip wound into a dial thermometer's coil, from
 * the browser port (`simulate/bimetal.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BimetalPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bimetal as BimetalRequest | undefined) ?? null;
  const [chosen, setStrip] = useState<Strip | null>(null);
  const strip = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bimetal"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bimetal.at.strip")}</p>
          <p>{t("experiments.bimetal.at.warm")}</p>
          <p>{t("experiments.bimetal.at.contact")}</p>
        </>
      }
      whatHappens={<BimetalModel />}
      computed={<BimetalComputed />}
      sweetSpot={<BimetalTrick strip={strip} />}
    >
      {defaults.isPending || !strip || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BimetalPlay strip={strip} start={start} onStrip={setStrip} />
      )}
    </ExhibitFrame>
  );
}

/** The page's strip warming and cooling, for the overview. */
export function BimetalPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bimetal as BimetalRequest | undefined;
  return start ? <BimetalPlay strip={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The preview's temperature `clock` seconds in: up from 20 °C to its top, down to its bottom, and up again. */
function previewTemp(clock: number): number {
  const { lowest, highest } = PREVIEW_C;
  const span = highest - lowest;
  const run = (REF_C - lowest + clock * RATE_K_S) % (2 * span);
  return run <= span ? lowest + run : highest - (run - span);
}

/** What the reader is told: which way the strip bends and what is outside, then the contact. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  s: Strip,
  shown: BimetalFigures,
  locale: string,
) {
  const p = (key: string, o?: Record<string, string>) => t(`experiments.bimetal.play.${key}`, o);
  const temp = `${formatNumber(s.temp_c, 0, locale)} °C`;
  const mm = (m: number) => `${formatNumber(1000 * Math.abs(m), Math.abs(m) < 0.01 ? 2 : 1, locale)} mm`;
  let bent: string;
  if (s.top === s.bottom) bent = p("status.same");
  else if (shown.curvature_per_m === 0) bent = p("status.flat", { t: temp });
  else {
    const up = shown.curvature_per_m > 0;
    const outer = p(`outer.${up ? s.bottom : s.top}`);
    bent = p(up ? "status.up" : "status.down", { t: temp, outer, tip: mm(shown.tip_y_m) });
  }
  const switchText =
    shown.switch_c === null
      ? p("status.never")
      : p("status.switch", { t: `${formatNumber(shown.switch_c, 1, locale)} °C` });
  return `${bent} ${shown.closed ? p("status.closed") : switchText}`;
}

/** The two layers' metals, above the views. */
function BimetalChoices({ strip, onStrip }: { strip: Strip; onStrip: (next: Strip) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bimetal.play.${key}`);
  const choose = (layer: "top" | "bottom") => (
    <Select
      label={p(layer)}
      value={strip[layer]}
      onChange={(e) => {
        const m = METALS.find((name) => name === e.target.value);
        if (m) onStrip({ ...strip, [layer]: m });
      }}
    >
      {METALS.map((m) => (
        <option key={m} value={m}>
          {p(`metals.${m}`)}
        </option>
      ))}
    </Select>
  );
  return (
    <div className="grid grid-cols-2 gap-3">
      {choose("top")}
      {choose("bottom")}
    </div>
  );
}

/** The temperature, the layers' thicknesses, the length and the contact's gap. */
function BimetalSliders({ strip, onStrip }: { strip: Strip; onStrip: (next: Strip) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bimetal.play.${key}`);
  const set = (next: Partial<Strip>) => onStrip({ ...strip, ...next });
  const mm = (v: number, range: { lowest: number; highest: number }) => clamp(v, range.lowest, range.highest) / 1000;
  return (
    <>
      <SliderField
        label={p("temp")}
        unit="°C"
        value={strip.temp_c}
        min={TEMP_C.lowest}
        max={TEMP_C.highest}
        step={1}
        digits={0}
        marks={[REF_C]}
        hint={p("temp_hint")}
        onChange={(v) => set({ temp_c: clamp(v, TEMP_C.lowest, TEMP_C.highest) })}
      />
      <SliderField
        label={p("top_thick")}
        unit="mm"
        value={1000 * strip.top_m}
        min={THICK_MM.lowest}
        max={THICK_MM.highest}
        step={0.01}
        digits={2}
        marks={[0.5]}
        hint={p("thick_hint")}
        onChange={(v) => set({ top_m: mm(v, THICK_MM) })}
      />
      <SliderField
        label={p("bottom_thick")}
        unit="mm"
        value={1000 * strip.bottom_m}
        min={THICK_MM.lowest}
        max={THICK_MM.highest}
        step={0.01}
        digits={2}
        marks={[0.5]}
        onChange={(v) => set({ bottom_m: mm(v, THICK_MM) })}
      />
      <SliderField
        label={p("length")}
        unit="mm"
        value={1000 * strip.length_m}
        min={LENGTH_MM.lowest}
        max={LENGTH_MM.highest}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("length_hint")}
        onChange={(v) => {
          const length = mm(v, LENGTH_MM);
          set({ length_m: length, gap_m: Math.min(strip.gap_m, length) });
        }}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={1000 * strip.gap_m}
        min={GAP_MM.lowest}
        max={GAP_MM.highest}
        step={0.1}
        digits={1}
        marks={[3]}
        hint={p("gap_hint")}
        onChange={(v) => set({ gap_m: Math.min(mm(v, GAP_MM), strip.length_m) })}
      />
    </>
  );
}

/** The status and the figures, under the sliders. */
function BimetalReadout({ strip, shown }: { strip: Strip; shown: BimetalFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.bimetal.play.${key}`);
  const total = strip.top_m + strip.bottom_m;
  const tiles: Tile[] = [
    { key: "tip", label: p("tip"), value: 1000 * shown.tip_y_m, digits: 2, unit: "mm" },
    { key: "turn", label: p("turn"), value: shown.tip_deg, digits: 1, unit: "°" },
    { key: "per_k", label: p("per_k"), value: 1000 * shown.travel_per_k_m, digits: 3, unit: "mm/K" },
    {
      key: "radius",
      label: p("radius"),
      value: shown.radius_m,
      digits: 2,
      unit: "m",
      note: shown.radius_m === null ? p("straight") : undefined,
    },
    {
      key: "switch",
      label: p("switch"),
      value: shown.switch_c,
      digits: 1,
      unit: "°C",
      note: shown.switch_c === null ? p("never") : undefined,
    },
    { key: "misfit", label: p("misfit"), value: 1000 * shown.misfit * strip.length_m, digits: 3, unit: "mm" },
    { key: "share", label: p("share"), value: 100 * shown.share_of_best, digits: 1, unit: "%" },
    {
      key: "best",
      label: p("best_top"),
      value: (1000 * total * shown.best_ratio) / (1 + shown.best_ratio),
      digits: 2,
      unit: "mm",
    },
  ];
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, strip, shown, locale)}
      </p>
      <Figures tiles={tiles} />
    </>
  );
}

function BimetalPlay({
  strip,
  start,
  onStrip,
  preview = false,
  paused = false,
}: { strip: Strip; start: Strip; onStrip?: (next: Strip) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [heading, setHeading] = useState<1 | -1>(1);
  const [warmed, setWarmed] = useState(false);
  const shownStrip: Strip = preview ? { ...strip, temp_c: previewTemp(clock) } : strip;
  const shown = figures(shownStrip);

  useFrameLoop(running, (dt) => {
    if (preview || !onStrip) return setClock((c) => c + dt);
    // The flame warms the strip to the slider's top, then the cold takes it to its foot, and so on.
    setWarmed(true);
    const next = strip.temp_c + heading * RATE_K_S * dt;
    if (next >= TEMP_C.highest) setHeading(-1);
    if (next <= TEMP_C.lowest) setHeading(1);
    onStrip({ ...strip, temp_c: clamp(next, TEMP_C.lowest, TEMP_C.highest) });
  });

  // A check case's "Set it up": its strip and temperature, the run stopped.
  useCheckSetting("bimetal", (setting) => {
    if (preview || !onStrip) return false;
    setRunning(false);
    onStrip(stripFrom(strip, setting));
    return true;
  });

  const scene = <SceneView strip={shownStrip} shown={shown} />;
  if (preview || !onStrip) return scene;

  const p = (key: string) => t(`experiments.bimetal.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={warmed} />
          <RestartButton
            onClick={() => {
              setRunning(false);
              setWarmed(false);
              setHeading(1);
              onStrip(start);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              onStrip({ ...strip, top: strip.bottom, bottom: strip.top, top_m: strip.bottom_m, bottom_m: strip.top_m })
            }
          >
            {p("swap")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={strip.top === strip.bottom || atBest(strip, shown)}
            onClick={() => onStrip(bestSplit(strip, shown))}
          >
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BimetalChoices strip={strip} onStrip={onStrip} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xs space-y-1">
            <CoilView strip={strip} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bimetal.coil.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BimetalSliders strip={strip} onStrip={onStrip} />
          <BimetalReadout strip={strip} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
