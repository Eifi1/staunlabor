import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { KettlesongRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/kettlesong";
import { ExhibitFrame } from "./exhibit-frame";
import { KettlesongComputed, KettlesongModel, KettlesongTrick } from "./kettlesong-sections";
import { useKettleNoise } from "./kettlesong-sound";
import { LoudnessChart, SceneView, twoDigits } from "./kettlesong-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOILS_C, BUBBLES_MM, figures, POWERS_W, START_C, type KettleFigures, type Setup } from "./simulate/kettlesong";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The screen's seconds run this many times as fast as the kettle's. */
const HASTE = 10;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** How long the preview shows the boiling water before it begins again, s. */
const HOLD_S = 3;
/** Where the preview begins, °C: its bubbles are there before anything moves. */
const PREVIEW_C = 50;
/** This near the loudest temperature counts as there, K: half a step of the water's slider and a hair. */
const NEAR_K = 0.2501;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    power_w: settingNumber(setting, "power_w", current.power_w),
    bubble_mm: settingNumber(setting, "bubble_mm", current.bubble_mm),
    water_c: settingNumber(setting, "water_c", current.water_c),
  };
}

/**
 * Loud before it boils (`experiments.kettlesong`): steam bubbles collapse in the cooler water of a kettle and roar, until
 * the water boils and they come up whole; from the browser port (`simulate/kettlesong.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing sounds until the visitor asks.
 */
export function KettlesongPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.kettlesong as KettlesongRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="kettlesong"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kettlesong.at.kettle")}</p>
          <p>{t("experiments.kettlesong.at.you")}</p>
        </>
      }
      whatHappens={<KettlesongModel />}
      computed={<KettlesongComputed />}
      sweetSpot={<KettlesongTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KettlesongPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The kettle heated from cold to the boil, over and over, for the overview. */
export function KettlesongPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.kettlesong as KettlesongRequest | undefined;
  return start ? <KettlesongPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(setup: Setup, shown: KettleFigures): string {
  if (setup.water_c >= BOILS_C) return "boils";
  if (shown.level_db === null) return "silent";
  if (shown.surface) return "whole";
  if (Math.abs(setup.water_c - shown.loudest_c) <= NEAR_K) return "loudest";
  return setup.water_c < shown.loudest_c ? "louder" : "quieter";
}

/** The water, the kettle's power and the width of the bubbles. */
function KettlesongSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.kettlesong.play.${key}`);
  return (
    <>
      {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocus={() => onSetup({ water_c: setup.water_c })}>
        <SliderField
          label={p("water")}
          unit="°C"
          value={setup.water_c}
          min={START_C}
          max={BOILS_C}
          step={0.5}
          digits={1}
          hint={p("water_hint")}
          onChange={(v) => onSetup({ water_c: clamp(v, START_C, BOILS_C) })}
        />
      </div>
      <SliderField
        label={p("power")}
        unit="W"
        value={setup.power_w}
        min={POWERS_W[0]}
        max={POWERS_W[1]}
        step={100}
        digits={0}
        marks={[2000]}
        hint={p("power_hint")}
        onChange={(v) => onSetup({ power_w: clamp(v, POWERS_W[0], POWERS_W[1]) })}
      />
      <SliderField
        label={p("bubble")}
        unit="mm"
        value={setup.bubble_mm}
        min={BUBBLES_MM[0]}
        max={BUBBLES_MM[1]}
        step={0.1}
        digits={1}
        hint={p("bubble_hint")}
        onChange={(v) => onSetup({ bubble_mm: clamp(v, BUBBLES_MM[0], BUBBLES_MM[1]) })}
      />
    </>
  );
}

/** How it stands, in words, and the figures behind it. */
function KettlesongReadout({ setup, shown }: { setup: Setup; shown: KettleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.kettlesong.play.${key}`, o);
  const none = shown.level_db === null ? p("no_collapse") : undefined;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(setup, shown)}`, {
          starts: formatNumber(shown.starts_c, 0, locale),
          loudest: formatNumber(shown.loudest_c, 0, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "loudest", label: p("loudest"), value: shown.loudest_c, digits: 0, unit: "°C" },
          { key: "before", label: p("before"), value: shown.before_s, digits: 0, unit: "s", note: p("before_note") },
          { key: "life", label: p("life"), value: shown.life_ms, digits: 1, unit: "ms", note: none },
          {
            key: "pitch",
            label: p("pitch"),
            value: shown.pitch_hz === null ? null : twoDigits(shown.pitch_hz),
            digits: 0,
            unit: "Hz",
            note: none ?? p("pitch_note"),
          },
          { key: "crowd", label: p("crowd"), value: twoDigits(shown.bubbles_s), digits: 0 },
          { key: "boil", label: p("boil"), value: shown.boil_s, digits: 0, unit: "s", note: p("boil_note") },
        ]}
      />
    </>
  );
}

function KettlesongPlay({
  setup: chosen,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [sound, setSound] = useState(false);
  /** The screen's seconds, for the bubbles; and in the preview the water and how long it has boiled. */
  const [seconds, setSeconds] = useState(0);
  const [warmed, setWarmed] = useState({ water: PREVIEW_C, boiled: 0 });
  const { power_w, bubble_mm } = chosen;
  const water = preview ? warmed.water : chosen.water_c;
  const setup = useMemo(() => ({ power_w, bubble_mm, water_c: water }), [power_w, bubble_mm, water]);
  const shown = useMemo(() => figures(setup), [setup]);
  const boils = water >= BOILS_C;
  const { available } = useKettleNoise(sound && !preview, shown.level_db, shown.pitch_hz);

  useFrameLoop(running, (dt) => {
    const step = Math.min(dt, MOST_FRAME_S);
    setSeconds((before) => before + step);
    const next = Math.min(BOILS_C, water + ((BOILS_C - START_C) / shown.boil_s) * HASTE * step);
    if (!preview) {
      if (!boils) onSetup?.({ ...chosen, water_c: next });
      return;
    }
    const boiled = boils ? warmed.boiled + step : 0;
    setWarmed(boiled > HOLD_S ? { water: START_C, boiled: 0 } : { water: next, boiled });
  });

  useCheckSetting("kettlesong", (setting) => {
    if (preview || !onSetup) return false;
    setRunning(false);
    onSetup(setupFrom(chosen, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} seconds={seconds} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.kettlesong.play.${key}`);
  /** The water set by hand stays where it is put. */
  const change = (part: Partial<Setup>) => {
    if (part.water_c !== undefined) setRunning(false);
    onSetup({ ...chosen, ...part });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={water > START_C} onRunningChange={setRunning} />
          <RestartButton onClick={() => onSetup({ ...chosen, water_c: START_C })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LoudnessChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.kettlesong.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
          <KettlesongSliders setup={chosen} onSetup={change} />
          <KettlesongReadout setup={chosen} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
