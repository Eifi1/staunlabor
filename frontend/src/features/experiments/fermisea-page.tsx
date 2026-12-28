import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FermiseaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fermisea";
import { ExhibitFrame } from "./exhibit-frame";
import { FermiseaComputed, FermiseaModel, FermiseaTrick } from "./fermisea-sections";
import { EdgeChart, SeaView } from "./fermisea-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DENSITY_M3,
  figures,
  levelsEv,
  speedKmS,
  type Metal,
  type Rule,
  type SeaFigures,
  type Setup,
} from "./simulate/fermisea";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const METALS = Object.keys(DENSITY_M3) as Metal[];
const RULES: readonly Rule[] = ["exclusion", "none"];
/** The slider's ends, K. */
const KELVIN = { lowest: 0, highest: 900 } as const;
/** How much of the electrons' time passes in a second of ours, fs. */
const FS_PER_S = 2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The metal a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    metal: METALS.find((metal) => metal === setting.metal) ?? current.metal,
    rule: RULES.find((rule) => rule === setting.rule) ?? current.rule,
    temperature_k: settingNumber(setting, "temperature_k", current.temperature_k),
  };
}

/** What the electrons do at this temperature, with the rule or without it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: SeaFigures,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.fermisea.play.status.${key}`, values);
  const mean = n(shown.mean_km_s, 0);
  const kelvin = n(setup.temperature_k, 0);
  if (setup.rule === "none") return setup.temperature_k === 0 ? say("gas_cold") : say("gas_warm", { kelvin, mean });
  if (setup.temperature_k === 0) return say("sea_cold", { mean, top: n(shown.top_km_s, 0) });
  return say("sea_warm", { kelvin, mean, above: n(1000 * shown.above, 2) });
}

/**
 * The Fermi sea in a metal (`experiments.fermisea`): sixty electrons by their energy and in flight, with Pauli's rule and without it,
 * from the browser port (`simulate/fermisea.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FermiseaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fermisea as FermiseaRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fermisea"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fermisea.at.metal")}</p>
          <p>{t("experiments.fermisea.at.cool")}</p>
        </>
      }
      whatHappens={<FermiseaModel />}
      computed={<FermiseaComputed />}
      sweetSpot={<FermiseaTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FermiseaPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Copper at absolute zero, its electrons in flight, for the overview. */
export function FermiseaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fermisea as FermiseaRequest | undefined;
  return start ? <FermiseaPlay setup={{ ...start, temperature_k: 0 }} preview paused={paused} /> : <PreviewPending />;
}

/** The metal, the rule, the temperature, what the electrons do and the figures, in the column beside the views. */
function FermiseaControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: SeaFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.fermisea.play.${key}`);
  const tiles = [
    { key: "mean", label: p("mean"), value: shown.mean_km_s, digits: 0, unit: "km/s" },
    { key: "heat", label: p("heat"), value: 100 * shown.heat_share, digits: 1, unit: "%" },
  ];
  const seaTiles = [
    { key: "edge", label: p("edge"), value: shown.edge_ev, digits: 2, unit: "eV" },
    { key: "top", label: p("top"), value: shown.top_km_s, digits: 0, unit: "km/s" },
  ];
  return (
    <>
      <ToggleGroup
        label={p("rule")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.rule}
        onChange={(v: Rule) => onSetup({ ...setup, rule: v })}
        options={RULES.map((rule) => ({ value: rule, label: p(`rules.${rule}`) }))}
      />
      <SliderField
        label={p("temperature")}
        hint={p("temperature_hint")}
        unit="K"
        min={KELVIN.lowest}
        max={KELVIN.highest}
        step={10}
        digits={0}
        marks={[300]}
        value={setup.temperature_k}
        onChange={(v) => onSetup({ ...setup, temperature_k: Math.round(clamp(v, KELVIN.lowest, KELVIN.highest)) })}
      />
      <ToggleGroup
        label={p("metal")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.metal}
        onChange={(v: Metal) => onSetup({ ...setup, metal: v })}
        options={METALS.map((metal) => ({ value: metal, label: t(`experiments.fermisea.metals.${metal}`) }))}
      />
      <p role="status" className="min-h-[3lh] text-sm font-medium text-primary">
        {statusOf(t, setup, shown, locale)}
      </p>
      <Figures tiles={setup.rule === "exclusion" ? [...tiles, ...seaTiles] : tiles} />
    </>
  );
}

function FermiseaPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const levels = levelsEv(setup);
  const shown = figures(setup);
  // How far the electrons of every level have flown, nm: added up, so that a change of speed moves none of them.
  const [ways, setWays] = useState<readonly number[]>(() => levels.map(() => 0));

  useFrameLoop(running, (dt) => {
    // 1 km/s is a thousandth of a nanometre in a femtosecond.
    setWays((flown) => flown.map((way, k) => way + (speedKmS(levels[k]) / 1000) * FS_PER_S * dt));
  });

  // A check case's "Set it up": its metal, its temperature and the rule.
  useCheckSetting("fermisea", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SeaView setup={setup} levels={levels} shown={shown} ways={ways} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.fermisea.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => onSetup({ ...setup, temperature_k: 0 })}>
            {p("cool")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EdgeChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fermisea.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FermiseaControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
