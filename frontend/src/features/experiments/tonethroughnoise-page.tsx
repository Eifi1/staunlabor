import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TonethroughnoiseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tonethroughnoise";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLEAR_MS,
  figures,
  FILLS,
  GAP_MS,
  NOISE_DB,
  NOISE_HZ,
  TONE_DB,
  TONE_HZ,
  WIDE_OCT,
  type Fill,
  type Setup,
  type ToneFigures,
} from "./simulate/tonethroughnoise";
import { SIDE } from "./stage";
import { rounds } from "./tonethroughnoise-rounds";
import { ToneThroughNoiseComputed, ToneThroughNoiseModel, ToneThroughNoiseTrick } from "./tonethroughnoise-sections";
import { useGapSound } from "./tonethroughnoise-sound";
import { LimitView, RoundsView } from "./tonethroughnoise-views";
import { useExperimentsDefaults } from "./use-experiments";

/** What the tone does in the gap: it is cut out, or it goes on under what fills it. */
type InGap = "cut" | "through";
const IN_GAP: readonly InGap[] = ["cut", "through"];
/** The noise that misses the tone: an octave above it. */
const HIGH_HZ = 2 * TONE_HZ;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What a check case asks for, over the reader's setup. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    fill: FILLS.find((fill) => fill === setting.fill) ?? current.fill,
    tone_db: settingNumber(setting, "tone_db", current.tone_db),
    noise_db: settingNumber(setting, "noise_db", current.noise_db),
    noise_hz: settingNumber(setting, "noise_hz", current.noise_hz),
    wide_oct: settingNumber(setting, "wide_oct", current.wide_oct),
    gap_ms: settingNumber(setting, "gap_ms", current.gap_ms),
  };
}

/**
 * The tone behind the noise (`experiments.tonethroughnoise`): a tone with gaps, noise in them, and whether one hears the
 * tone go on. From the browser port (`simulate/tonethroughnoise.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults. Nothing sounds until the reader asks, and nothing is stored or sent.
 */
