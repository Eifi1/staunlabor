import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MissingpieceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/missingpiece";
import { ExhibitFrame } from "./exhibit-frame";
import { heardPart } from "./missingpiece-beats";
import { MissingPieceComputed, MissingPieceModel, MissingPieceTrick } from "./missingpiece-sections";
import { useTuneSound } from "./missingpiece-sound";
import { TuneView, useNoteName } from "./missingpiece-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, TUNES, type GapFigures, type Setup, type Tune } from "./simulate/missingpiece";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const TUNE_NAMES: readonly Tune[] = ["ode", "twinkle", "scale", "pair", "dice"];
/** What one hears in the hole: nothing, the noise, or the note the model finds likeliest. */
type Filling = "silence" | "noise" | "guess";
const FILLINGS: readonly Filling[] = ["silence", "noise", "guess"];
/** As many notes on a side as there are: no tune of the page has more. */
const ALL = 14;

/** What a check case asks for, over the reader's setup. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    tune: TUNE_NAMES.find((tune) => tune === setting.tune) ?? current.tune,
    cut: settingNumber(setting, "cut", current.cut),
    before: settingNumber(setting, "before", current.before),
    after: settingNumber(setting, "after", current.after),
    fill: setting.fill === "silence" ? "silence" : "noise",
  };
}

/**
 * The missing piece one hears anyway (`experiments.missingpiece`): a note cut out of a tune, silence, noise or a guess in its place,
 * and how likely every note is there. From the browser port (`simulate/missingpiece.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing sounds until the reader asks, and nothing is
 * stored or sent.
 */
export function MissingpiecePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.missingpiece as MissingpieceRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="missingpiece"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.missingpiece.at.cough")}</p>
          <p>{t("experiments.missingpiece.at.try")}</p>
        </>
      }
      whatHappens={<MissingPieceModel />}
      computed={<MissingPieceComputed />}
      sweetSpot={<MissingPieceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TunePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tune with its hole and the moving mark, silent, for the overview. */
export function MissingpiecePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.missingpiece as MissingpieceRequest | undefined;
  return start ? <TunePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The status line: what the filling proves, whether a note is heard at all, and which one the model puts into the hole. */
function useStatus(setup: Setup, shown: GapFigures, filling: Filling): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const noteName = useNoteName();
  const share = (v: number) => (v < 0.001 ? `< ${formatNumber(0.1, 1, locale)}` : formatNumber(100 * v, 1, locale));
  const words: Record<string, string> = {
    note: noteName(shown.missing),
    guess: noteName(shown.guess),
    best: share(shown.guess_chance),
    share: share(shown.missing_chance),
    place: String(shown.place),
  };
  const s = (key: string) => t(`experiments.missingpiece.play.status.${key}`, words);
  const { from, to } = heardPart(setup);
  const verdict = shown.guess === shown.missing ? "right" : words.best === words.share ? "close" : "wrong";
  return [s(filling), ...(from === to ? [s("alone")] : []), s(verdict)].join(" ");
}

interface Controls {
  setup: Setup;
  onSetup: (next: Setup) => void;
}

/** Which tune, and what stands in its hole. */
function TuneChoices({
  setup,
  onSetup,
  filling,
  onFilling,
}: Controls & { filling: Filling; onFilling: (next: Filling) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.missingpiece.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("tune")}
        labelPlacement="above"
        overflow="wrap"
        size="sm"
        value={setup.tune}
        onChange={(tune: Tune) => onSetup({ ...setup, tune, cut: Math.min(setup.cut, TUNES[tune].length) })}
        options={TUNE_NAMES.map((value) => ({ value, label: p(`tunes.${value}`) }))}
      />
      <ToggleGroup
        label={p("filling")}
        labelPlacement="above"
        size="sm"
        value={filling}
        onChange={onFilling}
        options={FILLINGS.map((value) => ({ value, label: p(`fillings.${value}`) }))}
      />
    </>
  );
}

