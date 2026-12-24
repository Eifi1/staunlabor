import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { XylophoneRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { HIGHEST_PLAYED_HZ, useGlidingTones, type Voice } from "./doppler-sound";
import { CHECKS } from "./checks/xylophone";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BARS,
  DECREMENT,
  LEAD_M,
  MELODIES,
  MODES,
  SPACING_M,
  figures,
  frequencyHz,
  noteLengthM,
  ratio,
  rolledM,
  shares,
  swings,
  type Bar,
  type Run,
  type XylophoneFigures,
} from "./simulate/xylophone";
import { SIDE } from "./stage";
import { XylophoneControls, type Setup } from "./xylophone-controls";
import { XylophoneComputed, XylophoneModel, XylophoneTrick } from "./xylophone-sections";
import { BarView, RunView, SpectrumView } from "./xylophone-views";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** What the clock counts from: a blow on the bar, or the ball let go. */
type Event = "strike" | "roll";

/** The clock runs on this long after the last blow, s: the bar fades. */
const RING_S = 1.5;
/** The preview lets the ball go again this long after its last bar, s. */
const PREVIEW_REST_S = 1;
/** The longest step the clock takes between two frames, s: real time up to
 *  this, so a slow phone still plays the tune in time, as on Galileo's bells. */
const LONGEST_STEP_S = 0.25;
/** The sound's six voices: the last two bars struck, three modes each. */
const VOICES = 2 * MODES;
const VOLUME = 0.8;

const runOf = (angleDeg: number): Run => ({ angle_deg: angleDeg, spacing_m: SPACING_M, lead_m: LEAD_M });

function startOf(start: XylophoneRequest): Setup {
  const { length_m, thickness_m, depth, width, youngs_pa, density_kg_m3 } = start;
  return {
    bar: { length_m, thickness_m, depth, width, youngs_pa, density_kg_m3 },
    at: start.at,
    angle_deg: start.angle_deg,
    notes: [...MELODIES[start.melody]],
  };
}

/** The setup a check case asks for: its bar, its blow and its slope, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const bar = current.bar;
  return {
    ...current,
    bar: {
      ...bar,
      length_m: settingNumber(setting, "length_m", bar.length_m),
      thickness_m: settingNumber(setting, "thickness_m", bar.thickness_m),
      depth: settingNumber(setting, "depth", bar.depth),
      width: settingNumber(setting, "width", bar.width),
    },
    at: settingNumber(setting, "at", current.at),
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
  };
}

/** The run's eight bars: the page's bar shortened for each one's step of the scale. */
const slotsOf = (setup: Setup): Bar[] =>
  setup.notes.map((step) => ({ ...setup.bar, length_m: noteLengthM(setup.bar, step) }));

/** One blow: which bar, where, and how long ago. */
interface Blow {
  bar: Bar;
  at: number;
  since: number;
}

/** The blows heard at `clock`: the page's bar struck, or each bar of the run
 *  the ball has reached, struck in its middle. */
function blowsAt(setup: Setup, event: Event | null, clock: number, shown: XylophoneFigures): (Blow | null)[] {
  if (event === "strike") return [{ bar: setup.bar, at: setup.at, since: clock }];
  if (event !== "roll") return [];
  const slots = slotsOf(setup);
  return shown.arrivals_s.map((t, k) => (t <= clock ? { bar: slots[k], at: 0.5, since: clock - t } : null));
}

/** Each blow's fundamental as it rings now, over its swing at the blow: how bright its bar is drawn. */
const litOf = (blows: readonly (Blow | null)[]) =>
  Array.from({ length: BARS }, (_, k) => {
    const blow = blows[k];
    return blow ? Math.exp(-blow.since * DECREMENT * frequencyHz(blow.bar, 1)) : 0;
  });

/** The speaker's six voices: the latest blow of even and of odd count, each
 *  with its three modes as loud as they swing now over the widest at the
 *  blow; silent while the clock stands and above what a speaker plays. */
function voicesOf(blows: readonly (Blow | null)[], fallback: Bar, sounding: boolean): Voice[] {
  const voices: Voice[] = [];
  for (let set = 0; set < 2; set++) {
    let latest: Blow | null = null;
    blows.forEach((blow, k) => {
      if (blow && k % 2 === set) latest = blow;
    });
    const blow: Blow = latest ?? { bar: fallback, at: 0.5, since: Number.POSITIVE_INFINITY };
    const now = Number.isFinite(blow.since) ? swings(blow.bar, blow.at, blow.since) : [0, 0, 0];
    for (let n = 1; n <= MODES; n++) {
      const hz = frequencyHz(blow.bar, n);
      voices.push({ hz, level: sounding && hz <= HIGHEST_PLAYED_HZ ? now[n - 1] : 0 });
    }
  }
  return voices;
}

/**
 * The sounding bars (`experiments.xylophone`): a rosewood bar the reader
 * lengthens, thickens, carves and strikes, and the run of eight bars made
 * from it that a rolling ball plays, from the browser port
 * (`simulate/xylophone.ts`, held to the engine by `simulate.test.ts`); its
 * sound, muted until switched on. No route: the bar comes with the defaults.
 */
