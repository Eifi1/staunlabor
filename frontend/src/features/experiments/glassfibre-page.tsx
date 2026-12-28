import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GlassfibreRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glassfibre";
import { ExhibitFrame } from "./exhibit-frame";
import { GlassfibreComputed, GlassfibreModel, GlassfibreTrick } from "./glassfibre-sections";
import { LevelChart, LossChart, SceneView } from "./glassfibre-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AMPLIFIERS,
  figures,
  LENGTH_KM,
  moment,
  WAVE_NM,
  type FibreFigures,
  type Moment,
  type Setup,
} from "./simulate/glassfibre";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the page takes over a pulse's way, however far it gets, s: in the glass it is milliseconds. */
const RUN_S = 6;
/** The preview: a cable with an amplifier every hundred kilometres, and how long its end stands, s. */
const PREVIEW_AMPLIFIERS = 65;
const REST_S = 2;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * Light under the ocean (`experiments.glassfibre`): a pulse of light in a glass fibre from shore to shore, with as many amplifiers as the
 * reader sets, from the browser port (`simulate/glassfibre.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function GlassfibrePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glassfibre as GlassfibreRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="glassfibre"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glassfibre.at.cable")}</p>
          <p>{t("experiments.glassfibre.at.page")}</p>
        </>
      }
      whatHappens={<GlassfibreModel />}
      computed={<GlassfibreComputed />}
      sweetSpot={<GlassfibreTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlassfibrePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A pulse crossing the ocean again and again, for the overview. */
export function GlassfibrePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glassfibre as GlassfibreRequest | undefined;
  return start ? (
    <GlassfibrePlay start={{ ...start, amplifiers: PREVIEW_AMPLIFIERS }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What is happening now, and the sentence of the way with the widest numbers it comes to. */
function useStatus(setup: Setup, shown: FibreFigures, now: Moment, km: number): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.glassfibre.play.status.${key}`, values);
  const sent = n(10 ** shown.sent_log10, 0);
  const widest = [say("way", { km: n(shown.reach_km, 0), photons: sent, passed: n(setup.amplifiers, 0) })];
  if (km === 0) return { status: say("ready", { photons: sent, km: n(setup.length_km, 0) }), widest };
  if (km < shown.reach_km) {
    const values = { km: n(km, 0), photons: n(10 ** now.photons_log10, 0), passed: n(now.passed, 0) };
    return { status: say("way", values), widest };
  }
  if (shown.end === "dark") {
    // A stretch hardly too long: with a decimal the two numbers differ.
    const digits = shown.span_km - shown.last_photon_km < 1 ? 1 : 0;
    const values = { km: n(shown.reach_km, digits), span: n(shown.span_km, digits) };
    return { status: say(setup.amplifiers ? "dark_amplifier" : "dark_shore", values), widest };
  }
  if (shown.end === "drowned") {
    return { status: say("drowned", { km: n(shown.reach_km, 0), passed: n(now.passed, 0) }), widest };
  }
  const ms = n(shown.delay_ms, 1);
  if (shown.clear_log10 === null) {
    return { status: say("alone", { ms, photons: n(10 ** shown.arriving_log10, 0), sent }), widest };
  }
  const times = 10 ** shown.clear_log10;
  return { status: say("arrives", { ms, times: n(times, times < 10 ? 1 : 0) }), widest };
}

/** The light's colour, the ocean's width and the amplifiers. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glassfibre.play.${key}`);
  return (
    <>
      <SliderField
        label={p("amplifiers")}
        unit=""
        value={setup.amplifiers}
        min={AMPLIFIERS[0]}
        max={AMPLIFIERS[1]}
        step={1}
        digits={0}
        hint={p("amplifiers_hint")}
        onChange={(v) => onChange({ amplifiers: Math.round(clamp(v, AMPLIFIERS)) })}
      />
      <SliderField
        label={p("length")}
        unit="km"
        value={setup.length_km}
        min={LENGTH_KM[0]}
        max={LENGTH_KM[1]}
        step={100}
        digits={0}
        marks={[6600]}
        hint={p("length_hint")}
        onChange={(v) => onChange({ length_km: Math.round(clamp(v, LENGTH_KM)) })}
      />
      <SliderField
        label={p("wave")}
        unit="nm"
        value={setup.wave_nm}
        min={WAVE_NM[0]}
        max={WAVE_NM[1]}
        step={10}
        digits={0}
        marks={[650, 1310, 1550]}
        hint={p("wave_hint")}
        onChange={(v) => onChange({ wave_nm: Math.round(clamp(v, WAVE_NM)) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: FibreFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.glassfibre.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("loss", shown.loss_db_km, 2, "dB/km"),
        tile("kilometre", shown.after_km_pct, 1, "%"),
        tile("hundredth", shown.hundredth_km, shown.hundredth_km < 10 ? 1 : 0, "km"),
        tile("photon", shown.last_photon_km, shown.last_photon_km < 10 ? 1 : 0, "km"),
        tile("span", shown.span_km, shown.span_km < 10 ? 1 : 0, "km"),
        tile("delay", shown.delay_ms, 1, "ms"),
      ]}
    />
  );
}

function GlassfibrePlay({ start, preview = false, paused = false }: { start: GlassfibreRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** How far the pulse has come, km, and in the preview how long its end has been in sight, s. */
  const [km, setKm] = useState(0);
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const reach = shown.reach_km;
  const now = moment(setup, km);
  const { status, widest } = useStatus(setup, shown, now, km);

  useFrameLoop(running, (dt) => {
    if (km >= reach) {
      if (!preview) {
        setRunning(false);
        return;
      }
      const over = rested + dt >= REST_S;
      setRested(over ? 0 : rested + dt);
      if (over) setKm(0);
      return;
    }
    const next = Math.min(reach, km + (reach * dt) / RUN_S);
    setKm(next);
    if (next >= reach && !preview) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. For a reader who asked for reduced motion it goes straight to the end. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setKm(reach);
      return;
    }
    if (on && km >= reach) setKm(0);
    setRunning(on);
  };
  /** Another cable: a new pulse stands at its start. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setKm(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its cable, the pulse at its place, at rest.
  useCheckSetting("glassfibre", (setting) => {
    if (preview) return false;
    const next = {
      wave_nm: settingNumber(setting, "wave_nm", setup.wave_nm),
      length_km: settingNumber(setting, "length_km", setup.length_km),
      amplifiers: settingNumber(setting, "amplifiers", setup.amplifiers),
    };
    setRunning(false);
    setSetup(next);
    setKm(Math.min(settingNumber(setting, "km", 0), figures(next).reach_km));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} now={now} km={km} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.glassfibre.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={km > 0 && km < reach} onRunningChange={go} />
          <RestartButton onClick={() => setKm(0)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LevelChart setup={setup} shown={shown} km={km} />
            <figcaption className="text-center text-caption text-muted">{p("level_caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LossChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("loss_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
