import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SeismometerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/seismometer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SeismometerComputed, SeismometerModel, SeismometerTrick } from "./seismometer-sections";
import { InstrumentView, ResponseChart, StripView } from "./seismometer-views";
import {
  AMPLITUDE_MM,
  DAMPING,
  GROUND_S,
  OWN_S,
  PAPER_MM,
  REST,
  STEP_S,
  advance,
  figures,
  type Moment,
  type SeismoFigures,
  type Setup,
} from "./simulate/seismometer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A sample of the strip every so many steps, and how many the strip holds: 12 s. */
const SAMPLE_STEPS = 8;
const SAMPLE_S = SAMPLE_STEPS * STEP_S;
const SAMPLES = 750;
const STRIP_S = SAMPLES * SAMPLE_S;
/** A frame counts for this much at most, s: a tab that slept does not catch up. */
const LONGEST_FRAME_S = 0.1;
/** Within this share of the floor's swing the pen's is called as large. */
const TRUE_TO = 0.05;
/**
 * The pen is off the floor by the mass's own movement: from this share of the floor's way on, a swing of the right size
 * comes so much earlier or later that the strip's two lines do not lie on each other.
 */
const LATE_FROM = 0.5;
const TICKS_S = [0.2, 0.5, 1, 2, 5, 10] as const;
const ON_CHART = ["paper", "mass"] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const HEIGHT_MM = [-AMPLITUDE_MM[1], AMPLITUDE_MM[1]] as const;

/** The instrument now, the strip behind it, and the time not yet stepped, s. */
interface Play {
  now: Moment;
  floor: number[];
  written: number[];
  spare: number;
}

const BLANK: Play = { now: REST, floor: [0], written: [0], spare: 0 };

/** The play `count` samples on. */
function follow(setup: Setup, play: Play, count: number, target: number, spare = 0): Play {
  const floor = [...play.floor];
  const written = [...play.written];
  let { now } = play;
  for (let i = 0; i < count; i++) {
    now = advance(setup, now, SAMPLE_STEPS, target);
    floor.push(now.floor_mm);
    written.push(now.written_mm);
  }
  return { now, floor: floor.slice(-SAMPLES), written: written.slice(-SAMPLES), spare };
}

/** The strip written from rest to its end. */
const full = (setup: Setup, target = 0) => follow(setup, BLANK, SAMPLES, target);

/** As many decimals as a length in mm needs to say something. */
const digitsOf = (v: number) => (v >= 0.95 ? 1 : v >= 0.095 ? 2 : 3);

/**
 * The mass that stays put (`experiments.seismometer`): a weight on a soft spring in a frame that shakes with the floor,
 * its pen on the frame's paper, from the browser port (`simulate/seismometer.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SeismometerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seismometer as SeismometerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="seismometer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.seismometer.at.instrument")}</p>
          <p>{t("experiments.seismometer.at.page")}</p>
        </>
      }
      whatHappens={<SeismometerModel />}
      computed={<SeismometerComputed />}
      sweetSpot={<SeismometerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SeismometerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The instrument on its swinging floor, for the overview. */
export function SeismometerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.seismometer as SeismometerRequest | undefined;
  return start ? <SeismometerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the pen makes of this floor, once settled. */
function useStatus(setup: Setup, shown: SeismoFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  if (setup.shake === "hand") return t("experiments.seismometer.play.status.hand");
  const { paper, written_mm, mass_mm } = shown;
  const sized = mass_mm > LATE_FROM * setup.amplitude_mm ? "late" : "true";
  const kind = written_mm > PAPER_MM ? "off" : paper > 1 + TRUE_TO ? "more" : paper < 1 - TRUE_TO ? "less" : sized;
  const mm = (v: number) => formatNumber(v, digitsOf(v), locale);
  return t(`experiments.seismometer.play.status.${kind}`, {
    written: mm(written_mm),
    floor: mm(setup.amplitude_mm),
    mass: mm(mass_mm),
  });
}

