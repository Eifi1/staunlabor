import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { SpeedyvoiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/speedyvoice";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  METHODS,
  PIECE_MS,
  PITCH_HZ,
  RATE_HZ,
  SPEED,
  TOLERANCE_MS,
  figures,
  played,
  spoken,
  type Method,
  type Setup,
  type SpeedFigures,
} from "./simulate/speedyvoice";
import { SpeedyvoiceComputed, SpeedyvoiceModel, SpeedyvoiceTrick } from "./speedyvoice-sections";
import { REST_S, useVoiceSound } from "./speedyvoice-sound";
import { PhraseView, SeamView } from "./speedyvoice-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Heard = "recording" | "played";

/** The pitch counts as kept within 2 %, and a seam as fitting where nine tenths of the lowest tone are left. */
const SAME_PITCH = 0.02;
const FITS = 0.9;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's setup. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "speed" | "pitch_hz" | "piece_ms" | "tolerance_ms") => settingNumber(setting, key, current[key]);
  return {
    method: METHODS.find((method) => method === setting.method) ?? current.method,
    speed: n("speed"),
    pitch_hz: n("pitch_hz"),
    piece_ms: n("piece_ms"),
    tolerance_ms: n("tolerance_ms"),
  };
}

/**
 * The voice played faster (`experiments.speedyvoice`): a phrase of five vowels run faster, cut blindly, or cut where the waves
 * fit, drawn and to be heard, from the browser port (`simulate/speedyvoice.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults. Nothing sounds until the reader asks, and nothing is stored or sent.
 */
export function SpeedyvoicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.speedyvoice as SpeedyvoiceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="speedyvoice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.speedyvoice.at.player")}</p>
          <p>{t("experiments.speedyvoice.at.try")}</p>
        </>
      }
      whatHappens={<SpeedyvoiceModel />}
      computed={<SpeedyvoiceComputed />}
      sweetSpot={<SpeedyvoiceTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpeedyvoicePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The phrase at double speed, every piece where it fits, silent, for the overview. */
export function SpeedyvoicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.speedyvoice as SpeedyvoiceRequest | undefined;
  return start ? (
    <SpeedyvoicePlay start={{ ...start, method: "matched" }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** Which sentence tells what became of the voice. */
function verdict(setup: Setup, shown: SpeedFigures): string {
  const kept = Math.abs(shown.heard_hz / setup.pitch_hz - 1) < SAME_PITCH;
  const fits = shown.seam >= FITS;
  if (setup.speed === 1) return "same";
  if (setup.method === "tape") return setup.speed > 1 ? "raised" : "lowered";
  if (setup.method === "matched") {
    return (kept && fits) || setup.tolerance_ms / 1000 >= shown.enough_s ? "kept" : "short";
  }
  if (!kept) return "torn";
  return fits ? "luck" : "rough";
}

function useStatus(setup: Setup, shown: SpeedFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  return t(`experiments.speedyvoice.play.status.${verdict(setup, shown)}`, {
    speed: formatSig(setup.speed, locale, 3),
    pitch: n(setup.pitch_hz, 0),
    heard: n(shown.heard_hz, 0),
    periods: formatSig(Math.abs(shown.skipped_periods), locale, 3),
    seam: n(100 * shown.seam, 0),
    enough: n(1000 * shown.enough_s, 1),
    time: n(shown.played_s, 2),
    before: n(shown.recording_s, 2),
  });
}

interface Controls {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
}

/** The speed and the voice; for the pieces their length, and how far each may be moved. */
function SpeedyvoiceSliders({ setup, onChange }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.speedyvoice.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="×"
        value={setup.speed}
        min={SPEED[0]}
        max={SPEED[1]}
        step={0.05}
        digits={2}
        marks={[1, 2]}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed: clamp(v, SPEED) })}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={setup.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        marks={[120]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ pitch_hz: Math.round(clamp(v, PITCH_HZ)) })}
      />
      {setup.method !== "tape" && (
        <SliderField
          label={p("piece")}
          unit="ms"
          value={setup.piece_ms}
          min={PIECE_MS[0]}
          max={PIECE_MS[1]}
          step={1}
          digits={0}
          marks={[25, 50]}
          hint={p("piece_hint")}
          onChange={(v) => onChange({ piece_ms: Math.round(clamp(v, PIECE_MS)) })}
        />
      )}
      {setup.method === "matched" && (
        <SliderField
          label={p("tolerance")}
          unit="ms"
          value={setup.tolerance_ms}
          min={TOLERANCE_MS[0]}
          max={TOLERANCE_MS[1]}
          step={0.5}
          digits={1}
          marks={[5]}
          hint={p("tolerance_hint")}
          onChange={(v) => onChange({ tolerance_ms: clamp(v, TOLERANCE_MS) })}
        />
      )}
    </>
  );
}