export function XylophonePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.xylophone as XylophoneRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="xylophone"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.xylophone.at.run")}</p>
          <p>{t("experiments.xylophone.at.bars")}</p>
          <p>{t("experiments.xylophone.at.question")}</p>
        </>
      }
      whatHappens={<XylophoneModel />}
      computed={<XylophoneComputed />}
      sweetSpot={<XylophoneTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <XylophonePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The run as the page starts, the ball let go again and again, for the overview. */
export function XylophonePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.xylophone as XylophoneRequest | undefined;
  return start ? <XylophonePlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the blow and what rings, or where the ball is. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  event: Event | null,
  clock: number,
  setup: Setup,
  shown: XylophoneFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (event === "roll") {
    const struck = shown.arrivals_s.filter((s) => s <= clock).length;
    if (struck === 0) return t("experiments.xylophone.play.status.rolling");
    const k = struck - 1;
    return t("experiments.xylophone.play.status.struck", {
      k: String(k + 1),
      step: String(setup.notes[k] + 1),
      t: n(shown.arrivals_s[k], 2),
      v: n(shown.speeds_m_s[k], 2),
    });
  }
  const middle = Math.abs(setup.at - 0.5) < 1e-9;
  return t(`experiments.xylophone.play.status.${middle ? "middle" : "bar"}`, {
    hz: n(shown.frequencies_hz[0], 1),
    second: n(shown.ratios[1], 2),
    third: n(shown.ratios[2], 2),
    at: n(setup.at * 100, 1),
  });
}

function XylophonePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: preview });
  const [event, setEvent] = useState<Event | null>(preview ? "roll" : null);
  const [clock, setClock] = useState(0);
  const [soundOn, setSound] = useState(false);
  const run = runOf(setup.angle_deg);
  const shown = figures(setup.bar, setup.at, run);
  const end = (event === "roll" ? shown.arrivals_s[BARS - 1] : 0) + RING_S;

  // The clock also in a ref, and the last frame's time: frames can come faster
  // than renders, and a dropped frame must not stretch the tune.
  const ticked = useRef(0);
  const lastFrame = useRef<number | null>(null);
  useFrameLoop(running && event !== null && (preview || clock < end), (dt, now) => {
    const step = lastFrame.current === null ? dt : Math.min(LONGEST_STEP_S, (now - lastFrame.current) / 1000);
    lastFrame.current = now;
    const after = preview ? (ticked.current + step) % (end + PREVIEW_REST_S) : ticked.current + step;
    ticked.current = after;
    if (!preview && after >= end) setRunning(false);
    setClock(after);
  });

  /** A blow on the page's bar, or the ball let go: the clock from naught. */
  const begin = (next: Event, changed: Setup = setup) => {
    onSetup?.(changed);
    setEvent(next);
    ticked.current = 0;
    lastFrame.current = null;
    setClock(0);
    setRunning(true);
  };

  // A check case's "Set it up": the case's bar, blow and slope, and the bar struck.
  useCheckSetting("xylophone", (setting) => {
    if (preview || !onSetup) return false;
    begin("strike", setupFrom(setup, setting));
    return true;
  });

  const blows = blowsAt(setup, event, clock, shown);
  const slots = slotsOf(setup);
  // Only the run's bars light: a blow on the page's bar is on none of them.
  const lit = event === "roll" ? litOf(blows) : [];
  const struck = event === "strike" ? swings(setup.bar, setup.at, clock) : shares(setup.bar, setup.at);
  const tones = useGlidingTones(soundOn && !preview, voicesOf(blows, setup.bar, running && !preview), VOLUME, VOICES);

  const runView = (
    <RunView
      lengths={slots.map((bar) => bar.length_m)}
      steps={setup.notes}
      lit={lit}
      rolledM={event === "roll" ? rolledM(run, clock) : 0}
      angleDeg={setup.angle_deg}
      onNote={
        preview || !onSetup
          ? undefined
          : (k) => onSetup({ ...setup, notes: setup.notes.map((s, i) => (i === k ? (s + 1) % 8 : s)) })
      }
    />
  );
  if (preview || !onSetup) return runView;

  const p = (key: string) => t(`experiments.xylophone.play.${key}`);
  const ratios = [1, 2, 3].map((n) => ratio(setup.bar.depth, setup.bar.width, n));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => begin("strike")}>
            {p("strike")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => begin("roll")}>
            {p("roll")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The bar from the side sticks on a phone, the run docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <BarView
                bar={setup.bar}
                at={setup.at}
                shares={struck}
                onStrike={(at) => begin("strike", { ...setup, at })}
              />
              {runView}
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpectrumView ratios={ratios} swings={struck} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.xylophone.spectrum.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <XylophoneControls
            setup={setup}
            onSetup={onSetup}
            shown={shown}
            status={statusOf(t, event, clock, setup, shown, locale)}
            sound={{ on: soundOn, set: setSound, available: tones.available }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
