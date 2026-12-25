import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { MicrophoneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/microphone";
import { ExhibitFrame } from "./exhibit-frame";
import { MicrophoneComputed, MicrophoneModel, MicrophoneTrick } from "./microphone-sections";
import { ResponseChart, SceneView, lengthText, voltageText } from "./microphone-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GAP_UM,
  LEVEL_DB,
  RESISTOR_GOHM,
  TENSION_N_M,
  VOLTS,
  figures,
  type MicrophoneFigures,
  type Setup,
} from "./simulate/microphone";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's periods a second: every tone is slowed down to this one. */
const TURNS_PER_S = 0.5;
/** Where in a period the drawing starts: the skin well on its way in. */
const START_TURNS = 0.2;
/** The slider's tones, Hz: what an ear hears, and an octave more, where the tight skin has its resonance. */
const TONES = { lowest: 20, highest: 40_000 } as const;
/** The leak a button sets: a resistor a thousandth of the page's, and a deep tone. */
const LEAK = { resistor_gohm: 0.01, tone_hz: 100 } as const;
/** From here on the page says that the charge leaks, that the skin overshoots, that its mass holds it back. */
const LEAKS = 0.7;
const OVERSHOOTS = 1.2;
const HEAVY = 0.7;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    level_db: n("level_db"),
    tone_hz: n("tone_hz"),
    tension_n_m: n("tension_n_m"),
    gap_um: n("gap_um"),
    volts: n("volts"),
    resistor_gohm: n("resistor_gohm"),
  };
}

/**
 * Sound becomes voltage (`experiments.microphone`): a condenser microphone cut open, its skin, its plate and the charge
 * between them, from the browser port (`simulate/microphone.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function MicrophonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.microphone as MicrophoneRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="microphone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.microphone.at.skin")}</p>
          <p>{t("experiments.microphone.at.guess")}</p>
        </>
      }
      whatHappens={<MicrophoneModel />}
      computed={<MicrophoneComputed />}
      sweetSpot={<MicrophoneTrick start={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MicrophonePlay setup={setup} start={start} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's microphone listening to its tone, for the overview. */
export function MicrophonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.microphone as MicrophoneRequest | undefined;
  return start ? <MicrophonePlay setup={start} start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Why the voltage is what it is, where something stands out: no charge, a charge that leaks, a tone in the hiss, the resonance. */
function reasonOf(setup: Setup, shown: MicrophoneFigures): string | null {
  if (shown.kept < LEAKS) return "leaks";
  if (setup.level_db < shown.hiss_db) return "hiss";
  if (shown.gain >= OVERSHOOTS) return "overshoots";
  return shown.gain < HEAVY ? "heavy" : null;
}

