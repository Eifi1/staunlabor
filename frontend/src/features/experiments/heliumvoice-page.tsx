import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeliumvoiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heliumvoice";
import { ExhibitFrame } from "./exhibit-frame";
import { HeliumvoiceComputed, HeliumvoiceModel, HeliumvoiceTrick } from "./heliumvoice-sections";
import { SpectrumView, TractView } from "./heliumvoice-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GASES,
  PITCH_HZ,
  figures,
  formantsHz,
  harmonics,
  type Gas,
  type Setup,
  type VoiceFigures,
} from "./simulate/heliumvoice";
import { VOWELS, type Vowel } from "./simulate/vowels";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { useBuzz } from "./vowels-sound";

/** The drawing runs this many times slower than the voice. */
const SLOWED = 1000;
/** The preview mixes helium in and out again, s. */
const PREVIEW_ROUND_S = 8;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The voice in helium (`experiments.heliumvoice`): one mouth with air and with
 * a mixed breath, the folds beating alike, from the browser port
 * (`simulate/heliumvoice.ts`, held to the engine by `simulate.test.ts`); its
 * sound, muted until switched on. No route: the start comes with the defaults.
 */
export function HeliumvoicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heliumvoice as HeliumvoiceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="heliumvoice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heliumvoice.at.voice")}</p>
          <p>{t("experiments.heliumvoice.at.page")}</p>
          <p>{t("experiments.heliumvoice.at.danger")}</p>
        </>
      }
      whatHappens={<HeliumvoiceModel />}
      computed={<HeliumvoiceComputed />}
      sweetSpot={<HeliumvoiceTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeliumvoicePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Helium mixed in and out again, for the overview. */
export function HeliumvoicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heliumvoice as HeliumvoiceRequest | undefined;
  return start ? <HeliumvoicePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: air alone, or the pitch kept, the room's answer moved, and the loudest harmonic with it. */
function useStatus(setup: Setup, shown: VoiceFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const state = () => {
    if (setup.share_pct === 0) return "air";
    return shown.breath_loudest === shown.air_loudest ? "same" : "moved";
  };
  return t(`experiments.heliumvoice.play.status.${state()}`, {
    pitch: formatNumber(setup.pitch_hz, 0, locale),
    ratio: formatNumber(shown.ratio, 2, locale),
    n: String(shown.breath_loudest),
    before: String(shown.air_loudest),
  });
}

function HeliumvoiceControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heliumvoice.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("gas")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.gas}
        onChange={(gas: Gas) => onChange({ gas })}
        options={GASES.map((gas) => ({ value: gas, label: t(`experiments.heliumvoice.gases.${gas}`) }))}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share_pct}
        min={0}
        max={100}
        step={0.5}
        digits={1}
        marks={[50]}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share_pct: clamp(v, 0, 100) })}
      />
      <ToggleGroup
        label={p("vowel")}
        labelPlacement="above"
        size="sm"
        value={setup.vowel}
        onChange={(vowel: Vowel) => onChange({ vowel })}
        options={VOWELS.map((v) => ({ value: v, label: v }))}
      />
      <SliderField
        label={p("pitch")}
        unit="Hz"
        value={setup.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        log
        marks={[120]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ pitch_hz: Math.round(clamp(v, PITCH_HZ[0], PITCH_HZ[1])) })}
      />
    </>
  );
}

function HeliumvoiceTiles({ shown }: { shown: VoiceFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heliumvoice.play.${key}`);
  const [f1, f2] = shown.breath_hz;
  return (
    <Figures
      tiles={[
        { key: "speed", label: p("speed"), value: shown.speed_m_s, digits: 0, unit: "m/s" },
        { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2, unit: "×" },
        { key: "f1", label: p("f1"), value: f1, digits: 0, unit: "Hz" },
        { key: "f2", label: p("f2"), value: f2, digits: 0, unit: "Hz" },
        { key: "walls", label: p("walls"), value: shown.breath_walls_hz, digits: 0, unit: "Hz" },
        { key: "acts", label: p("acts"), value: shown.acts_cm, digits: 1, unit: "cm" },
      ]}
    />
  );
}

/** The voice to hear, in air or with the breath, and the switch that lets it out. */
function HeliumvoiceSound({ setup, by }: { setup: Setup; by: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heliumvoice.play.${key}`);
  const [on, setOn] = useState(false);
  const [heard, setHeard] = useState<"air" | "breath">("breath");
  const at = heard === "air" ? 1 : by;
  const amplitudes = useMemo(
    () => harmonics(setup.pitch_hz, formantsHz(setup.vowel, at)),
    [setup.pitch_hz, setup.vowel, at],
  );
  const { available } = useBuzz(on, setup.pitch_hz, amplitudes);
  return (
    <>
      <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
      <ToggleGroup
        label={p("heard")}
        labelPlacement="above"
        size="sm"
        value={heard}
        onChange={(v: "air" | "breath") => setHeard(v)}
        options={(["air", "breath"] as const).map((v) => ({ value: v, label: p(`heard_${v}`) }))}
      />
    </>
  );
}

function HeliumvoicePlay({ start, preview = false, paused = false }: { start: HeliumvoiceRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [chosen, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const setup = preview
    ? { ...chosen, share_pct: 50 - 50 * Math.cos((2 * Math.PI * clock) / PREVIEW_ROUND_S) }
    : chosen;
  const { gas, share_pct, vowel, pitch_hz } = setup;
  const shown = useMemo(() => figures({ gas, share_pct, vowel, pitch_hz }), [gas, share_pct, vowel, pitch_hz]);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => setSetup({ ...chosen, ...next });

  // A check case's "Set it up": its gas, the share and the vowel.
  useCheckSetting("heliumvoice", (setting) => {
    if (preview) return false;
    change({
      gas: GASES.find((g) => g === setting.gas) ?? chosen.gas,
      share_pct: settingNumber(setting, "share_pct", chosen.share_pct),
      vowel: VOWELS.find((v) => v === setting.vowel) ?? chosen.vowel,
    });
    return true;
  });

  // The preview's share in whole percent: a half flickering in its label reads as noise.
  const drawn = preview ? { ...setup, share_pct: Math.round(share_pct) } : setup;
  const scene = <TractView setup={drawn} shown={shown} clockS={clock / SLOWED} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.heliumvoice.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpectrumView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heliumvoice.spectrum.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HeliumvoiceControls setup={setup} onChange={change} />
          <HeliumvoiceSound setup={setup} by={shown.ratio} />
          <HeliumvoiceTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
