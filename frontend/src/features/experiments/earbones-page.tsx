import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EarbonesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/earbones";
import { EarbonesComputed, EarbonesModel, EarbonesTrick } from "./earbones-sections";
import { EarView, percentText, SWING_S } from "./earbones-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DRUM_MM2,
  figures,
  LEVER,
  PLATE_MM2,
  type Behind,
  type Bones,
  type Ear,
  type EarbonesFigures,
} from "./simulate/earbones";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A quarter of a swing, the bones furthest from their rest: for a reader who asked for reduced motion, and as the preview begins. */
const STILL = SWING_S / 4;
/** From this share on "nearly all" goes in. */
const NEARLY_ALL = 0.995;

const clamp = ([low, high]: readonly [number, number], v: number) => Math.min(high, Math.max(low, v));

/** The ear a check case asks for, over the reader's. */
function earFrom(current: Ear, setting: CheckSetting): Ear {
  const n = (key: "drum_mm2" | "plate_mm2" | "lever") => settingNumber(setting, key, current[key]);
  return {
    drum_mm2: n("drum_mm2"),
    plate_mm2: n("plate_mm2"),
    lever: n("lever"),
    behind: setting.behind === "water" ? "water" : "inner",
    bones: setting.bones === "without" ? "without" : "with",
  };
}

/**
 * Three tiny bones in the ear (`experiments.earbones`): sound on its way from the air into the inner ear, over eardrum and bones or without
 * them, from the browser port (`simulate/earbones.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function EarbonesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.earbones as EarbonesRequest | undefined;
  const [chosen, setChosen] = useState<Ear | null>(null);
  const ear = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="earbones"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.earbones.at.ear")}</p>
          <p>{t("experiments.earbones.at.play")}</p>
        </>
      }
      whatHappens={<EarbonesModel />}
      computed={<EarbonesComputed />}
      sweetSpot={<EarbonesTrick ear={ear} />}
    >
      {defaults.isPending || !ear ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EarbonesPlay ear={ear} onEar={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The bones swinging, for the overview. */
export function EarbonesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.earbones as EarbonesRequest | undefined;
  return start ? <EarbonesLoop start={start} paused={paused} /> : <PreviewPending />;
}

function EarbonesLoop({ start, paused = false }: { start: Ear } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(STILL);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <EarView ear={start} seconds={clock} />;
}

/** The two choices: with or without the bones, and what lies behind the oval window. */
function EarbonesChoices({ ear, onChange }: { ear: Ear; onChange: (next: Partial<Ear>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.earbones.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("bones")}
        labelPlacement="above"
        size="sm"
        value={ear.bones}
        onChange={(bones: Bones) => onChange({ bones })}
        options={[
          { value: "with", label: p("with") },
          { value: "without", label: p("without") },
        ]}
      />
      <ToggleGroup
        label={p("behind")}
        labelPlacement="above"
        size="sm"
        value={ear.behind}
        onChange={(behind: Behind) => onChange({ behind })}
        options={[
          { value: "inner", label: p("inner") },
          { value: "water", label: p("water") },
        ]}
      />
    </>
  );
}

/** The sliders; without the bones there is no eardrum and no lever to set. */
function EarbonesSliders({ ear, onChange }: { ear: Ear; onChange: (next: Partial<Ear>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.earbones.play.${key}`);
  return (
    <>
      {ear.bones === "with" && (
        <SliderField
          label={p("drum")}
          unit="mm²"
          value={ear.drum_mm2}
          min={DRUM_MM2[0]}
          max={DRUM_MM2[1]}
          step={0.1}
          digits={1}
          hint={p("drum_hint")}
          onChange={(v) => onChange({ drum_mm2: clamp(DRUM_MM2, v) })}
        />
      )}
      <SliderField
        label={p("plate")}
        unit="mm²"
        value={ear.plate_mm2}
        min={PLATE_MM2[0]}
        max={PLATE_MM2[1]}
        step={0.1}
        digits={1}
        hint={p("plate_hint")}
        onChange={(v) => onChange({ plate_mm2: clamp(PLATE_MM2, v) })}
      />
      {ear.bones === "with" && (
        <SliderField
          label={p("lever")}
          unit=""
          value={ear.lever}
          min={LEVER[0]}
          max={LEVER[1]}
          step={0.1}
          digits={1}
          hint={p("lever_hint")}
          onChange={(v) => onChange({ lever: clamp(LEVER, v) })}
        />
      )}
    </>
  );
}

function tilesOf(p: (key: string) => string, ear: Ear, shown: EarbonesFigures): Tile[] {
  const percent = (share: number) => ({ value: 100 * share, digits: share < 0.00995 ? 2 : 1, unit: "%" });
  const bare: Tile = { key: "bare", label: p("bare_tile"), note: p("bare_note"), ...percent(shown.bare_share) };
  if (ear.bones === "without") return [bare];
  return [
    { key: "ratio", label: p("ratio_tile"), value: shown.ratio, digits: 1 },
    { key: "gain", label: p("gain_tile"), value: shown.gain, digits: 1 },
    { key: "gain_db", label: p("gain_db_tile"), value: shown.gain_db, digits: 1, unit: "dB" },
    { key: "share", label: p("share_tile"), note: p("share_note"), ...percent(shown.share) },
    bare,
    { key: "match", label: p("match_tile"), value: shown.match_mm2, digits: 0, unit: "mm²" },
  ];
}

/** Which sentence holds for this ear: no bones, nearly all goes in, geared too high, or on the way there. */
function caseOf(ear: Ear, shown: EarbonesFigures): "bare" | "match" | "over" | "with" {
  if (ear.bones === "without") return "bare";
  if (shown.share >= NEARLY_ALL) return "match";
  return ear.drum_mm2 > shown.match_mm2 ? "over" : "with";
}

function useStatus(ear: Ear, shown: EarbonesFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.earbones.play.status.${caseOf(ear, shown)}`, {
    share: percentText(shown.share, locale),
    back: percentText(1 - shown.share, locale),
    better: formatNumber(shown.better, shown.better < 9.95 ? 1 : 0, locale),
  });
}

function EarbonesPlay({ ear, onEar }: { ear: Ear; onEar: (next: Ear) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.earbones.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(() => (startsRunning() ? 0 : STILL));
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const shown = figures(ear);
  const status = useStatus(ear, shown);
  const change = (next: Partial<Ear>) => onEar({ ...ear, ...next });

  // A check case's "Set it up": its ear; the swing goes on or stands, as it was.
  useCheckSetting("earbones", (setting) => {
    onEar(earFrom(ear, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <EarbonesChoices ear={ear} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <EarView ear={ear} seconds={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <EarbonesSliders ear={ear} onChange={change} />
          <Figures tiles={tilesOf(p, ear, shown)} />
        </div>
      </div>
    </WidgetCard>
  );
}