/** What the reader is told: how far the skin goes, in atoms' widths, and what voltage comes of it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: MicrophoneFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.microphone.play.status.${key}`, values);
  const travel = lengthText(shown.travel_nm, locale);
  const atoms = formatSig(shown.atoms, locale, 2);
  if (shown.output_mv === 0) return s("mute", { travel, atoms });
  const moves = s("moves", { travel, atoms, volts: voltageText(shown.output_mv, locale) });
  const reason = reasonOf(setup, shown);
  if (!reason) return moves;
  const values = {
    cutoff: formatSig(shown.cutoff_hz, locale, 2),
    kept: formatSig(100 * shown.kept, locale, 2),
    hiss: formatNumber(shown.hiss_db, 0, locale),
    resonance: formatSig(shown.resonance_hz / 1000, locale, 3),
    gain: formatSig(shown.gain, locale, 2),
    share: formatSig(100 * shown.gain, locale, 2),
  };
  return `${moves} ${s(reason, values)}`;
}

/** The figures under the controls. */
function MicrophoneTiles({ shown }: { shown: MicrophoneFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.microphone.play.${key}`);
  const kilo = shown.cutoff_hz >= 1000;
  return (
    <Figures
      tiles={[
        { key: "sensitivity", label: p("sensitivity"), value: shown.sensitivity_mv_pa, digits: 1, unit: "mV/Pa" },
        { key: "resonance", label: p("resonance"), value: shown.resonance_hz / 1000, digits: 1, unit: "kHz" },
        { key: "quality", label: p("quality"), value: shown.quality, digits: 1 },
        {
          key: "cutoff",
          label: p("cutoff"),
          value: kilo ? shown.cutoff_hz / 1000 : shown.cutoff_hz,
          digits: 1,
          unit: kilo ? "kHz" : "Hz",
        },
        { key: "charge", label: p("charge"), value: shown.charge_nc, digits: 1, unit: "nC" },
        { key: "hiss", label: p("hiss"), value: shown.hiss_db, digits: 0, unit: "dB" },
      ]}
    />
  );
}

/** The sound, the skin, the plate and the electricity, in the column beside the views. */
function MicrophoneControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: MicrophoneFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.microphone.play.${key}`);
  return (
    <>
      <SliderField
        label={p("level")}
        unit="dB"
        value={setup.level_db}
        min={LEVEL_DB[0]}
        max={LEVEL_DB[1]}
        step={1}
        digits={0}
        marks={[60, 94]}
        hint={p("level_hint")}
        onChange={(v) => onSetup({ ...setup, level_db: clamp(v, ...LEVEL_DB) })}
      />
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setup.tone_hz}
        min={TONES.lowest}
        max={TONES.highest}
        step={1}
        log
        digits={0}
        marks={[100, 1000, 10_000]}
        hint={p("tone_hint")}
        onChange={(v) => onSetup({ ...setup, tone_hz: clamp(v, TONES.lowest, TONES.highest) })}
      />
      <SliderField
        label={p("tension")}
        unit="N/m"
        value={setup.tension_n_m}
        min={TENSION_N_M[0]}
        max={TENSION_N_M[1]}
        step={1}
        log
        digits={0}
        marks={[513, 3160]}
        hint={p("tension_hint")}
        onChange={(v) => onSetup({ ...setup, tension_n_m: clamp(v, ...TENSION_N_M) })}
      />
      <SliderField
        label={p("gap")}
        unit="µm"
        value={setup.gap_um}
        min={GAP_UM[0]}
        max={GAP_UM[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ ...setup, gap_um: clamp(v, ...GAP_UM) })}
      />
      <SliderField
        label={p("volts")}
        unit="V"
        value={setup.volts}
        min={VOLTS[0]}
        max={VOLTS[1]}
        step={5}
        digits={0}
        hint={p("volts_hint")}
        onChange={(v) => onSetup({ ...setup, volts: clamp(v, ...VOLTS) })}
      />
      <SliderField
        label={p("resistor")}
        unit="GΩ"
        value={setup.resistor_gohm}
        min={RESISTOR_GOHM[0]}
        max={RESISTOR_GOHM[1]}
        step={0.001}
        log
        digits={3}
        marks={[0.01, 1]}
        hint={p("resistor_hint")}
        onChange={(v) => onSetup({ ...setup, resistor_gohm: clamp(v, ...RESISTOR_GOHM) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, locale)}
      </p>
      <MicrophoneTiles shown={shown} />
    </>
  );
}

function MicrophonePlay({
  setup,
  start,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; start: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turns, setTurns] = useState(START_TURNS);
  useFrameLoop(running, (dt) => setTurns((n) => n + dt * TURNS_PER_S));
  const shown = figures(setup);

  // A check case's "Set it up": its sound and its microphone.
  useCheckSetting("microphone", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} turns={turns} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.microphone.play.${key}`);
  const meets = clamp(shown.resonance_hz, TONES.lowest, TONES.highest);
  const leaking = setup.resistor_gohm === LEAK.resistor_gohm && setup.tone_hz === LEAK.tone_hz;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={turns !== START_TURNS} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.tone_hz === meets}
            onClick={() => onSetup({ ...setup, tone_hz: meets })}
          >
            {p("to_resonance")}
          </Button>
          <Button variant="secondary" size="sm" disabled={leaking} onClick={() => onSetup({ ...setup, ...LEAK })}>
            {p("to_leak")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ResponseChart setup={setup} start={start} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.microphone.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MicrophoneControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
