import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BloodflowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BloodflowComputed, BloodflowModel, BloodflowTrick } from "./bloodflow-sections";
import { FlowView } from "./bloodflow-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bloodflow";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AUDIBLE_HZ,
  BEAT_S,
  BOUNDS,
  figures,
  readHz,
  RISE_S,
  shiftHz,
  speedCmS,
  type BloodflowFigures,
  type Setup,
} from "./simulate/bloodflow";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview holds the probe flatter than the page's start, so that the peak wraps round. */
const PREVIEW_DEG = 45;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/**
 * Blood one can hear (`experiments.bloodflow`): a probe over an artery, the echo's small difference over a heartbeat, seen and,
 * if the reader turns it on, heard. From the browser port (`simulate/bloodflow.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BloodflowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bloodflow as BloodflowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bloodflow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bloodflow.at.probe")}</p>
          <p>{t("experiments.bloodflow.at.you")}</p>
        </>
      }
      whatHappens={<BloodflowModel />}
      computed={<BloodflowComputed />}
      sweetSpot={<BloodflowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pulsing blood with its peak read backwards, for the overview. */
export function BloodflowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bloodflow as BloodflowRequest | undefined;
  return start ? <FlowPlay start={{ ...start, angle_deg: PREVIEW_DEG }} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the status lines holds at the peak of the beat. */
function statusKind(f: BloodflowFigures): string {
  if (f.read_cm_s === null || Math.abs(f.shift_hz) < AUDIBLE_HZ) return "silent";
  if (f.read_hz !== f.shift_hz) return f.read_cm_s < 0 ? "backwards" : "slower";
  return f.shift_hz > 0 ? "toward" : "away";
}

function Status({ setup, f }: { setup: Setup; f: BloodflowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const values: Record<string, string> = {
    hz: n(Math.abs(f.shift_hz)),
    limit: n(f.limit_hz),
    read: n(f.read_cm_s ?? 0),
    speed: n(setup.peak_cm_s),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.bloodflow.play.status.${statusKind(f)}`, values)}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: keyof Setup;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
}

const SLIDERS: SliderRow[] = [
  { key: "angle_deg", unit: "°", step: 1, digits: 0, marks: [60, 90] },
  { key: "peak_cm_s", unit: "cm/s", step: 1, digits: 0, marks: [72] },
  { key: "mhz", unit: "MHz", step: 0.5, digits: 1, marks: [5] },
  { key: "pulses_khz", unit: "kHz", step: 0.5, digits: 1, marks: [6] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SLIDERS.map(({ key, ...row }) => {
        const [low, high] = BOUNDS[key];
        return (
          <SliderField
            key={key}
            label={t(`experiments.bloodflow.play.${key}`)}
            value={setup[key]}
            min={low}
            max={high}
            hint={t(`experiments.bloodflow.play.${key}_hint`)}
            onChange={(v) => onChange({ ...setup, [key]: clamp(v, low, high) })}
            {...row}
          />
        );
      })}
    </>
  );
}

/** What is there and what is read, at the peak of the beat. */
function Tiles({ f }: { f: BloodflowFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bloodflow.play.${key}`);
  const across = f.read_cm_s === null ? p("across") : undefined;
  return (
    <Figures
      tiles={[
        { key: "shift", label: p("shift"), value: f.shift_hz, digits: 0, unit: "Hz" },
        { key: "read", label: p("read"), value: f.read_hz, digits: 0, unit: "Hz" },
        { key: "speed", label: p("speed"), value: f.read_cm_s, digits: 0, unit: "cm/s", note: across },
        { key: "limit", label: p("limit"), value: f.limit_cm_s, digits: 0, unit: "cm/s", note: across },
        { key: "depth", label: p("depth"), value: f.depth_cm, digits: 1, unit: "cm" },
        {
          key: "off",
          label: p("off"),
          value: f.off_percent,
          digits: 0,
          unit: "%",
          note: f.off_percent === null ? p("off_none") : undefined,
        },
      ]}
    />
  );
}

/** The sound switch and, once it is on, its volume: the tone of what is read now, silent while the blood stands. */
function Sound({ setup, now, running, onStart }: { setup: Setup; now: number; running: boolean; onStart: () => void }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(false);
  const [volume, setVolume] = useState(50);
  const hz = Math.abs(readHz(setup, shiftHz(setup, speedCmS(setup, now))));
  const tones = useGlidingTones(on, [{ hz, level: running && hz >= AUDIBLE_HZ ? 1 : 0 }], volume / 100, 1);
  return (
    <>
      <SoundSwitch
        checked={on}
        onChange={(next) => {
          setOn(next);
          if (next) onStart();
        }}
        available={tones.available}
        hint={t("experiments.bloodflow.play.sound_hint")}
      />
      {on && (
        <SliderField
          label={t("experiments.bloodflow.play.volume")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(clamp(v, 0, 100))}
        />
      )}
    </>
  );
}

/** The clock: the moment in the beat, s, and how far the blood has come, cm. */
interface Clock {
  now: number;
  moved: number;
}

/** The page opens at the peak of a beat, where the status and the figures hold. */
const AT_PEAK: Clock = { now: RISE_S, moved: 0 };

function FlowPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState<Clock>(AT_PEAK);
  const f = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) =>
    setClock(({ now, moved }) => ({ now: (now + dt) % BEAT_S, moved: moved + dt * speedCmS(setup, now) })),
  );

  // A check case's "Set it up": its blood and probe, stopped at the peak.
  useCheckSetting("bloodflow", (setting) => {
    if (preview) return false;
    const next: Setup = { ...setup };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), ...BOUNDS[key]);
    setSetup(next);
    setClock(AT_PEAK);
    setRunning(false);
    return true;
  });

  const scene = <FlowView setup={setup} now={clock.now} moved={clock.moved} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.bloodflow.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setClock({ now: 0, moved: 0 })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} f={f} />
          <Sliders setup={setup} onChange={setSetup} />
          <Sound setup={setup} now={clock.now} running={running} onStart={() => setRunning(true)} />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
