import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ClarinetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ClarinetComputed, ClarinetModel, ClarinetTrick } from "./clarinet-sections";
import { ReedChart, TubesView } from "./clarinet-views";
import { useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/clarinet";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COMPARED_M,
  HARDEST,
  LONGEST_M,
  NARROWEST,
  SHORTEST_M,
  SOFTEST,
  TUBES,
  WIDEST,
  figures,
  type ClarinetFigures,
  type Setup,
  type Tube,
} from "./simulate/clarinet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing's clock: this many times slower than the sound. */
const SLOWER = 800;
/** The clarinet cut to half: as low as the flute. */
const HALF_M = COMPARED_M / 2;
/** Two tones this close, in semitones, are called the same. */
const SAME = 0.05;
/** The odd partials the clarinet's sound is put together from: 1, 3, 5, 7 and 9. */
const ODD = [0, 2, 4, 6, 8];
/** A swing in the mouthpiece as large as this is played at full voice. */
const FULL_SWING = 1.2;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Why the clarinet sounds so low (`experiments.clarinet`): a puff of air running to and fro in a flute, a clarinet and a
 * cone of one length, and the reed that keeps the clarinet's going, from the browser port (`simulate/clarinet.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ClarinetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.clarinet as ClarinetRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="clarinet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.clarinet.at.tubes")}</p>
          <p>{t("experiments.clarinet.at.puff")}</p>
        </>
      }
      whatHappens={<ClarinetModel />}
      computed={<ClarinetComputed />}
      sweetSpot={<ClarinetTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ClarinetPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The page's three tubes with their puffs running, for the overview. */
export function ClarinetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.clarinet as ClarinetRequest | undefined;
  return start ? <ClarinetPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: whether the reed keeps a tone going and, if so, how it lies against the flute's. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: ClarinetFigures, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.clarinet.play.status.${key}`, values);
  if (shown.state === "hiss") return s("hiss", { least: n(100 * shown.threshold, 0) });
  if (shown.state === "shut") return s("shut");
  const values = {
    hz: n(shown.tone_hz, 0),
    flute: n(shown.flute_hz, 0),
    steps: n(Math.abs(shown.below_semitones), 1),
  };
  if (Math.abs(shown.below_semitones) < SAME) return s("same", values);
  return s(shown.below_semitones > 0 ? "lower" : "higher", values);
}

/** The figures under the controls. */
function ClarinetTiles({ shown }: { shown: ClarinetFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.clarinet.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "tone", label: p("tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
        { key: "next", label: p("next"), value: shown.next_hz, digits: 1, unit: "Hz" },
        { key: "flute", label: p("flute"), value: shown.flute_hz, digits: 1, unit: "Hz" },
        { key: "flute_next", label: p("flute_next"), value: shown.flute_next_hz, digits: 1, unit: "Hz" },
        { key: "least", label: p("least"), value: 100 * shown.threshold, digits: 1, unit: "%" },
        { key: "swing", label: p("swing"), value: 100 * shown.swing, digits: 0, unit: "%" },
        { key: "shut", label: p("shut"), value: 100 * shown.shut_share, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The voices the reader hears: the clarinet's odd partials as strong as the reed makes them, or one plain tone. */
function voicesOf(heard: Tube, shown: ClarinetFigures) {
  if (heard !== "clarinet") return [{ hz: shown.flute_hz, level: 1 }];
  if (shown.state !== "sounds") return [];
  const loud = Math.min(1, shown.swing / FULL_SWING);
  return ODD.map((k) => ({ hz: (k + 1) * shown.tone_hz, level: loud * shown.partials[k] }));
}

/** The clarinet's length, the breath, the reed and the sound, in the column beside the views. */
function ClarinetControls({
  setup,
  onSetup,
  shown,
  heard,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ClarinetFigures;
  heard: Tube;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.clarinet.play.${key}`);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const voices = useMemo(() => voicesOf(heard, shown), [heard, shown]);
  const sound = useGlidingTones(soundOn, voices, volume / 100, ODD.length);
  return (
    <>
      <SliderField
        label={p("length")}
        unit="cm"
        value={setup.length_m * 100}
        min={SHORTEST_M * 100}
        max={LONGEST_M * 100}
        step={1}
        digits={0}
        marks={[30, 60]}
        hint={p("length_hint")}
        onChange={(v) => onSetup({ ...setup, length_m: clamp(v / 100, SHORTEST_M, LONGEST_M) })}
      />
      <SliderField
        label={p("blow")}
        unit="%"
        value={setup.blow * 100}
        min={SOFTEST * 100}
        max={HARDEST * 100}
        step={1}
        digits={0}
        marks={[100]}
        hint={p("blow_hint")}
        onChange={(v) => onSetup({ ...setup, blow: clamp(v / 100, SOFTEST, HARDEST) })}
      />
      <SliderField
        label={p("opening")}
        unit=""
        value={setup.opening}
        min={NARROWEST}
        max={WIDEST}
        step={0.01}
        digits={2}
        hint={p("opening_hint")}
        onChange={(v) => onSetup({ ...setup, opening: clamp(v, NARROWEST, WIDEST) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <SoundSwitch checked={soundOn} onChange={setSound} available={sound.available} hint={p("sound_hint")} />
      {soundOn && (
        <SliderField
          label={p("loud")}
          unit="%"
          value={volume}
          min={0}
          max={100}
          step={5}
          digits={0}
          onChange={(v) => setVolume(clamp(v, 0, 100))}
        />
      )}
      <ClarinetTiles shown={shown} />
    </>
  );
}

function ClarinetPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seconds, setSeconds] = useState(0);
  const [heard, setHeard] = useState<Tube>("clarinet");
  useFrameLoop(running, (dt) => setSeconds((s) => s + dt / SLOWER));
  // The reed's time loop: only when the reader has changed something, not at every frame.
  const shown = useMemo(() => figures(setup), [setup]);

  /** A new length starts the puffs anew, or they would jump to another place in the tube. */
  const change = (next: Setup) => {
    if (next.length_m !== setup.length_m) setSeconds(0);
    onSetup?.(next);
  };

  // A check case's "Set it up": its length, breath and reed.
  useCheckSetting("clarinet", (setting) => {
    if (preview || !onSetup) return false;
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    change({ length_m: n("length_m"), blow: n("blow"), opening: n("opening") });
    setHeard("clarinet");
    return true;
  });

  const scene = <TubesView lengthM={setup.length_m} seconds={seconds} heard={heard} />;
  if (preview || !onSetup) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.clarinet.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={seconds > 0} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.length_m === HALF_M}
            onClick={() => change({ ...setup, length_m: HALF_M })}
          >
            {p("to_half")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.length_m === COMPARED_M}
            onClick={() => change({ ...setup, length_m: COMPARED_M })}
          >
            {p("to_same")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("heard")}
            labelPlacement="above"
            size="sm"
            value={heard}
            onChange={(v: Tube) => setHeard(v)}
            options={TUBES.map((name) => ({ value: name, label: p(`tubes.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { times: String(SLOWER) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ReedChart shown={shown} blow={setup.blow} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.clarinet.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ClarinetControls setup={setup} onSetup={change} shown={shown} heard={heard} />
        </div>
      </div>
    </WidgetCard>
  );
}
