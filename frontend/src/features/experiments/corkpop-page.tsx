import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CorkpopRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/corkpop";
import { CorkpopComputed, CorkpopModel, CorkpopTrick } from "./corkpop-sections";
import { ColdChart, SceneView } from "./corkpop-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEADSPACE_ML,
  moment,
  TEMPERATURE_C,
  type CorkFigures,
  type Moment,
  type Setup,
} from "./simulate/corkpop";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many times slower than the bottle the page's clock runs: a millisecond takes five seconds. */
const SLOWER = 5000;
/** The preview: how long the end stands before the cork pops again, s. */
const REST_S = 2.5;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The pop of the cork (`experiments.corkpop`): the first millisecond after a champagne cork has cleared the mouth, from the browser port
 * (`simulate/corkpop.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CorkpopPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.corkpop as CorkpopRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="corkpop"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.corkpop.at.bottle")}</p>
          <p>{t("experiments.corkpop.at.page")}</p>
        </>
      }
      whatHappens={<CorkpopModel />}
      computed={<CorkpopComputed />}
      sweetSpot={<CorkpopTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CorkpopPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The cork popping again and again in slow motion, for the overview. */
export function CorkpopPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.corkpop as CorkpopRequest | undefined;
  return start ? <CorkpopPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is happening now, and the sentence of the way with the widest numbers it comes to. */
function useStatus(shown: CorkFigures, now: Moment, ms: number): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.corkpop.play.status.${key}`, values);
  const cm = n((shown.cork_m_s * shown.end_ms) / 10, 1);
  const widest = [say("jet", { ms: n(shown.end_ms, 2), bar: n(shown.pressure_bar, 1), cm })];
  if (ms === 0) return { status: say("ready", { bar: n(shown.pressure_bar, 1) }), widest };
  if (ms < shown.end_ms) {
    return { status: say("jet", { ms: n(ms, 2), bar: n(now.pressure_bar, 1), cm: n(now.cork_cm, 1) }), widest };
  }
  const end = { ms: n(shown.end_ms, 2), cm, kmh: n(3.6 * shown.cork_m_s, 0), temp: n(shown.gas_c, 0) };
  return { status: say(shown.frost > 1 ? "freezes" : "too_warm", end), widest };
}

/** The bottle's warmth and the gas under its cork. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.corkpop.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={setup.temperature_c}
        min={TEMPERATURE_C[0]}
        max={TEMPERATURE_C[1]}
        step={1}
        digits={0}
        marks={[6, 12, 20]}
        hint={p("temperature_hint")}
        onChange={(v) => onChange({ temperature_c: Math.round(clamp(v, TEMPERATURE_C)) })}
      />
      <SliderField
        label={p("headspace")}
        unit="mL"
        value={setup.headspace_ml}
        min={HEADSPACE_ML[0]}
        max={HEADSPACE_ML[1]}
        step={1}
        digits={0}
        marks={[25]}
        hint={p("headspace_hint")}
        onChange={(v) => onChange({ headspace_ml: Math.round(clamp(v, HEADSPACE_ML)) })}
      />
    </>
  );
}

function Tiles({ shown }: { shown: CorkFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.corkpop.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("pressure", shown.pressure_bar, 1, "bar"),
        tile("gas", shown.gas_c, 0, "°C"),
        tile("jet", 3.6 * shown.jet_m_s, 0, "km/h"),
        tile("cork", 3.6 * shown.cork_m_s, 0, "km/h"),
        tile("tone", shown.tone_hz, 0, "Hz"),
        tile("warm", shown.warm_hz, 0, "Hz"),
      ]}
    />
  );
}

function CorkpopPlay({ start, preview = false, paused = false }: { start: CorkpopRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>({ ...start, time_ms: 0 });
  /** The clock, ms, and in the preview how long the end has been in sight, s. */
  const [ms, setMs] = useState(start.time_ms);
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const end = shown.end_ms;
  const now = moment({ ...setup, time_ms: ms });
  const { status, widest } = useStatus(shown, now, ms);

  useFrameLoop(running, (dt) => {
    if (ms >= end) {
      if (!preview) {
        setRunning(false);
        return;
      }
      const over = rested + dt >= REST_S;
      setRested(over ? 0 : rested + dt);
      if (over) setMs(0);
      return;
    }
    const next = Math.min(end, ms + (1000 * dt) / SLOWER);
    setMs(next);
    if (next >= end && !preview) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. For a reader who asked for reduced motion it goes straight to the end. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setMs(end);
      return;
    }
    if (on && ms >= end) setMs(0);
    setRunning(on);
  };
  /** Another bottle: its cork is just out. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setMs(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its bottle at its time, at rest.
  useCheckSetting("corkpop", (setting) => {
    if (preview) return false;
    const next = {
      temperature_c: settingNumber(setting, "temperature_c", setup.temperature_c),
      headspace_ml: settingNumber(setting, "headspace_ml", setup.headspace_ml),
      time_ms: 0,
    };
    setRunning(false);
    setSetup(next);
    setMs(Math.min(settingNumber(setting, "time_ms", 0), figures(next).end_ms));
    return true;
  });

  const scene = <SceneView shown={shown} now={now} ms={ms} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.corkpop.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={ms > 0 && ms < end} onRunningChange={go} />
          <RestartButton onClick={() => setMs(0)} onRunningChange={go} />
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
            <ColdChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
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
