import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SmokefilterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/smokefilter";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  GRAIN_UM,
  KILOVOLTS,
  PLATES_M,
  SPEED_M_S,
  type Setup,
  type SmokefilterFigures,
} from "./simulate/smokefilter";
import { SmokefilterComputed, SmokefilterModel, SmokefilterTrick } from "./smokefilter-sections";
import { CROSSING_S, LaneChart, LaneView } from "./smokefilter-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview throws the switch again and again, seconds on and seconds off, and begins with the lane half cleared. */
const PREVIEW = { from: 3, on: 9, off: 7 } as const;
/** Long since the switch was thrown: the lane and the sky are as they stay. */
const SETTLED = 60;

const within = (low: number, high: number, v: number) => Math.min(high, Math.max(low, v));
const setupOf = ({ on, kilovolts, grain_um, plates_m, speed_m_s }: SmokefilterRequest): Setup => ({
  on,
  kilovolts,
  grain_um,
  plates_m,
  speed_m_s,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "kilovolts" | "grain_um" | "plates_m" | "speed_m_s") => settingNumber(setting, key, current[key]);
  return {
    on: setting.power === "on",
    kilovolts: n("kilovolts"),
    grain_um: n("grain_um"),
    plates_m: n("plates_m"),
    speed_m_s: n("speed_m_s"),
  };
}

/**
 * The chimney that catches the smoke (`experiments.smokefilter`): wires at high voltage charge the grains of smoke, the field pulls
 * them to earthed plates, and the size decides who gets through, from the browser port (`simulate/smokefilter.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SmokefilterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.smokefilter as SmokefilterRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="smokefilter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.smokefilter.at.lane")}</p>
          <p>{t("experiments.smokefilter.at.play")}</p>
        </>
      }
      whatHappens={<SmokefilterModel />}
      computed={<SmokefilterComputed />}
      sweetSpot={<SmokefilterTrick start={start && setupOf(start)} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SmokefilterPlay start={setupOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The switch thrown on and off, again and again, for the overview. */
export function SmokefilterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.smokefilter as SmokefilterRequest | undefined;
  return start ? <SmokefilterPlay start={setupOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what goes up the chimney, and why where nothing is caught. */
function useStatus(shown: SmokefilterFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.smokefilter.play.status.${key}`, o);
  const one = (v: number) => formatNumber(v, 1, locale);
  if (shown.state === "off") return s("off");
  if (shown.state === "weak") return s("weak", { kv: one(shown.onset_kv) });
  if (shown.state === "sparks") return s("sparks", { kv: one(shown.spark_kv) });
  const out = Math.round(1000 * shown.escaped) / 10;
  if (100 * shown.escaped < 0.1) return s("clean");
  return s("works", { caught: one(100 - out), escaped: one(out) });
}

function tilesOf(p: (key: string) => string, shown: SmokefilterFigures): Tile[] {
  const works = shown.state === "works";
  const note = works ? undefined : p("no_ions");
  return [
    { key: "escaped", label: p("escaped_tile"), value: 100 * shown.escaped, digits: 1, unit: "%" },
    { key: "charges", label: p("charges_tile"), value: works ? shown.charges : null, digits: 0, note },
    { key: "drift", label: p("drift_tile"), value: works ? shown.drift_cm_s : null, digits: 1, unit: "cm/s", note },
    { key: "seconds", label: p("seconds_tile"), value: shown.seconds, digits: 1, unit: "s" },
    { key: "worst", label: p("worst_tile"), value: shown.worst_um, digits: 2, unit: "µm", note },
    {
      key: "worst_escaped",
      label: p("worst_escaped_tile"),
      value: shown.worst_escaped === null ? null : 100 * shown.worst_escaped,
      digits: 1,
      unit: "%",
      note,
    },
  ];
}

/** The grains, the voltage, the plates and the gas, what comes of it in words, and the figures. */
function SmokefilterControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: SmokefilterFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.smokefilter.play.${key}`);
  const status = useStatus(shown);
  return (
    <>
      <SliderField
        label={p("grain")}
        unit="µm"
        value={setup.grain_um}
        min={GRAIN_UM[0]}
        max={GRAIN_UM[1]}
        step={0.01}
        digits={2}
        log
        hint={p("grain_hint")}
        onChange={(v) => onSetup({ ...setup, grain_um: within(...GRAIN_UM, v) })}
      />
      <SliderField
        label={p("voltage")}
        unit="kV"
        value={setup.kilovolts}
        min={KILOVOLTS[0]}
        max={KILOVOLTS[1]}
        step={1}
        digits={0}
        hint={p("voltage_hint")}
        onChange={(v) => onSetup({ ...setup, kilovolts: within(...KILOVOLTS, Math.round(v)) })}
      />
      <SliderField
        label={p("plates")}
        unit="m"
        value={setup.plates_m}
        min={PLATES_M[0]}
        max={PLATES_M[1]}
        step={1}
        digits={0}
        hint={p("plates_hint")}
        onChange={(v) => onSetup({ ...setup, plates_m: within(...PLATES_M, Math.round(v)) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.1}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ ...setup, speed_m_s: within(...SPEED_M_S, v) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures tiles={tilesOf(p, shown)} />
    </>
  );
}

function SmokefilterPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  // The seconds the smoke has been drawn moving, and those since the switch was thrown.
  const [time, setTime] = useState(() => ({ clock: preview ? PREVIEW.from : 0, since: SETTLED }));

  useFrameLoop(running, (dt) => setTime(({ clock, since }) => ({ clock: clock + dt, since: since + dt })));

  // A check case's "Set it up": its lane, as it stands when the smoke has long been through.
  useCheckSetting("smokefilter", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setTime(({ clock }) => ({ clock, since: SETTLED }));
    return true;
  });

  if (preview) {
    const at = time.clock % (PREVIEW.on + PREVIEW.off);
    const on = at < PREVIEW.on;
    const since = on ? at : at - PREVIEW.on;
    return <LaneView setup={{ ...setup, on }} clock={time.clock} crossings={since / CROSSING_S} />;
  }

  const throwSwitch = (on: boolean) => {
    if (on === setup.on) return;
    setSetup({ ...setup, on });
    // For a reader who asked for reduced motion the lane goes straight to how it stays.
    const moves = startsRunning();
    setTime(({ clock }) => ({ clock, since: moves ? 0 : SETTLED }));
    if (moves) setRunning(true);
  };
  const p = (key: string) => t(`experiments.smokefilter.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={time.clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("power")}
            labelPlacement="above"
            size="sm"
            value={setup.on ? "on" : "off"}
            onChange={(value: "on" | "off") => throwSwitch(value === "on")}
            options={[
              { value: "off", label: p("power_off") },
              { value: "on", label: p("power_on") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <LaneView setup={setup} clock={time.clock} crossings={time.since / CROSSING_S} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LaneChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.smokefilter.chart.left_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SmokefilterControls setup={setup} shown={figures(setup)} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
