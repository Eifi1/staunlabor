import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { ElectroplatingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/electroplating";
import { ElectroplatingComputed, ElectroplatingModel, ElectroplatingTrick } from "./electroplating-sections";
import { BathView, IONS, LayerView } from "./electroplating-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MOST_MIN, type Bath, type ElectroplatingFigures, type Metal } from "./simulate/electroplating";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.electroplating.play.status",
  widest: {
    coat: { um: "0.0000", deep: "000'000" },
  },
};

const METAL_KEYS: readonly Metal[] = ["silver", "copper", "gold1", "gold3"];
/** The sliders' ends: the current in A, the spoon's surface in cm². */
const CURRENT = { lowest: 0.1, highest: 2 } as const;
const AREA = { lowest: 20, highest: 300 } as const;
/** Two minutes of the bath in a second; the preview starts after half an hour. */
const MINUTES_PER_S = 2;
const PREVIEW_START_MIN = 30;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const bathOf = ({ metal, current_a, area_cm2 }: ElectroplatingRequest): Bath => ({ metal, current_a, area_cm2 });

/** The bath a check case asks for, over the reader's. */
function bathFrom(current: Bath, setting: CheckSetting): Bath {
  return {
    metal: METAL_KEYS.find((metal) => metal === setting.metal) ?? current.metal,
    current_a: settingNumber(setting, "current_a", current.current_a),
    area_cm2: settingNumber(setting, "area_cm2", current.area_cm2),
  };
}

/**
 * A breath of silver (`experiments.electroplating`): a current lays metal on a spoon, atom by atom, from the browser port
 * (`simulate/electroplating.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ElectroplatingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.electroplating as ElectroplatingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="electroplating"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electroplating.at.bath")}</p>
          <p>{t("experiments.electroplating.at.ions")}</p>
          <p>{t("experiments.electroplating.at.play")}</p>
        </>
      }
      whatHappens={<ElectroplatingModel />}
      computed={<ElectroplatingComputed />}
      sweetSpot={<ElectroplatingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElectroplatingPlay start={bathOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The coat growing on the spoon, again and again, for the overview. */
export function ElectroplatingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electroplating as ElectroplatingRequest | undefined;
  return start ? <ElectroplatingPlay start={bathOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The three sliders, how thick the coat is in words, and the figures, beside the views. */
function ElectroplatingControls({
  bath,
  onBath,
  minutes,
  onMinutes,
  shown,
}: {
  bath: Bath;
  onBath: (b: Bath) => void;
  minutes: number;
  onMinutes: (m: number) => void;
  shown: ElectroplatingFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.electroplating.play.${key}`, o);
  const coat = p("status.coat", {
    um: formatSig(shown.layer_um, locale, 3),
    deep: formatSig(shown.atoms_deep, locale, 2),
  });
  const called = p(`status.${shown.grade}`);
  return (
    <>
      <SliderField
        label={p("minutes")}
        unit="min"
        value={minutes}
        min={0}
        max={MOST_MIN}
        step={0.1}
        digits={1}
        hint={p("minutes_hint")}
        onChange={(v) => onMinutes(clamp(v, 0, MOST_MIN))}
      />
      <SliderField
        label={p("current")}
        unit="A"
        value={bath.current_a}
        min={CURRENT.lowest}
        max={CURRENT.highest}
        step={0.05}
        digits={2}
        marks={[1]}
        hint={p("current_hint")}
        onChange={(v) => onBath({ ...bath, current_a: clamp(v, CURRENT.lowest, CURRENT.highest) })}
      />
      <SliderField
        label={p("area")}
        unit="cm²"
        value={bath.area_cm2}
        min={AREA.lowest}
        max={AREA.highest}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("area_hint")}
        onChange={(v) => onBath({ ...bath, area_cm2: clamp(v, AREA.lowest, AREA.highest) })}
      />
      <StatusLine room={ROOM}>{shown.grade === "none" ? called : `${coat} ${called}`}</StatusLine>
      <Figures
        tiles={[
          { key: "mass", label: p("mass_tile"), value: shown.mass_mg, digits: 0, unit: "mg", note: p("mass_note") },
          { key: "rate", label: p("rate_tile"), value: shown.mg_per_min, digits: 1, unit: "mg/min" },
          { key: "layer", label: p("layer_tile"), value: shown.layer_um, digits: 2, unit: "µm" },
          { key: "each", label: p("each_tile"), value: shown.min_per_um, digits: 2, unit: "min" },
          { key: "electrons", label: p("electrons_tile"), value: shown.electrons / 1e21, digits: 2, unit: "· 10²¹" },
          { key: "atoms", label: p("atoms_tile"), value: shown.atoms / 1e21, digits: 2, unit: "· 10²¹" },
          {
            key: "middle",
            label: p("middle_tile"),
            value: shown.middle_um,
            digits: 2,
            unit: "µm",
            note: p("middle_note"),
          },
        ]}
      />
    </>
  );
}

function ElectroplatingPlay({ start, preview = false, paused = false }: { start: Bath } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [bath, setBath] = useState(start);
  const [minutes, setMinutes] = useState(preview ? PREVIEW_START_MIN : 0);
  const shown = figures(bath, minutes);
  const over = minutes >= MOST_MIN;

  useFrameLoop(running, (dt) => {
    const next = minutes + dt * MINUTES_PER_S;
    // The preview begins anew; the page stops at the end of the hour.
    setMinutes(next < MOST_MIN ? next : preview ? 0 : MOST_MIN);
    if (!preview && next >= MOST_MIN) setRunning(false);
  });

  // A check case's "Set it up": its bath, stopped at the case's minute.
  useCheckSetting("electroplating", (setting) => {
    if (preview) return false;
    setBath(bathFrom(bath, setting));
    setMinutes(clamp(settingNumber(setting, "minutes", MOST_MIN), 0, MOST_MIN));
    setRunning(false);
    return true;
  });

  const scene = <BathView bath={bath} shown={shown} minutes={minutes} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.electroplating.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The hour is over: a new one begins.
              if (on && over) setMinutes(0);
              setRunning(on);
            }}
            started={minutes > 0}
          />
          <RestartButton onClick={() => setMinutes(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("metal")}
            labelPlacement="above"
            size="sm"
            value={bath.metal}
            onChange={(v: string) => setBath({ ...bath, metal: METAL_KEYS.find((m) => m === v) ?? bath.metal })}
            options={METAL_KEYS.map((m) => ({ value: m, label: `${p(`metals.${m}`)} ${IONS[m]}` }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LayerView metal={bath.metal} layerUm={shown.layer_um} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.electroplating.layer_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ElectroplatingControls
            bath={bath}
            onBath={setBath}
            minutes={minutes}
            onMinutes={(m) => {
              setRunning(false);
              setMinutes(m);
            }}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
