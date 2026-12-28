import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MaglevRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/maglev";
import { ExhibitFrame } from "./exhibit-frame";
import { MaglevComputed, MaglevModel, MaglevTrick } from "./maglev-sections";
import { ForceChart, SceneView } from "./maglev-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, MOST_KMH, type MaglevFigures, type Setup } from "./simulate/maglev";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the speed on its logarithmic track in km/h, the car in t, the decay in ms, the wave in cm. */
const SPEED = { lowest: 0.2, highest: MOST_KMH } as const;
const MASS = { lowest: 10, highest: 100 } as const;
const DECAY = { lowest: 10, highest: 200 } as const;
const WAVE_CM = { lowest: 20, highest: 80 } as const;
/** The run-up: to half a km/h in the first second, then twice as fast every so many seconds, so that the walking
 *  pace, where it all happens, is as long to see as the rest. */
const FIRST_KMH = 0.5;
const DOUBLE_S = 1.2;
/** Faster than this, m/s, the track does not run past in the picture: the coils would only flicker. */
const PICTURE_M_S = 0.5;
/** The preview stays at full speed for so long, s, before it starts again. */
const REST_S = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A run: the speed, how far the track has passed in the picture, m, and whether the train is speeding up. */
interface Run {
  speed: number;
  way: number;
  speeding: boolean;
}

const STANDING: Run = { speed: 0, way: 0, speeding: false };
const LEAVING: Run = { ...STANDING, speeding: true };

/** The run `seconds` on. */
function onward(run: Run, seconds: number): Run {
  const way = run.way + seconds * Math.min(run.speed / 3.6, PICTURE_M_S);
  if (!run.speeding) return { ...run, way };
  const faster = run.speed < FIRST_KMH ? run.speed + FIRST_KMH * seconds : run.speed * Math.pow(2, seconds / DOUBLE_S);
  const speed = Math.min(MOST_KMH, faster);
  return { speed, way, speeding: speed < MOST_KMH };
}

const setupOf = (start: MaglevRequest): Setup => ({
  mass_t: start.mass_t,
  decay_ms: start.decay_ms,
  wave_m: start.wave_m,
});

/**
 * The train that floats on current (`experiments.maglev`): magnets on wheels over a
 * track of shorted coils, at the speed that is set or run up, from the browser
 * port (`simulate/maglev.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function MaglevPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.maglev as MaglevRequest | undefined;
  const start = sent ? setupOf(sent) : null;
  return (
    <ExhibitFrame
      exhibit="maglev"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.maglev.at.track")}</p>
          <p>{t("experiments.maglev.at.play")}</p>
        </>
      }
      whatHappens={<MaglevModel />}
      computed={<MaglevComputed />}
      sweetSpot={<MaglevTrick setup={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MaglevPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The train running up from rest and lifting off, over and over, for the overview. */
export function MaglevPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.maglev as MaglevRequest | undefined;
  return sent ? <LeavingPreview setup={setupOf(sent)} paused={paused} /> : <PreviewPending />;
}

function LeavingPreview({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [{ run }, setState] = useState({ run: LEAVING, rested: 0 });
  useFrameLoop(running, (dt) =>
    setState((s) => {
      if (s.rested > REST_S) return { run: LEAVING, rested: 0 };
      return { run: onward(s.run, dt), rested: s.run.speeding ? 0 : s.rested + dt };
    }),
  );
  return <SceneView setup={setup} speed={run.speed} way={run.way} />;
}

/** The speed, the car's mass, how long a coil's current lives on and how long the magnets' wave is. */
function MaglevSliders({
  setup,
  speed,
  shown,
  onSetup,
  onSpeed,
}: {
  setup: Setup;
  speed: number;
  shown: MaglevFigures;
  onSetup: (next: Setup) => void;
  onSpeed: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.maglev.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={speed}
        min={SPEED.lowest}
        max={SPEED.highest}
        step={0.1}
        digits={speed < 100 ? 1 : 0}
        log
        zeroStop
        marks={shown.liftoff_kmh === null ? [] : [shown.liftoff_kmh]}
        hint={p("speed_hint")}
        onChange={(v) => onSpeed(v <= 0 ? 0 : clamp(v, SPEED.lowest, SPEED.highest))}
      />
      <SliderField
        label={p("mass")}
        unit="t"
        value={setup.mass_t}
        min={MASS.lowest}
        max={MASS.highest}
        step={1}
        digits={0}
        marks={[40]}
        hint={p("mass_hint")}
        onChange={(v) => onSetup({ ...setup, mass_t: clamp(v, MASS.lowest, MASS.highest) })}
      />
      <SliderField
        label={p("decay")}
        unit="ms"
        value={setup.decay_ms}
        min={DECAY.lowest}
        max={DECAY.highest}
        step={1}
        digits={0}
        marks={[80]}
        hint={p("decay_hint")}
        onChange={(v) => onSetup({ ...setup, decay_ms: clamp(v, DECAY.lowest, DECAY.highest) })}
      />
      <SliderField
        label={p("wave")}
        unit="cm"
        value={100 * setup.wave_m}
        min={WAVE_CM.lowest}
        max={WAVE_CM.highest}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("wave_hint")}
        onChange={(v) => onSetup({ ...setup, wave_m: clamp(v, WAVE_CM.lowest, WAVE_CM.highest) / 100 })}
      />
    </>
  );
}