/** The floor: its swing, or the height the hand holds it at; then the instrument. */
function SeismometerSliders({
  setup,
  target,
  onChange,
  onHand,
}: {
  setup: Setup;
  target: number;
  onChange: (next: Partial<Setup>) => void;
  onHand: (mm: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.seismometer.play.${key}`);
  return (
    <>
      {setup.shake === "wave" ? (
        <>
          <SliderField
            label={p("ground")}
            unit="s"
            value={setup.ground_s}
            min={GROUND_S[0]}
            max={GROUND_S[1]}
            step={0.1}
            digits={1}
            log
            hint={p("ground_hint")}
            onChange={(v) => onChange({ ground_s: clamp(v, GROUND_S) })}
          />
          <SliderField
            label={p("amplitude")}
            unit="mm"
            value={setup.amplitude_mm}
            min={AMPLITUDE_MM[0]}
            max={AMPLITUDE_MM[1]}
            step={0.5}
            digits={1}
            hint={p("amplitude_hint")}
            onChange={(v) => onChange({ amplitude_mm: clamp(v, AMPLITUDE_MM) })}
          />
        </>
      ) : (
        <SliderField
          label={p("height")}
          unit="mm"
          value={target}
          min={HEIGHT_MM[0]}
          max={HEIGHT_MM[1]}
          step={0.5}
          digits={1}
          hint={p("height_hint")}
          onChange={onHand}
        />
      )}
      <SliderField
        label={p("own")}
        unit="s"
        value={setup.own_s}
        min={OWN_S[0]}
        max={OWN_S[1]}
        step={0.1}
        digits={1}
        log
        hint={p("own_hint")}
        onChange={(v) => onChange({ own_s: clamp(v, OWN_S) })}
      />
      <SliderField
        label={p("damping")}
        unit="%"
        value={100 * setup.damping}
        min={100 * DAMPING[0]}
        max={100 * DAMPING[1]}
        step={5}
        digits={0}
        hint={p("damping_hint")}
        onChange={(v) => onChange({ damping: clamp(v / 100, DAMPING) })}
      />
    </>
  );
}

function SeismometerTiles({ setup, shown }: { setup: Setup; shown: SeismoFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.seismometer.play.${key}`);
  const { written_mm, mass_mm, floor_m_s2 } = shown;
  const settled = [
    { key: "written", label: p("written"), value: written_mm, digits: digitsOf(written_mm), unit: "mm" },
    { key: "mass", label: p("mass"), value: mass_mm, digits: digitsOf(mass_mm), unit: "mm" },
    { key: "accel", label: p("accel"), value: floor_m_s2, digits: floor_m_s2 < 0.095 ? 4 : 2, unit: "m/s²" },
  ];
  return (
    <Figures
      tiles={[
        ...(setup.shake === "wave" ? settled : []),
        { key: "next", label: p("next"), value: 100 * shown.next_swing, digits: 1, unit: "%" },
        { key: "string", label: p("string"), value: shown.string_m, digits: digitsOf(shown.string_m), unit: "m" },
      ]}
    />
  );
}

function SeismometerPlay({ start, preview = false, paused = false }: { start: SeismometerRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [target, setTarget] = useState(0);
  const [play, setPlay] = useState<Play>(() => full(start));
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const due = play.spare + Math.min(LONGEST_FRAME_S, dt);
    const count = Math.floor(due / SAMPLE_S);
    setPlay(count ? follow(setup, play, count, target, due - count * SAMPLE_S) : { ...play, spare: due });
  });

  /** A slider: a floor that swings by itself is written anew at once, one in the hand goes on. */
  const change = (next: Partial<Setup>) => {
    const changed = { ...setup, ...next };
    setSetup(changed);
    if (changed.shake === "wave") setPlay(full(changed));
  };
  const choose = (shake: Setup["shake"]) => {
    const changed = { ...setup, shake };
    setSetup(changed);
    setTarget(0);
    setPlay(shake === "wave" ? full(changed) : BLANK);
  };
  /** The hand takes the floor, wherever it was, and wants it `mm` high. */
  const hand = (mm: number) => {
    if (setup.shake === "wave") choose("hand");
    setTarget(clamp(mm, HEIGHT_MM));
    setRunning(true);
  };
  const jerk = () => hand(setup.shake === "hand" && target > 0 ? 0 : setup.amplitude_mm);

  // A check case's "Set it up": the floor and the instrument, the whole strip written; a hand's case is one jerk.
  useCheckSetting("seismometer", (setting) => {
    if (preview) return false;
    const n = (key: "ground_s" | "amplitude_mm" | "own_s" | "damping") => settingNumber(setting, key, setup[key]);
    const asked: Setup = {
      shake: setting.shake === "hand" ? "hand" : "wave",
      ground_s: n("ground_s"),
      amplitude_mm: n("amplitude_mm"),
      own_s: n("own_s"),
      damping: n("damping"),
    };
    const at = asked.shake === "hand" ? asked.amplitude_mm : 0;
    setSetup(asked);
    setTarget(at);
    setPlay(full(asked, at));
    setRunning(false);
    return true;
  });

  const scene = (
    <InstrumentView
      now={play.now}
      written={play.written}
      sampleS={SAMPLE_S}
      from={setup.shake === "hand" ? play.now.floor_mm : 0}
      onHand={preview ? undefined : hand}
    />
  );
  if (preview) return scene;

  const p = (key: string) => t(`experiments.seismometer.play.${key}`);
  const restart = () => {
    setTarget(0);
    setPlay(BLANK);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={jerk}>
            {p("jerk")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("shake")}
            labelPlacement="above"
            size="sm"
            value={setup.shake}
            onChange={choose}
            options={[
              { value: "wave", label: p("wave") },
              { value: "hand", label: p("hand") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seismometer.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <StripView floor={play.floor} written={play.written} samples={SAMPLES} seconds={STRIP_S} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seismometer.strip.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ResponseChart
              own_s={setup.own_s}
              damping={setup.damping}
              ticks={TICKS_S}
              most={20}
              curves={ON_CHART}
              now={setup.shake === "wave" ? setup.ground_s : null}
              words={{
                label: t("experiments.seismometer.view_chart"),
                foot: t("experiments.seismometer.chart.foot"),
              }}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.seismometer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SeismometerSliders setup={setup} target={target} onChange={change} onHand={hand} />
          <SeismometerTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
