import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { InductionhobRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/inductionhob";
import { ExhibitFrame } from "./exhibit-frame";
import { InductionhobComputed, InductionhobModel, InductionhobTrick } from "./inductionhob-sections";
import { CurrentChart, SceneView } from "./inductionhob-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BOIL_C,
  COLD_C,
  figures,
  METALS,
  WATER_J_KG_K,
  WATER_KG,
  type InductionhobFigures,
  type Metal,
  type Setup,
} from "./simulate/inductionhob";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the bottom's thickness in mm, its height above the coil in mm, the frequency in kHz, the power. */
const THICKNESS = { lowest: 0.005, highest: 10 } as const;
const GAP = { lowest: 4, highest: 60 } as const;
const KHZ = { lowest: 20, highest: 100 } as const;
const ASKED = { lowest: 200, highest: 2000 } as const;
/** Household foil, mm. */
const FOIL_MM = 0.016;
const METAL_NAMES = Object.keys(METALS) as Metal[];
/** Seconds at the hob in a second here; the preview's round, seconds here. */
const FASTER = 30;
const PREVIEW_S = 9;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The litre of water: how warm it is, how long the hob has been on, and the clock its bubbles run by. */
interface Water {
  celsius: number;
  seconds: number;
  clock: number;
}
const FRESH: Water = { celsius: COLD_C, seconds: 0, clock: 0 };

/** The water `dt` seconds on, with the pan's heat in it; at boiling the count of the time stops. */
function heated(water: Water, watts: number, dt: number): Water {
  const clock = water.clock + dt;
  if (water.celsius >= BOIL_C) return { ...water, clock };
  const left = ((BOIL_C - water.celsius) * WATER_KG * WATER_J_KG_K) / watts;
  const on = Math.min(left, dt * FASTER);
  const celsius = on === left ? BOIL_C : water.celsius + (watts * on) / (WATER_KG * WATER_J_KG_K);
  return { celsius, seconds: water.seconds + on, clock };
}

const setupOf = (start: InductionhobRequest): Setup => ({
  metal: start.metal,
  thickness_mm: start.thickness_mm,
  gap_mm: start.gap_mm,
  khz: start.khz,
  asked_w: start.asked_w,
});

/** The hob and pan a check case asks for, over the reader's own. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "metal">) => settingNumber(setting, key, current[key]);
  return {
    metal: METAL_NAMES.find((name) => name === setting.metal) ?? current.metal,
    thickness_mm: n("thickness_mm"),
    gap_mm: n("gap_mm"),
    khz: n("khz"),
    asked_w: n("asked_w"),
  };
}

/**
 * The hob that stays cold (`experiments.inductionhob`): a coil under a glass plate that heats the pan
 * above it and not the glass, steel far better than aluminium, from the browser port
 * (`simulate/inductionhob.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function InductionhobPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.inductionhob as InductionhobRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="inductionhob"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.inductionhob.at.hob")}</p>
          <p>{t("experiments.inductionhob.at.play")}</p>
        </>
      }
      whatHappens={<InductionhobModel />}
      computed={<InductionhobComputed />}
      sweetSpot={<InductionhobTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InductionhobPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The steel pan bringing its water to the boil, again and again, for the overview. */
export function InductionhobPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.inductionhob as InductionhobRequest | undefined;
  return sent ? <HeatingPreview setup={setupOf(sent)} paused={paused} /> : <PreviewPending />;
}

