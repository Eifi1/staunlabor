import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { IodineclockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/iodineclock";
import { ExhibitFrame } from "./exhibit-frame";
import { IodineclockComputed, IodineclockModel, IodineclockTrick } from "./iodineclock-sections";
import { BeakersView, timeParts, timeText } from "./iodineclock-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  figures,
  LEAST,
  MOST,
  MOST_HELPER,
  SEEN,
  WARMEST_C,
  type IodineclockFigures,
  type Setup,
} from "./simulate/iodineclock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock's paces: as it is, ten and sixty times as fast. */
const SPEEDS = [1, 10, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The run goes on past the later blue by this share, until it is dark. */
const PAST = 1.15;
/** The preview's still: the left beaker blue, the right one clear, s; and how long it shows the end, s of its clock. */
const PREVIEW_FROM_S = 110;
const PREVIEW_HOLD_S = 30;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

/** A time tile before its beaker is blue: the reader is asked to guess first. */
const UNKNOWN = { value: null, unit: "s", digits: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const runs = (shown: IodineclockFigures) => PAST * Math.max(shown.wait_s, shown.reference_s);

/**
 * Nothing, then blue (`experiments.iodineclock`): two beakers of the iodine clock, the reader's beside one to compare,
 * from the browser port (`simulate/iodineclock.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function IodineclockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (defaults.data?.iodineclock as IodineclockRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="iodineclock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.iodineclock.at.pour")}</p>
          <p>{t("experiments.iodineclock.at.history")}</p>
          <p>{t("experiments.iodineclock.at.you")}</p>
        </>
      }
      whatHappens={<IodineclockModel />}
      computed={<IodineclockComputed />}
      sweetSpot={<IodineclockTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IodineclockPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Both beakers waiting and turning, over and over, for the overview. */
export function IodineclockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.iodineclock as IodineclockRequest | undefined;
  return start ? <IodineclockPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(shown: IodineclockFigures, seconds: number): string {
  if (seconds <= 0) return "ready";
  const you = seconds >= shown.wait_s;
  const reference = seconds >= shown.reference_s;
  if (you && reference) return "both";
  if (you) return "you";
  return reference ? "reference" : "none";
}

/** How it stands, in words, and the numbers of the reader's beaker. */
function Readout({ shown, seconds }: { shown: IodineclockFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.iodineclock.play.${key}`, o);
  const once = (wait: number) => (seconds >= wait ? timeParts(wait) : UNKNOWN);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(shown, seconds)}`, {
          you: timeText(shown.wait_s, locale),
          reference: timeText(shown.reference_s, locale),
          ratio: formatSig(shown.ratio, locale, 2),
        })}
      </p>
      <Figures
        tiles={[
          { key: "wait", label: p("wait"), ...once(shown.wait_s) },
          { key: "reference", label: p("reference"), ...once(shown.reference_s) },
          { key: "rate", label: p("rate"), value: shown.rate, digits: 1, unit: "µmol/(l·s)", note: p("rate_note") },
          { key: "undone", label: p("undone"), value: shown.undone, digits: 0, unit: "µmol/l", note: p("undone_note") },
          { key: "seen", label: p("seen"), value: 1000 * SEEN, digits: 0, unit: "µmol/l" },
          { key: "turn", label: p("turn"), ...timeParts(shown.turn_s) },
        ]}
      />
    </>
  );
}

/** The four sliders: what is in the beaker, and how warm it is. */
function Mixture({ setup, change }: { setup: Setup; change: (part: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.iodineclock.play.${key}`);
  const amounts = [
    { key: "iodide", min: LEAST, max: MOST, digits: 1, step: 0.1 },
    { key: "persulfate", min: LEAST, max: MOST, digits: 1, step: 0.1 },
    { key: "thiosulfate", min: 0, max: MOST_HELPER, digits: 2, step: 0.01 },
  ] as const;
  return (
    <>
      {amounts.map(({ key, min, max, digits, step }) => (
        <SliderField
          key={key}
          label={p(key)}
          unit="mmol/l"
          value={setup[key]}
          min={min}
          max={max}
          step={step}
          digits={digits}
          hint={p(`${key}_hint`)}
          readoutClassName="w-40"
          onChange={(v) => change({ [key]: clamp(v, min, max) })}
        />
      ))}
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={setup.celsius}
        min={COLDEST_C}
        max={WARMEST_C}
        step={0.05}
        digits={1}
        onChange={(v) => change({ celsius: clamp(v, COLDEST_C, WARMEST_C) })}
      />
    </>
  );
}

function IodineclockPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speed, setSpeed] = useState<Speed>(10);
  /** The beakers' own time since pouring together, s. */
  const [seconds, setSeconds] = useState(preview ? PREVIEW_FROM_S : 0);
  const shown = useMemo(() => figures(setup), [setup]);
  const end = runs(shown);
  const done = seconds >= end;

  useFrameLoop(running && (preview || !done), (dt) => {
    const next = seconds + speed * Math.min(dt, MOST_FRAME_S);
    if (preview) setSeconds(next > end + PREVIEW_HOLD_S ? 0 : next);
    else setSeconds(Math.min(next, end));
  });

  /** Starts from pouring together: in motion, or for reduced motion straight at the end. */
  const begin = (of: IodineclockFigures) => {
    const moves = startsRunning();
    setSeconds(moves ? 0 : runs(of));
    setRunning(moves);
  };
  const run = (on: boolean) => {
    if (!on) setRunning(false);
    else if (seconds > 0 && !done) setRunning(true);
    else begin(shown);
  };
  const restart = () => {
    setSeconds(0);
    setRunning(false);
  };
  /** Another mixture is poured together anew. */
  const change = (part: Partial<Setup>) => {
    restart();
    onSetup?.({ ...setup, ...part });
  };

  useCheckSetting("iodineclock", (setting) => {
    if (preview || !onSetup) return false;
    const next: Setup = {
      iodide: settingNumber(setting, "iodide", setup.iodide),
      persulfate: settingNumber(setting, "persulfate", setup.persulfate),
      thiosulfate: settingNumber(setting, "thiosulfate", setup.thiosulfate),
      celsius: settingNumber(setting, "celsius", setup.celsius),
    };
    onSetup(next);
    begin(figures(next));
    return true;
  });

  const scene = <BeakersView setup={setup} seconds={seconds} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.iodineclock.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} started={seconds > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={restart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => `${s}×`} />
        </div>
        <figure className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-2`}>
          {scene}
          <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
        </figure>
        <div className={SIDE.column}>
          <Mixture setup={setup} change={change} />
          <Readout shown={shown} seconds={seconds} />
        </div>
      </div>
    </WidgetCard>
  );
}
