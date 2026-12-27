import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { UraniumpelletRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/uraniumpellet";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BURNUP_GWD_T,
  COAL_MJ_KG,
  DIAMETER_MM,
  figures,
  LENGTH_MM,
  type Setup,
  type UraniumpelletFigures,
} from "./simulate/uraniumpellet";
import { SIDE } from "./stage";
import { UraniumpelletComputed, UraniumpelletModel, UraniumpelletTrick } from "./uraniumpellet-sections";
import { AtomsView, HeapView } from "./uraniumpellet-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.uraniumpellet",
  widest: {
    "view.coal": { coal: "00.0" },
    "play.status.running": { heat: "00.0", coal: "000" },
  },
};

/** The pellet's years in the reactor take so many of the reader's seconds. */
const YEARS_S = 8;
/** The preview starts so far along, and rests at the full heap for this share more. */
const PREVIEW = { from: 0.9, until: 1.5 } as const;
/** A pellet of ten grams, and lignite in place of good coal. */
const TEN_GRAMS = { diameter_mm: 9.8, length_mm: 12.7 } as const;
const LIGNITE = { coal_mj_kg: 15 } as const;
const TONNE_KG = 1000;

/** The setup with `share` of its burn-up behind it. */
const soFar = (setup: Setup, share: number): Setup => ({
  ...setup,
  burnup_gwd_t: setup.burnup_gwd_t * Math.min(1, share),
});

/**
 * A pellet against a heap of coal (`experiments.uraniumpellet`): the heat a fuel pellet gives in a reactor and the coal that gives as
 * much, from the browser port (`simulate/uraniumpellet.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function UraniumpelletPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.uraniumpellet as UraniumpelletRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="uraniumpellet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.uraniumpellet.at.pellet")}</p>
          <p>{t("experiments.uraniumpellet.at.page")}</p>
        </>
      }
      whatHappens={<UraniumpelletModel />}
      computed={<UraniumpelletComputed />}
      sweetSpot={<UraniumpelletTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <UraniumpelletPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The heap growing again and again, for the overview. */
export function UraniumpelletPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.uraniumpellet as UraniumpelletRequest | undefined;
  return start ? <UraniumpelletLoop start={start} paused={paused} /> : <PreviewPending />;
}

function UraniumpelletLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [share, setShare] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setShare((was) => (was >= PREVIEW.until ? 0 : was + dt / YEARS_S)));
  return <HeapView setup={start} now={figures(soFar(start, share))} share={Math.min(1, share)} />;
}

/** How far the pellet is burnt up, its size, and the coal. */
function UraniumpelletSliders({ setup, onChange }: { setup: Setup; onChange: (part: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.uraniumpellet.play.${key}`);
  const sliders = [
    { key: "burnup_gwd_t", ends: [1, BURNUP_GWD_T[1]], unit: "GWd/t", step: 1, digits: 0 },
    { key: "diameter_mm", ends: DIAMETER_MM, unit: "mm", step: 0.1, digits: 1 },
    { key: "length_mm", ends: LENGTH_MM, unit: "mm", step: 0.1, digits: 1 },
    { key: "coal_mj_kg", ends: COAL_MJ_KG, unit: "MJ/kg", step: 0.1, digits: 1 },
  ] as const;
  return sliders.map(({ key, ends: [low, high], unit, step, digits }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit={unit}
      value={setup[key]}
      min={low}
      max={high}
      step={step}
      digits={digits}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: Math.min(high, Math.max(low, v)) })}
    />
  ));
}

function UraniumpelletTiles({ whole }: { whole: UraniumpelletFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.uraniumpellet.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "uranium", label: p("uranium"), value: whole.uranium_g, digits: 1, unit: "g" },
        { key: "heat", label: p("heat"), value: whole.heat_gj, digits: 1, unit: "GJ" },
        { key: "coal", label: p("coal"), value: whole.coal_kg, digits: 0, unit: "kg" },
        { key: "times", label: p("times"), value: Number(whole.pellet_times.toPrecision(3)), digits: 0, unit: "×" },
        { key: "household", label: p("household"), value: whole.household_pellets, digits: 1 },
        { key: "household_coal", label: p("household_coal"), value: whole.household_coal_kg, digits: 0, unit: "kg" },
      ]}
    />
  );
}

/** The heat so far while it runs, the whole of it at rest; and whether it comes to a tonne of coal. */
function Verdict({ now, whole, share }: { now: UraniumpelletFigures; whole: UraniumpelletFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.uraniumpellet.play.${key}`, values);
  const place = share <= 0 ? "fresh" : share < 1 ? "running" : "done";
  const missing = TONNE_KG - Math.round(whole.coal_kg);
  return (
    <div className="space-y-2 text-sm">
      <StatusLine room={ROOM} className="font-medium text-primary">
        {p(`status.${place}`, {
          heat: formatNumber(now.heat_gj, 1, locale),
          coal: formatNumber(now.coal_kg, 0, locale),
        })}
      </StatusLine>
      <p>{missing > 0 ? p("tonne.missing", { coal: formatNumber(missing, 0, locale) }) : p("tonne.reached")}</p>
    </div>
  );
}

function UraniumpelletPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.uraniumpellet.play.${key}`, values);
  const [setup, setSetup] = useState<Setup>(start);
  // The whole heap stands there as the page opens; a run begins with a fresh pellet.
  const [share, setShare] = useState(1);
  const { running, setRunning } = useRunning({ initially: false });
  const whole = useMemo(() => figures(setup), [setup]);
  const now = share >= 1 ? whole : figures(soFar(setup, share));

  useFrameLoop(running, (dt) => {
    const next = share + dt / YEARS_S;
    setShare(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  const change = (part: Partial<Setup>) => setSetup((was) => ({ ...was, ...part }));
  const run = (on: boolean) => {
    if (on && share >= 1) setShare(0);
    setRunning(on);
  };

  // A check case's "Set it up": its pellet, its burn-up and its coal, the heap whole.
  useCheckSetting("uraniumpellet", (setting) => {
    const at = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setRunning(false);
    setShare(1);
    setSetup({
      diameter_mm: at("diameter_mm"),
      length_mm: at("length_mm"),
      burnup_gwd_t: at("burnup_gwd_t"),
      coal_mj_kg: at("coal_mj_kg"),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={share > 0 && share < 1} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => change(TEN_GRAMS)}>
            {p("ten_grams")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => change(LIGNITE)}>
            {p("lignite")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-4`}>
          <figure className="space-y-2">
            <HeapView setup={setup} now={now} share={share} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <AtomsView split={now.split} />
            <figcaption className="text-center text-caption text-muted">
              {p("atoms_caption", { split: formatNumber(Math.round(1000 * now.split), 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Verdict now={now} whole={whole} share={share} />
          <div className="space-y-4">
            <UraniumpelletSliders setup={setup} onChange={change} />
          </div>
          <UraniumpelletTiles whole={whole} />
        </div>
      </div>
    </WidgetCard>
  );
}
