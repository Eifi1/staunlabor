import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SingersformantRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/singersformant";
import { ExhibitFrame } from "./exhibit-frame";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CENTRE_HZ,
  CLEAR_DB,
  figures,
  ORCHESTRA_DB,
  PITCH_HZ,
  SINGING_HZ,
  SPAN_HZ,
  SPEAKING_HZ,
  VOICE_DB,
  type Setup,
  type SingerFigures,
} from "./simulate/singersformant";
import { SingersFormantComputed, SingersFormantModel, SingersFormantTrick } from "./singersformant-sections";
import { useStageSound } from "./singersformant-sound";
import { SpectrumView } from "./singersformant-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the upper three resonances stand: as in speech, or drawn together as a bass sang. */
type Way = "speaking" | "singing";
const WAYS: readonly Way[] = ["speaking", "singing"];
const UPPER: Record<Way, readonly [number, number]> = { speaking: SPEAKING_HZ, singing: SINGING_HZ };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's setup. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    voice_db: settingNumber(setting, "voice_db", current.voice_db),
    orchestra_db: settingNumber(setting, "orchestra_db", current.orchestra_db),
    pitch_hz: settingNumber(setting, "pitch_hz", current.pitch_hz),
    centre_hz: settingNumber(setting, "centre_hz", current.centre_hz),
    span_hz: settingNumber(setting, "span_hz", current.span_hz),
  };
}

/**
 * One voice against the orchestra (`experiments.singersformant`): a vowel's partials over an orchestra's average spectrum, and
 * what drawing three resonances together does. From the browser port (`simulate/singersformant.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing sounds until the reader asks, nothing is stored.
 */
export function SingersformantPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.singersformant as SingersformantRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="singersformant"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.singersformant.at.stage")}</p>
          <p>{t("experiments.singersformant.at.try")}</p>
        </>
      }
      whatHappens={<SingersFormantModel />}
      computed={<SingersFormantComputed />}
      sweetSpot={<SingersFormantTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SingerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** How long the preview takes from speech's resonances to the singer's and back, s. */
const SWING_S = 8;

/** The resonances drawn together and let go again, silent, for the overview. */
export function SingersformantPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.singersformant as SingersformantRequest | undefined;
  // Held still it shows the voice at its best.
  const [clock, setClock] = useState(SWING_S / 2);
  useFrameLoop(
    !paused,
    useCallback((dt: number) => setClock((at) => (at + dt) % SWING_S), []),
  );
  if (!start) return <PreviewPending />;
  const share = (1 - Math.cos((2 * Math.PI * clock) / SWING_S)) / 2;
  const [centre_hz, span_hz] = SPEAKING_HZ.map((from, i) => from + share * (SINGING_HZ[i] - from));
  return <SpectrumView setup={{ ...start, centre_hz, span_hz }} />;
}

interface Controls {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

function SingerSliders({ setup, onSetup }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.singersformant.play.${key}`);
  return (
    <>
      <SliderField
        label={p("span_hz")}
        unit="Hz"
        value={setup.span_hz}
        min={SPAN_HZ[0]}
        max={SPAN_HZ[1]}
        step={10}
        digits={0}
        marks={[SINGING_HZ[1]]}
        hint={p("span_hz_hint")}
        onChange={(v) => onSetup({ ...setup, span_hz: Math.round(clamp(v, SPAN_HZ)) })}
      />
      <SliderField
        label={p("centre_hz")}
        unit="Hz"
        value={setup.centre_hz}
        min={CENTRE_HZ[0]}
        max={CENTRE_HZ[1]}
        step={10}
        digits={0}
        marks={[SINGING_HZ[0]]}
        hint={p("centre_hz_hint")}
        onChange={(v) => onSetup({ ...setup, centre_hz: Math.round(clamp(v, CENTRE_HZ)) })}
      />
      <SliderField
        label={p("voice_db")}
        unit="dB"
        value={setup.voice_db}
        min={VOICE_DB[0]}
        max={VOICE_DB[1]}
        step={1}
        digits={0}
        hint={p("voice_db_hint")}
        onChange={(v) => onSetup({ ...setup, voice_db: clamp(v, VOICE_DB) })}
      />
      <SliderField
        label={p("orchestra_db")}
        unit="dB"
        value={setup.orchestra_db}
        min={ORCHESTRA_DB[0]}
        max={ORCHESTRA_DB[1]}
        step={1}
        digits={0}
        hint={p("orchestra_db_hint")}
        onChange={(v) => onSetup({ ...setup, orchestra_db: clamp(v, ORCHESTRA_DB) })}
      />
      <SliderField
        label={p("pitch_hz")}
        unit="Hz"
        value={setup.pitch_hz}
        min={PITCH_HZ[0]}
        max={PITCH_HZ[1]}
        step={1}
        digits={0}
        hint={p("pitch_hz_hint")}
        onChange={(v) => onSetup({ ...setup, pitch_hz: Math.round(clamp(v, PITCH_HZ)) })}
      />
    </>
  );
}

/** The best partial below and above 2 kHz against the orchestra, the level needed, and Sundberg's measure. */
function SingerTiles({ shown }: { shown: SingerFigures }) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.singersformant.play.${key}`, o);
  return (
    <Figures
      tiles={[
        { key: "low", label: p("low_tile"), value: shown.low_db, digits: 1, unit: "dB" },
        { key: "high", label: p("high_tile"), value: shown.high_db, digits: 1, unit: "dB" },
        { key: "needed", label: p("needed_tile"), value: shown.needed_db, digits: 1, unit: "dB" },
        {
          key: "excess",
          label: p("excess_tile"),
          value: shown.excess_db,
          digits: 1,
          unit: "dB",
          note: p(shown.ringing ? "excess_enough" : "excess_little", { db: String(CLEAR_DB) }),
        },
      ]}
    />
  );
}

/** The status line's key and its number: which partials reach the orchestra, and by how much, or how much is missing. */
function statusOf(setup: Setup, shown: SingerFigures): [string, number] {
  const spare = setup.voice_db - shown.needed_db;
  if (shown.heard_low > 0) return [shown.heard_high > 0 ? "both" : "low", spare];
  return shown.heard_high > 0 ? ["high", spare] : ["none", -spare];
}

function SingerPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>(start);
  const [soundOn, setSoundOn] = useState(false);
  const sound = useStageSound(soundOn, setup);
  const shown = figures(setup);

  useCheckSetting("singersformant", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.singersformant.play.${key}`, o);
  const way = WAYS.find((w) => UPPER[w][0] === setup.centre_hz && UPPER[w][1] === setup.span_hz) ?? null;
  const [says, by] = statusOf(setup, shown);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            value={way ?? ""}
            onChange={(next: string) => {
              const [centre_hz, span_hz] = UPPER[next === "singing" ? "singing" : "speaking"];
              setSetup({ ...setup, centre_hz, span_hz });
            }}
            options={WAYS.map((value) => ({ value, label: p(`ways.${value}`) }))}
          />
          <SoundSwitch checked={soundOn} onChange={setSoundOn} available={sound.available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SpectrumView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SingerSliders setup={setup} onSetup={setSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${says}`, { db: formatNumber(by, by < 0.1 ? 2 : 1, locale) })}
          </p>
          <SingerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