/** Which note is cut out, and how many are heard before and after it. */
function TuneSliders({ setup, onSetup }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.missingpiece.play.${key}`);
  const many = TUNES[setup.tune].length;
  const side = (key: "before" | "after", most: number) => (
    <SliderField
      label={p(key)}
      unit=""
      value={Math.min(setup[key], most)}
      min={0}
      max={Math.max(1, most)}
      step={1}
      digits={0}
      disabled={most === 0}
      hint={p(`${key}_hint`)}
      // At the end of the track all are heard, wherever the hole moves next.
      onChange={(v) => {
        const next = Math.max(0, Math.round(v));
        onSetup({ ...setup, [key]: next >= most ? ALL : next });
      }}
    />
  );
  return (
    <>
      <SliderField
        label={p("cut")}
        unit=""
        value={setup.cut}
        min={1}
        max={many}
        step={1}
        digits={0}
        hint={p("cut_hint")}
        onChange={(v) => onSetup({ ...setup, cut: Math.min(many, Math.max(1, Math.round(v))) })}
      />
      {side("before", setup.cut - 1)}
      {side("after", many - setup.cut)}
    </>
  );
}

/** The missing note's place among all, its surprise, and how well the noise would have hidden it or how clearly it stood in silence. */
function TuneTiles({ shown, filling }: { shown: GapFigures; filling: Filling }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.missingpiece.play.${key}`);
  // In silence the engine's figure is the negative of the note's height over the threshold: told as that, without a sign.
  const hidden =
    filling === "silence"
      ? { key: "over", label: p("over_tile"), value: -shown.spare_db, digits: 1, unit: "dB" }
      : { key: "spare", label: p("spare_tile"), value: shown.spare_db, digits: 1, unit: "dB" };
  return (
    <Figures
      tiles={[
        { key: "place", label: p("place_tile"), value: shown.place, digits: 0, unit: "" },
        { key: "bits", label: p("bits_tile"), value: shown.bits, digits: 2, unit: "bit" },
        ...(filling === "guess" ? [] : [hidden]),
      ]}
    />
  );
}

/** Where the round stands, ms: for the drawing as a state, for the sound, which reads it as it starts, as a ref. */
function useRound(running: boolean, length: number) {
  const [clock, setClock] = useState(0);
  const clockMs = useRef(0);
  const step = useCallback(
    (dt: number) => {
      clockMs.current = (clockMs.current + 1000 * dt) % length;
      setClock(clockMs.current);
    },
    [length],
  );
  useFrameLoop(running, step);
  // Fewer notes make a shorter round: the mark stays inside it, paused too.
  return { clock: clock % length, clockMs };
}

function TunePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [guessed, setGuessed] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const { clock, clockMs } = useRound(running, heardPart(setup).length);
  const shown = useMemo(() => figures(setup), [setup]);
  const guess = guessed ? shown.guess : null;
  const filling: Filling = guessed ? "guess" : setup.fill;
  const sound = useTuneSound(soundOn && !preview, running, setup, guess, clockMs);
  const says = useStatus(setup, shown, filling);

  useCheckSetting("missingpiece", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setGuessed(false);
    return true;
  });

  const scene = <TuneView setup={setup} shown={shown} guess={guess} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.missingpiece.play.${key}`);
  const many = TUNES[setup.tune].length;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button variant="secondary" size="sm" onClick={() => setSetup({ ...setup, cut: (setup.cut % many) + 1 })}>
            {p("next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <TuneChoices
            setup={setup}
            onSetup={setSetup}
            filling={filling}
            onFilling={(next) => {
              setGuessed(next === "guess");
              if (next !== "guess") setSetup({ ...setup, fill: next });
            }}
          />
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
        </div>
        <div className={SIDE.column}>
          <TuneSliders setup={setup} onSetup={setSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <TuneTiles shown={shown} filling={filling} />
        </div>
      </div>
    </WidgetCard>
  );
}