function SpeedyvoiceTiles({ setup, shown }: { setup: Setup; shown: SpeedFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.speedyvoice.play.${key}`);
  const pieces = [
    { key: "cuts", label: p("cuts_tile"), value: shown.cuts_hz, digits: 0, unit: "/s" },
    { key: "skipped", label: p("skipped_tile"), value: 1000 * shown.skipped_s, digits: 1, unit: "ms" },
    { key: "periods", label: p("periods_tile"), value: shown.skipped_periods, digits: 2 },
    { key: "seam", label: p("seam_tile"), value: 100 * shown.seam, digits: 0, unit: "%" },
  ];
  return (
    <Figures
      tiles={[
        { key: "heard", label: p("heard_tile"), value: shown.heard_hz, digits: 0, unit: "Hz" },
        { key: "time", label: p("time_tile"), value: shown.played_s, digits: 2, unit: "s" },
        { key: "syllables", label: p("syllables_tile"), value: shown.syllables_s, digits: 1, unit: "/s" },
        ...(setup.method === "tape" ? [] : pieces),
      ]}
    />
  );
}

/** Where the round stands, s: for the drawing as a state, for the sound, which reads it as it starts, as a ref. */
function useRound(running: boolean, length: number) {
  const [clock, setClock] = useState(0);
  const clockS = useRef(0);
  const [take, setTake] = useState(0);
  const step = useCallback(
    (dt: number) => {
      clockS.current = (clockS.current + dt) % length;
      setClock(clockS.current);
    },
    [length],
  );
  useFrameLoop(running, step);
  const again = () => {
    clockS.current = 0;
    setClock(0);
    setTake((n) => n + 1);
  };
  return { clock: clock % length, clockS, take, again };
}

function SpeedyvoicePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [soundOn, setSoundOn] = useState(false);
  const [heard, setHeard] = useState<Heard>("played");
  const recording = useMemo(() => spoken(setup.pitch_hz, 1), [setup.pitch_hz]);
  const result = useMemo(() => played(setup), [setup]);
  const shown = useMemo(() => figures(setup, result), [setup, result]);
  const samples = heard === "recording" ? recording : result.samples;
  const { clock, clockS, take, again } = useRound(running, samples.length / RATE_HZ + REST_S);
  const { available } = useVoiceSound(soundOn && !preview, running, samples, take, clockS);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    again();
  };

  // A check case's "Set it up": its way, speed, voice, pieces and tolerance.
  useCheckSetting("speedyvoice", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    setHeard("played");
    return true;
  });

  const mark = clock * RATE_HZ <= samples.length ? { row: heard, at: clock } : null;
  const scene = <PhraseView setup={setup} recording={recording} result={result} shown={shown} mark={mark} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.speedyvoice.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={again} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("method")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.method}
            onChange={(method: Method) => change({ method })}
            options={METHODS.map((value) => ({ value, label: p(`methods.${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SeamView setup={setup} recording={recording} result={result} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.speedyvoice.seam.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={available} hint={p("sound_hint")} />
          <ToggleGroup
            label={p("heard")}
            labelPlacement="above"
            size="sm"
            value={heard}
            onChange={(next: Heard) => {
              setHeard(next);
              again();
            }}
            options={(["recording", "played"] as const).map((value) => ({ value, label: p(`heard_${value}`) }))}
          />
          <SpeedyvoiceSliders setup={setup} onChange={change} />
          <SpeedyvoiceTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