function HeatingPreview({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [water, setWater] = useState(FRESH);
  const shown = figures(setup);
  useFrameLoop(running, (dt) => setWater((w) => (w.clock >= PREVIEW_S ? FRESH : heated(w, shown.pan_w, dt))));
  return <SceneView setup={setup} shown={shown} {...water} />;
}

/** Which sentence says what the hob does with this pan. */
function stateOf(shown: InductionhobFigures): string {
  if (!shown.limited) return "reached";
  return shown.pan_w > shown.coil_w ? "limited" : "losing";
}

/** The bottom's thickness, the pan's height, the frequency and the power asked for. */
function HobSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.inductionhob.play.${key}`);
  return (
    <>
      <SliderField
        label={p("thickness")}
        unit="mm"
        value={setup.thickness_mm}
        min={THICKNESS.lowest}
        max={THICKNESS.highest}
        step={0.001}
        digits={3}
        log
        marks={[FOIL_MM, 3]}
        hint={p("thickness_hint")}
        onChange={(v) => onSetup({ ...setup, thickness_mm: clamp(v, THICKNESS.lowest, THICKNESS.highest) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={setup.gap_mm}
        min={GAP.lowest}
        max={GAP.highest}
        step={1}
        digits={0}
        marks={[5]}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ ...setup, gap_mm: clamp(v, GAP.lowest, GAP.highest) })}
      />
      <SliderField
        label={p("asked")}
        unit="W"
        value={setup.asked_w}
        min={ASKED.lowest}
        max={ASKED.highest}
        step={50}
        digits={0}
        marks={[1800]}
        hint={p("asked_hint")}
        onChange={(v) => onSetup({ ...setup, asked_w: clamp(v, ASKED.lowest, ASKED.highest) })}
      />
      <SliderField
        label={p("khz")}
        unit="kHz"
        value={setup.khz}
        min={KHZ.lowest}
        max={KHZ.highest}
        step={1}
        digits={0}
        marks={[24]}
        hint={p("khz_hint")}
        onChange={(v) => onSetup({ ...setup, khz: clamp(v, KHZ.lowest, KHZ.highest) })}
      />
    </>
  );
}

/** What the hob does in words, and its figures. */
function HobReadout({ shown, boiling }: { shown: InductionhobFigures; boiling: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.inductionhob.play.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const words = p(`status.${stateOf(shown)}`, {
    amps: n(shown.coil_a, 1),
    pan: n(shown.pan_w),
    coil: n(shown.coil_w),
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {boiling ? `${words} ${p("status.boils")}` : words}
      </p>
      <Figures
        tiles={[
          { key: "pan", label: p("pan_tile"), value: shown.pan_w, digits: 0, unit: "W" },
          { key: "coil", label: p("coil_tile"), value: shown.coil_w, digits: 0, unit: "W" },
          { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
          {
            key: "amps",
            label: p("amps_tile"),
            value: shown.coil_a,
            digits: 1,
            unit: "A",
            note: shown.limited ? p("most") : undefined,
          },
          { key: "skin", label: p("skin_tile"), value: shown.skin_mm, digits: 2, unit: "mm" },
          { key: "sheet", label: p("sheet_tile"), value: shown.sheet_mohm, digits: 3, unit: "mΩ" },
          { key: "ohm", label: p("ohm_tile"), value: shown.pan_ohm, digits: 3, unit: "Ω" },
          {
            key: "boil",
            label: p("boil_tile"),
            value: shown.boil_s / 60,
            digits: 1,
            unit: "min",
            note: p("boil_note"),
          },
        ]}
      />
    </>
  );
}

function InductionhobPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const [water, setWater] = useState(FRESH);
  const { running, setRunning } = useRunning({});
  const shown = figures(setup);
  useFrameLoop(running, (dt) => setWater((w) => heated(w, shown.pan_w, dt)));

  /** Another pan, with a fresh litre of cold water. */
  const change = (next: Setup) => {
    setWater(FRESH);
    setSetup(next);
  };

  // A check case's "Set it up": its pan and hob, the water cold.
  useCheckSetting("inductionhob", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.inductionhob.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={water.clock > 0} />
          <RestartButton onClick={() => setWater(FRESH)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("metal")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.metal}
            onChange={(metal: Metal) => change({ ...setup, metal })}
            options={METAL_NAMES.map((metal) => ({ value: metal, label: p(`metals.${metal}`) }))}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...setup, metal: "aluminium", thickness_mm: FOIL_MM })}
          >
            {p("foil")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} {...water} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurrentChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.inductionhob.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HobSliders setup={setup} onSetup={change} />
          <HobReadout shown={shown} boiling={water.celsius >= BOIL_C} />
        </div>
      </div>
    </WidgetCard>
  );
}