export function TonethroughnoisePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.tonethroughnoise as TonethroughnoiseRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="tonethroughnoise"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tonethroughnoise.at.gap")}</p>
          <p>{t("experiments.tonethroughnoise.at.try")}</p>
        </>
      }
      whatHappens={<ToneThroughNoiseModel />}
      computed={<ToneThroughNoiseComputed />}
      sweetSpot={<ToneThroughNoiseTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TonePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The rounds with their moving mark, silent, for the overview. */
export function TonethroughnoisePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tonethroughnoise as TonethroughnoiseRequest | undefined;
  return start ? <TonePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The status line's key and its number: what the model says one hears in the gap, and by how much. */
function statusOf(setup: Setup, shown: ToneFigures, inGap: InGap, db: (v: number) => string): [string, string] {
  if (inGap === "through") return [shown.state === "gap" ? "real_heard" : "real_hidden", db(shown.louder_db)];
  if (setup.fill === "silence") return ["silence", ""];
  return [shown.state, db(Math.abs(shown.spare_db))];
}

interface Controls {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** What fills the gap, and what the tone does in it. */
function GapChoices({ setup, onSetup, inGap, onInGap }: Controls & { inGap: InGap; onInGap: (next: InGap) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tonethroughnoise.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("fill")}
        labelPlacement="above"
        size="sm"
        value={setup.fill}
        onChange={(fill: Fill) => onSetup({ ...setup, fill })}
        options={FILLS.map((value) => ({ value, label: p(`fills.${value}`) }))}
      />
      <ToggleGroup
        label={p("in_gap")}
        labelPlacement="above"
        size="sm"
        value={inGap}
        onChange={onInGap}
        options={IN_GAP.map((value) => ({ value, label: p(`in_gaps.${value}`) }))}
      />
    </>
  );
}

function ToneSliders({ setup, onSetup }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tonethroughnoise.play.${key}`);
  const silent = setup.fill === "silence";
  return (
    <>
      <SliderField
        label={p("tone_db")}
        unit="dB"
        value={setup.tone_db}
        min={TONE_DB[0]}
        max={TONE_DB[1]}
        step={1}
        digits={0}
        hint={p("tone_db_hint")}
        onChange={(v) => onSetup({ ...setup, tone_db: clamp(v, TONE_DB) })}
      />
      <SliderField
        label={p("noise_db")}
        unit="dB"
        value={setup.noise_db}
        min={NOISE_DB[0]}
        max={NOISE_DB[1]}
        step={1}
        digits={0}
        disabled={silent}
        hint={p("noise_db_hint")}
        onChange={(v) => onSetup({ ...setup, noise_db: clamp(v, NOISE_DB) })}
      />
      <SliderField
        label={p("noise_hz")}
        unit="Hz"
        value={setup.noise_hz}
        min={NOISE_HZ[0]}
        max={NOISE_HZ[1]}
        step={10}
        digits={0}
        log
        marks={[TONE_HZ]}
        disabled={silent}
        hint={p("noise_hz_hint")}
        onChange={(v) => onSetup({ ...setup, noise_hz: Math.round(clamp(v, NOISE_HZ)) })}
      />
      <SliderField
        label={p("wide_oct")}
        unit={p("octaves")}
        value={setup.wide_oct}
        min={WIDE_OCT[0]}
        max={WIDE_OCT[1]}
        step={0.1}
        digits={1}
        disabled={silent}
        hint={p("wide_oct_hint")}
        onChange={(v) => onSetup({ ...setup, wide_oct: clamp(Math.round(10 * v) / 10, WIDE_OCT) })}
      />
      <SliderField
        label={p("gap_ms")}
        unit="ms"
        value={setup.gap_ms}
        min={GAP_MS[0]}
        max={GAP_MS[1]}
        step={10}
        digits={0}
        marks={[CLEAR_MS[1]]}
        hint={p("gap_ms_hint")}
        onChange={(v) => onSetup({ ...setup, gap_ms: Math.round(clamp(v, GAP_MS)) })}
      />
    </>
  );
}

/** The limit, how far below it the tone lies, and what the tone would add in the ear. */
function ToneTiles({ shown }: { shown: ToneFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tonethroughnoise.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "limit", label: p("limit_tile"), value: shown.limit_db, digits: 1, unit: "dB" },
        { key: "spare", label: p("spare_tile"), value: shown.spare_db, digits: 1, unit: "dB" },
        { key: "louder", label: p("louder_tile"), value: shown.louder_db, digits: 2, unit: "dB" },
      ]}
    />
  );
}

/** Where the rounds stand, ms: for the drawing as a state, for the sound, which reads it as it starts, as a ref. */
function useRounds(running: boolean, gapMs: number) {
  const [clock, setClock] = useState(0);
  const clockMs = useRef(0);
  const { length } = rounds(gapMs);
  const step = useCallback(
    (dt: number) => {
      clockMs.current = (clockMs.current + 1000 * dt) % length;
      setClock(clockMs.current);
    },
    [length],
  );
  useFrameLoop(running, step);
  // A shorter gap makes shorter rounds: the mark stays inside them, paused too.
  return { clock: clock % length, clockMs };
}

function TonePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [inGap, setInGap] = useState<InGap>("cut");
  const [soundOn, setSoundOn] = useState(false);
  const { clock, clockMs } = useRounds(running, setup.gap_ms);
  const through = inGap === "through";
  const sound = useGapSound(soundOn && !preview, running, setup, through, clockMs);
  const shown = figures(setup);

  useCheckSetting("tonethroughnoise", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setInGap("cut");
    return true;
  });

  const scene = <RoundsView setup={setup} through={through} clock={clock} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.tonethroughnoise.play.${key}`, o);
  const db = (v: number) => formatNumber(v, v < 1 ? 2 : 1, locale);
  const [says, value] = statusOf(setup, shown, inGap, db);
  // How long the gap is matters only where the model has the tone go on.
  const long = !through && shown.state !== "gap" && !shown.clear;
  const high = setup.fill === "noise" && setup.noise_hz === HIGH_HZ;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSetup({ ...setup, fill: "noise", noise_hz: high ? TONE_HZ : HIGH_HZ })}
          >
            {p(high ? "back" : "high")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <GapChoices setup={setup} onSetup={setSetup} inGap={inGap} onInGap={setInGap} />
          <SoundSwitch
            checked={soundOn}
            onChange={(on) => {
              setSoundOn(on);
              if (on) setRunning(true);
            }}
            available={sound.available}
            hint={p("sound_hint")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <LimitView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tonethroughnoise.limit.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToneSliders setup={setup} onSetup={setSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${says}`, { db: value })}
            {long && ` ${p("status.long")}`}
          </p>
          <ToneTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