/** Whether the car leaves its wheels at a speed this page reaches. */
const everFloats = (shown: MaglevFigures) => shown.liftoff_kmh !== null && shown.liftoff_kmh < MOST_KMH;

function stateOf(speed: number, shown: MaglevFigures): string {
  if (shown.floats) return "floats";
  if (!everFloats(shown)) return "never";
  return speed === 0 ? "still" : "rolls";
}

/** What the train does in words, and its figures at this speed. */
function MaglevReadout({ setup, speed, shown }: { setup: Setup; speed: number; shown: MaglevFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.maglev.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <>
      <StatusLine>
        {p(`status.${stateOf(speed, shown)}`, {
          wheels: n(100 * (1 - shown.carried), 0),
          liftoff: n(shown.liftoff_kmh ?? 0, 1),
          most: n(shown.most_t, 1),
          mass: n(setup.mass_t, 0),
          gap: n(shown.gap_cm, 1),
          drag: n(shown.drag_n / 1000, 1),
        })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "carried", label: p("carried_tile"), value: 100 * shown.carried, digits: 0, unit: "%" },
          { key: "gap", label: p("gap_tile"), value: shown.gap_cm, digits: 1, unit: "cm" },
          { key: "drag", label: p("drag_tile"), value: shown.drag_n / 1000, digits: 1, unit: "kN" },
          { key: "air", label: p("air_tile"), value: shown.air_n / 1000, digits: 1, unit: "kN" },
          {
            key: "liftoff",
            label: p("liftoff_tile"),
            value: everFloats(shown) ? shown.liftoff_kmh : null,
            digits: 1,
            unit: "km/h",
            note: everFloats(shown) ? undefined : p("too_heavy"),
          },
          {
            key: "hump",
            label: p("hump_tile"),
            value: shown.hump_n / 1000,
            digits: 0,
            unit: "kN",
            note: p("hump_note", { speed: n(shown.hump_kmh, 1) }),
          },
          { key: "power", label: p("power_tile"), value: shown.power_kw, digits: 0, unit: "kW" },
          {
            key: "bounce",
            label: p("bounce_tile"),
            value: shown.bounce_hz,
            digits: 1,
            unit: "Hz",
            note: shown.bounce_hz === null ? p("on_wheels") : undefined,
          },
        ]}
      />
    </>
  );
}

function MaglevPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState(start);
  const [run, setRun] = useState(STANDING);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(setup, run.speed);

  useFrameLoop(running, (dt) => setRun(onward(run, dt)));

  /** Run speeds the train up from where it is, from full speed it starts anew. */
  const go = (next: boolean) => {
    if (next) setRun(run.speed >= MOST_KMH ? LEAVING : { ...run, speeding: true });
    setRunning(next);
  };
  /** A speed that is set is kept, and the track runs past at it. */
  const keep = (speed: number) => {
    setRun({ ...run, speed, speeding: false });
    setRunning(speed > 0 && startsRunning());
  };

  // A check case's "Set it up": its train at its speed.
  useCheckSetting("maglev", (setting: CheckSetting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ mass_t: n("mass_t"), decay_ms: n("decay_ms"), wave_m: n("wave_m") });
    keep(settingNumber(setting, "speed_kmh", run.speed));
    return true;
  });

  const p = (key: string) => t(`experiments.maglev.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={run.speed > 0 && run.speed < MOST_KMH} />
          <RestartButton onClick={() => setRun(LEAVING)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} speed={run.speed} way={run.way} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ForceChart setup={setup} speed={run.speed} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.maglev.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MaglevSliders setup={setup} speed={run.speed} shown={shown} onSetup={setSetup} onSpeed={keep} />
          <MaglevReadout setup={setup} speed={run.speed} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
