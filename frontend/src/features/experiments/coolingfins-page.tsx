import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoolingfinsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/coolingfins";
import { CoolingfinsComputed, CoolingfinsModel, CoolingfinsTrick } from "./coolingfins-sections";
import { CombView, FinsChart, ofAir } from "./coolingfins-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  bestFins,
  curve,
  fanPa,
  figures,
  FINS,
  HEIGHT_MM,
  POWER_W,
  THICK_MM,
  WINDS,
  type CoolingfinsFigures,
  type Setup,
} from "./simulate/coolingfins";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A comb this near to the coolest, as a share of its warmth, counts as good. */
const NEAR = 1.05;
/** The preview's combs, each so many seconds. */
const PREVIEW_FINS = [4, 8, 14, 20, 30, 40] as const;
const PREVIEW_S = 1.6;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "fins" | "height_mm" | "thick_mm" | "power_w") => settingNumber(setting, key, current[key]);
  return {
    fins: Math.round(n("fins")),
    height_mm: n("height_mm"),
    thick_mm: n("thick_mm"),
    power_w: n("power_w"),
    wind: WINDS.find((wind) => wind === setting.wind) ?? current.wind,
  };
}

/**
 * Fins cool the processor (`experiments.coolingfins`): a comb of aluminium plates on a chip and the fan that blows through it, from the browser
 * port (`simulate/coolingfins.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CoolingfinsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coolingfins as CoolingfinsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="coolingfins"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coolingfins.at.chip")}</p>
          <p>{t("experiments.coolingfins.at.page")}</p>
        </>
      }
      whatHappens={<CoolingfinsModel />}
      computed={<CoolingfinsComputed />}
      sweetSpot={<CoolingfinsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CoolingfinsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Combs with ever more fins, one after the other, for the overview. */
export function CoolingfinsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coolingfins as CoolingfinsRequest | undefined;
  return start ? <CoolingfinsLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CoolingfinsLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  const [metres, setMetres] = useState(0);
  const fins = PREVIEW_FINS[Math.floor(seconds / PREVIEW_S) % PREVIEW_FINS.length];
  const setup = useMemo(() => ({ ...start, fins }), [start, fins]);
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => {
    setSeconds((s) => s + dt);
    setMetres((m) => m + dt * shown.speed_m_s);
  });
  return <CombView setup={setup} shown={shown} metres={metres} />;
}

/** Which of the page's sentences fits the comb. */
function phaseOf(setup: Setup, shown: CoolingfinsFigures, fan: readonly number[]): string {
  if (setup.wind === "steady") return shown.drop_pa > fanPa(0) ? "steady_strong" : "steady";
  if (shown.warmer_k <= NEAR * Math.min(...fan)) return "good";
  return setup.fins < bestFins(fan) ? "few" : "many";
}

function useStatus(setup: Setup, shown: CoolingfinsFigures, fan: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const values: Record<string, string> = {
    fins: n(setup.fins),
    plate: n(shown.plate_c),
    gap: n(shown.gap_mm, 2),
    flow: ofAir(shown.flow_l_s, locale),
    drop: n(shown.drop_pa, 1),
    most: n(fanPa(0), 1),
  };
  return t(`experiments.coolingfins.play.status.${phaseOf(setup, shown, fan)}`, values);
}

/** The sliders: each one's bounds are the engine's. */
const SLIDERS = [
  { key: "fins", unit: "", ends: FINS, step: 1, digits: 0, hint: false },
  { key: "height_mm", unit: "mm", ends: HEIGHT_MM, step: 1, digits: 0, hint: false },
  { key: "thick_mm", unit: "mm", ends: THICK_MM, step: 0.1, digits: 1, hint: false },
  { key: "power_w", unit: "W", ends: POWER_W, step: 5, digits: 0, hint: true },
] as const;

function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coolingfins.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ key, unit, ends, step, digits, hint }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[key]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={hint ? p(`${key}_hint`) : undefined}
          onChange={(v) => onChange({ [key]: key === "fins" ? Math.round(clamp(v, ends)) : clamp(v, ends) })}
        />
      ))}
    </>
  );
}

/** What stands behind the plate's temperature. */
function CoolingfinsTiles({ shown }: { shown: CoolingfinsFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.coolingfins.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "plates", label: w("plates"), value: shown.plates, digits: 0, unit: "×" },
        { key: "bare", label: w("bare"), value: shown.bare_w, digits: 1, unit: "W" },
        { key: "gap", label: w("gap"), value: shown.gap_mm, digits: 2, unit: "mm" },
        { key: "drop", label: w("drop"), value: shown.drop_pa, digits: 1, unit: "Pa" },
        { key: "tip", label: w("tip"), value: shown.tip_c, digits: 0, unit: "°C" },
        { key: "efficiency", label: w("efficiency"), value: 100 * shown.efficiency, digits: 0, unit: "%" },
      ]}
    />
  );
}

function CoolingfinsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState(start);
  const [metres, setMetres] = useState(0);
  // The air moves every frame; the figures and both curves change only with a slider.
  const shown = useMemo(() => figures(setup), [setup]);
  const [fan, steady] = useMemo(() => WINDS.map((wind) => curve({ ...setup, wind })), [setup]);
  const status = useStatus(setup, shown, fan);

  useFrameLoop(running, (dt) => setMetres((m) => m + dt * shown.speed_m_s));

  const change = (next: Partial<Setup>) => setSetup((current) => ({ ...current, ...next }));

  // A check case's "Set it up": its comb, heat and wind.
  useCheckSetting("coolingfins", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.coolingfins.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={metres > 0} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {WINDS.map((wind) => (
            <Button
              key={wind}
              variant={setup.wind === wind ? "default" : "secondary"}
              size="sm"
              aria-pressed={setup.wind === wind}
              onClick={() => change({ wind })}
            >
              {p(`winds.${wind}`)}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <CombView setup={setup} shown={shown} metres={metres} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <FinsChart setup={setup} shown={shown} fan={fan} steady={steady} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Controls setup={setup} onChange={change} />
          <CoolingfinsTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
