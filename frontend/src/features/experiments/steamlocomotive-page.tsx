import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SteamlocomotiveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/steamlocomotive";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BACK_BAR,
  CLEARANCE_PCT,
  CUTOFF_PCT,
  PRESSURE_BAR,
  figures,
  type Setup,
  type SteamlocomotiveFigures,
} from "./simulate/steamlocomotive";
import { SIDE } from "./stage";
import { SteamlocomotiveComputed, SteamlocomotiveModel, SteamlocomotiveTrick } from "./steamlocomotive-sections";
import { CylinderView, DiagramLegend } from "./steamlocomotive-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The crank's pace, degrees a second: a turn in five seconds, slowly enough to see the valve shut. */
const PACE = 72;
/** Where the page opens: the valve just about to shut at the page's own cut-off. */
const OPENS_AT = 60;
/** The buttons' cut-offs, per cent of the stroke; 85 is a locomotive's "full gear". */
const CUTS = { whole: 100, start: 85, run: 30, early: 10 } as const;
type Cut = keyof typeof CUTS;
const CUT_NAMES = Object.keys(CUTS) as Cut[];

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The steam works on after it is shut off (`experiments.steamlocomotive`): a cylinder cut open over its own indicator diagram, from
 * the browser port (`simulate/steamlocomotive.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SteamlocomotivePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.steamlocomotive as SteamlocomotiveRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="steamlocomotive"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.steamlocomotive.at.steam")}</p>
          <p>{t("experiments.steamlocomotive.at.diagram")}</p>
        </>
      }
      whatHappens={<SteamlocomotiveModel />}
      computed={<SteamlocomotiveComputed />}
      sweetSpot={<SteamlocomotiveTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SteamlocomotivePlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The piston going to and fro, for the overview. */
export function SteamlocomotivePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.steamlocomotive as SteamlocomotiveRequest | undefined;
  return start ? <SteamlocomotiveLoop start={start} paused={paused} /> : <PreviewPending />;
}

function SteamlocomotiveLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [turned, setTurned] = useState(OPENS_AT);
  useFrameLoop(running, (dt) => setTurned((angle) => (angle + PACE * dt) % 360));
  return <CylinderView setup={start} turned={turned} />;
}

/** What this cut-off does, in a sentence that only the reader's hand changes. */
function useStatus(setup: Setup, shown: SteamlocomotiveFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const number = (value: number, digits: number) => formatNumber(value, digits, locale);
  // By the numbers as they are written, or the line would call 1.20 less than 1.20.
  const over = Number(shown.end_bar.toFixed(2)) < Number(setup.back_bar.toFixed(2));
  const when = setup.cutoff_pct >= CUTOFF_PCT[1] ? "whole" : over ? "over" : "early";
  const values: Record<string, string> = {
    cutoff: number(setup.cutoff_pct, 0),
    share: number(shown.expansion_pct, 0),
    steam: number(shown.steam_kg_kwh, 1),
    full: number(shown.full_kg_kwh, 1),
    end: number(shown.end_bar, when === "over" ? 2 : 1),
    back: number(setup.back_bar, 2),
  };
  return t(`experiments.steamlocomotive.play.status.${when}`, values);
}

/** When the valve shuts, the steam, the engine, what comes of it and the figures, in the column beside the view. */
function SteamlocomotiveControls({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steamlocomotive.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const sliders = [
    { key: "cutoff", name: "cutoff_pct", unit: "%", ends: CUTOFF_PCT, step: 1, digits: 0 },
    { key: "pressure", name: "pressure_bar", unit: "bar", ends: PRESSURE_BAR, step: 0.1, digits: 1 },
    { key: "clearance", name: "clearance_pct", unit: "%", ends: CLEARANCE_PCT, step: 1, digits: 0 },
    { key: "back", name: "back_bar", unit: "bar", ends: BACK_BAR, step: 0.05, digits: 2 },
  ] as const;
  return (
    <>
      {sliders.map(({ key, name, unit, ends, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit={unit}
          value={setup[name]}
          min={ends[0]}
          max={ends[1]}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          onChange={(v) => onChange({ ...setup, [name]: clamp(v, ends) })}
        />
      ))}
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <p role="status" className="min-h-[4lh] text-sm font-medium text-primary md:min-h-[2lh] 2xl:min-h-[4lh]">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "rate", label: p("rate"), value: shown.steam_kg_kwh, digits: 1, unit: "kg" },
          { key: "stroke", label: p("stroke"), value: shown.steam_g, digits: 0, unit: "g" },
          { key: "mean", label: p("mean"), value: shown.mean_bar, digits: 1, unit: "bar" },
          { key: "force", label: p("force"), value: shown.force_kn, digits: 0, unit: "kN" },
          { key: "end", label: p("end"), value: shown.end_bar, digits: 1, unit: "bar" },
          { key: "share", label: p("share"), value: shown.expansion_pct, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function SteamlocomotivePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.steamlocomotive.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [turned, setTurned] = useState(OPENS_AT);
  useFrameLoop(running, (dt) => setTurned((angle) => (angle + PACE * dt) % 360));

  // A check case's "Set it up": its engine.
  useCheckSetting("steamlocomotive", (setting) => {
    onSetup({
      cutoff_pct: settingNumber(setting, "cutoff_pct", setup.cutoff_pct),
      pressure_bar: settingNumber(setting, "pressure_bar", setup.pressure_bar),
      clearance_pct: settingNumber(setting, "clearance_pct", setup.clearance_pct),
      back_bar: settingNumber(setting, "back_bar", setup.back_bar),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("cuts_label")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={CUT_NAMES.find((name) => CUTS[name] === setup.cutoff_pct) ?? ""}
            onChange={(chosen: string) => {
              const name = CUT_NAMES.find((cut) => cut === chosen);
              if (name) onSetup({ ...setup, cutoff_pct: CUTS[name] });
            }}
            options={CUT_NAMES.map((name) => ({ value: name, label: p(`cuts.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <CylinderView setup={setup} turned={turned} />
            <DiagramLegend />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A hand on the crank stops the engine, or the next frame would overwrite what is typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("crank")}
              unit="°"
              value={turned}
              min={0}
              max={359}
              step={1}
              digits={0}
              hint={p("crank_hint")}
              onChange={(v) => setTurned(clamp(v, [0, 359]))}
            />
          </div>
          <SteamlocomotiveControls setup={setup} onChange={onSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
