import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AtomclockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AtomclockComputed, AtomclockModel, AtomclockTrick } from "./atomclock-sections";
import { ErrorChart, FringeChart, SceneView, type Answer } from "./atomclock-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/atomclock";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ask,
  CAESIUM_HZ,
  CYCLE_S,
  DAY_S,
  figures,
  LEAST_HEIGHT_CM,
  MOST_HEIGHT_CM,
  MOST_OFFSET_HZ,
  MOST_PAIRS,
  regulate,
  SETTLING,
  type ClockFigures,
  type Setup,
} from "./simulate/atomclock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Who turns the microwave: the reader, or the clock by itself. */
type Hand = "you" | "clock";

/** The clouds to choose from: a handful, a small one, and the Paris fountain's. */
const CLOUDS = [100, 10_000, 5_000_000] as const;
/** A toss is drawn twice as slowly as it is; a frame moves it on by no more than this, s. */
const SLOWER = 2;
const LONGEST_FRAME_S = 0.1;
/** The sweep's steps over the whole window, the most dots kept, and the clock's leap in tosses. */
const SWEEP_STEPS = 100;
const MOST_ANSWERS = 600;
const LEAP = 1000;
const MOST_TOSSES = 2 * MOST_PAIRS;
/** The preview's tosses: on the pitch, beside it, and half a fringe off. */
const PREVIEW_OFFSETS = [0.3, 0, 0.9] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf({ flashes, height_cm, atoms, offset_hz }: AtomclockRequest): Setup {
  return { flashes, height_cm, atoms, offset_hz };
}

/** The set-up a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { flashes: n("flashes"), height_cm: n("height_cm"), atoms: n("atoms"), offset_hz: n("offset_hz") };
}

/** The mean of the clock's readings after each pair past the settling ones, thinned to some
 *  dozens: the tosses in it and how far off it is, Hz. */
function meansOf(track: readonly number[], pairs: number): (readonly [number, number])[] {
  const out: (readonly [number, number])[] = [];
  let [sum, next] = [0, 1];
  for (let i = SETTLING + 1; i <= pairs; i += 1) {
    sum += track[i];
    const n = i - SETTLING;
    if (n >= next || i === pairs) {
      out.push([2 * n, sum / n]);
      next = Math.ceil(n * 1.12);
    }
  }
  return out;
}

/**
 * The clock whose pendulums are all alike (`experiments.atomclock`): caesium atoms tossed
 * through a microwave twice, from the browser port (`simulate/atomclock.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AtomclockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.atomclock as AtomclockRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="atomclock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.atomclock.at.count")}</p>
          <p>{t("experiments.atomclock.at.fountain")}</p>
          <p>{t("experiments.atomclock.at.watches")}</p>
          <p>{t("experiments.atomclock.at.you")}</p>
        </>
      }
      whatHappens={<AtomclockModel />}
      computed={<AtomclockComputed />}
      sweetSpot={<AtomclockTrick setup={start ? startOf(start) : null} />}
    >
      {start ? <AtomclockPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Toss after toss, the microwave beside the pitch, on it and half a fringe off, for the overview. */
export function AtomclockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.atomclock as AtomclockRequest | undefined;
  return start ? <AtomclockPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The last pair's reading and the mean so far, in words. */
function useStatus(
  setup: Setup,
  hand: Hand,
  last: Answer | null,
  tosses: number,
  mean: number | null,
  shown: ClockFigures,
) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string> = {}) => t(`experiments.atomclock.play.status.${key}`, values);
  if (hand === "you") {
    if (!last) return s("none");
    const values = { offset: n(last.offset_hz, 2), share: n(100 * last.share, 1) };
    return s(setup.flashes === 2 ? "answer" : "answer_one", values);
  }
  if (mean === null) return s("settling", { tosses: n(tosses, 0), settling: n(2 * SETTLING, 0) });
  const fringe = shown.neighbour_hz === null ? 0 : Math.round(mean / shown.neighbour_hz);
  if (fringe !== 0) {
    const micros = (Math.abs(mean) / CAESIUM_HZ) * DAY_S * 1e6;
    return s("neighbour", { hz: n(Math.abs(mean), 2), micros: n(micros, 0) });
  }
  const chance = shown.toss_error / Math.sqrt(tosses - 2 * SETTLING);
  return s("locked", {
    tosses: n(tosses, 0),
    error: small(Math.abs(mean) / CAESIUM_HZ, locale),
    chance: small(chance, locale),
  });
}

/** A share of the caesium's pitch in units of 10⁻¹⁵, to two digits. */
function small(share: number, locale: string): string {
  const value = share * 1e15;
  return formatNumber(Number(value.toPrecision(2)), digitsOf(value), locale);
}

/** The decimals that show two digits of `value`. */
function digitsOf(value: number): number {
  return value > 0 ? clamp(1 - Math.floor(Math.log10(value)), 0, 4) : 0;
}

/** One flash or two, who turns the microwave, and the cloud, above the views. */
function AtomclockChoices({
  setup,
  onSetup,
  hand,
  onHand,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  hand: Hand;
  onHand: (next: Hand) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.atomclock.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("flashes")}
        labelPlacement="above"
        size="sm"
        value={String(setup.flashes)}
        onChange={(value: string) => onSetup({ ...setup, flashes: Number(value) })}
        options={[
          { value: "1", label: p("once") },
          { value: "2", label: p("twice") },
        ]}
      />
      <ToggleGroup
        label={p("hand")}
        labelPlacement="above"
        size="sm"
        value={hand}
        onChange={onHand}
        options={[
          { value: "you", label: p("hand_you") },
          { value: "clock", label: p("hand_clock") },
        ]}
      />
      <ToggleGroup
        label={p("atoms")}
        labelPlacement="above"
        size="sm"
        value={String(setup.atoms)}
        onChange={(value: string) => onSetup({ ...setup, atoms: Number(value) })}
        options={CLOUDS.map((atoms) => ({ value: String(atoms), label: formatNumber(atoms, 0, locale) }))}
      />
    </div>
  );
}

/** The microwave, the toss, what is seen and the figures, in the column beside the views. */
function AtomclockControls({
  setup,
  onSetup,
  hand,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  hand: Hand;
  shown: ClockFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.atomclock.play.${key}`);
  const parts = (key: string, share: number) => {
    const value = share * 1e15;
    return { key, label: p(key), value: Number(value.toPrecision(2)), digits: digitsOf(value), unit: "· 10⁻¹⁵" };
  };
  return (
    <>
      <SliderField
        label={p(hand === "you" ? "offset" : "offset_start")}
        unit="Hz"
        value={setup.offset_hz}
        min={-MOST_OFFSET_HZ}
        max={MOST_OFFSET_HZ}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p(hand === "you" ? "offset_hint" : "offset_start_hint")}
        onChange={(v) => onSetup({ ...setup, offset_hz: clamp(v, -MOST_OFFSET_HZ, MOST_OFFSET_HZ) })}
      />
      {setup.flashes === 2 && (
        <SliderField
          label={p("height")}
          unit="cm"
          value={setup.height_cm}
          min={LEAST_HEIGHT_CM}
          max={MOST_HEIGHT_CM}
          step={0.5}
          digits={1}
          marks={[36.5]}
          hint={p("height_hint")}
          onChange={(v) => onSetup({ ...setup, height_cm: clamp(v, LEAST_HEIGHT_CM, MOST_HEIGHT_CM) })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          ...(setup.flashes === 2
            ? [{ key: "waiting", label: p("waiting"), value: 1000 * shown.waiting_s, digits: 0, unit: "ms" }]
            : []),
          {
            key: "width",
            label: p("width"),
            value: shown.width_hz,
            digits: setup.flashes === 2 ? 2 : 0,
            unit: "Hz",
          },
          ...(shown.neighbour_hz === null
            ? []
            : [{ key: "neighbour", label: p("neighbour"), value: shown.neighbour_hz, digits: 2, unit: "Hz" }]),
          parts("toss_error", shown.toss_error),
          parts("day_error", shown.day_error),
        ]}
      />
    </>
  );
}

/** What the run keeps: the clock of the toss in the air, the tosses done, and what they said. */
interface Run {
  t: number;
  /** Tosses thrown and counted so far, the one in the air left out until it is counted. */
  tosses: number;
  answers: readonly Answer[];
}
const NONE: readonly Answer[] = [];
const EMPTY: Run = { t: 0, tosses: 0, answers: NONE };

/** The run moved on by `dt` seconds of the fountain's time: the cloud, and at the counting beam
 *  the toss's answer. */
function moved(run: Run, dt: number, counted: number, answer: (toss: number) => Answer): Run {
  const t = run.t + dt;
  let { tosses, answers } = run;
  if (run.t < counted && t >= counted) {
    answers = [...answers.slice(-MOST_ANSWERS + 1), answer(tosses)];
    tosses += 1;
  }
  return { t: t >= CYCLE_S ? t - CYCLE_S : t, tosses, answers };
}

function AtomclockPlay({ start, preview = false, paused = false }: { start: AtomclockRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(() => startOf(start));
  const [hand, setHand] = useState<Hand>("you");
  const [run, setRun] = useState<Run>(EMPTY);
  const [round, setRound] = useState(0);

  const seed = start.seed + round;
  const shown = useMemo(() => figures(setup), [setup]);
  const track = useMemo(() => (hand === "clock" ? regulate(setup, MOST_PAIRS, seed) : null), [hand, setup, seed]);
  const over = hand === "clock" && run.tosses >= MOST_TOSSES;
  const pairs = Math.floor(run.tosses / 2);
  const means = useMemo(() => (track ? meansOf(track, pairs) : []), [track, pairs]);
  const mean = means.length > 0 ? means[means.length - 1][1] : null;

  /** How far off the microwave is in toss `toss`: where the reader put it, or half a width low
   *  and half a width high in turn. */
  const askedIn = (toss: number): number => {
    if (preview) return PREVIEW_OFFSETS[toss % PREVIEW_OFFSETS.length];
    if (!track) return setup.offset_hz;
    const at = track[Math.min(Math.floor(toss / 2), MOST_PAIRS)];
    return at + ((toss % 2 === 0 ? -1 : 1) * shown.width_hz) / 2;
  };
  const answerTo = (toss: number, offset = askedIn(toss)): Answer => ({
    offset_hz: offset,
    share: ask(setup, offset, (seed * 100_003 + toss) % 2 ** 32),
  });

  useFrameLoop(running && !over, (dt) =>
    setRun(moved(run, Math.min(dt, LONGEST_FRAME_S) / SLOWER, shown.counted_s, (toss) => answerTo(toss))),
  );

  /** Another clock or another cloud: nothing thrown yet. The reader's own turn of the
   *  microwave keeps the dots, for the same clock asked elsewhere. */
  const change = (next: Setup) => {
    const same = (["flashes", "height_cm", "atoms"] as const).every((key) => next[key] === setup[key]);
    const kept = same && hand === "you";
    setSetup(next);
    setRun(kept ? { ...run, t: 0 } : EMPTY);
  };
  const clear = () => {
    setRun(EMPTY);
    setRound(round + 1);
  };
  /** One toss at every tenth of a hertz of the window, all at once. */
  const sweep = () => {
    const swept = Array.from({ length: SWEEP_STEPS + 1 }, (_, i) =>
      answerTo(run.tosses + i, -MOST_OFFSET_HZ + (2 * MOST_OFFSET_HZ * i) / SWEEP_STEPS),
    );
    setRun({ t: 0, tosses: run.tosses + swept.length, answers: [...run.answers, ...swept].slice(-MOST_ANSWERS) });
  };
  const leap = () => {
    const tosses = Math.min(MOST_TOSSES, run.tosses + LEAP);
    setRun({ t: 0, tosses, answers: [answerTo(tosses - 1)] });
  };

  // A check case's "Set it up": its flashes, its toss, its cloud and its microwave, in your hand.
  useCheckSetting("atomclock", (setting) => {
    if (preview) return false;
    setHand("you");
    setSetup(setupFrom(setup, setting));
    setRun(EMPTY);
    return true;
  });

  const last = run.answers.at(-1) ?? null;
  // Once the toss is counted, the drawing still shows that toss until the next one flies.
  const flying = run.t >= shown.counted_s ? run.tosses - 1 : run.tosses;
  const asked = askedIn(Math.max(0, flying));
  const status = useStatus(setup, hand, last, run.tosses, mean, shown);
  const scene = <SceneView setup={setup} asked={asked} t={run.t} counted={last?.share ?? null} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.atomclock.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) clear();
              setRunning(on);
            }}
            started={run.tosses > 0 && !over}
          />
          <RestartButton onClick={clear} onRunningChange={setRunning} />
          {hand === "you" ? (
            <Button variant="secondary" size="sm" onClick={sweep}>
              {p("sweep")}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" disabled={over} onClick={leap}>
              {p("leap", { tosses: formatNumber(LEAP, 0, locale) })}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <AtomclockChoices
            setup={setup}
            onSetup={change}
            hand={hand}
            onHand={(next) => {
              setHand(next);
              setRun(EMPTY);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(setup.flashes === 2 ? "caption_two" : "caption_one")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FringeChart setup={setup} answers={hand === "you" ? run.answers : NONE} asking={[asked]} />
            <figcaption className="text-center text-caption text-muted">
              {t(`experiments.atomclock.fringes.${hand === "you" ? "caption" : "caption_clock"}`)}
            </figcaption>
          </figure>
          {hand === "clock" && (
            <figure className="mx-auto w-full max-w-xl space-y-1">
              <ErrorChart
                errors={means.map(([n, off]) => [n, Math.abs(off) / CAESIUM_HZ] as const)}
                toss={shown.toss_error}
              />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.atomclock.error.caption")}
              </figcaption>
            </figure>
          )}
        </div>
        <div className={SIDE.column}>
          <AtomclockControls setup={setup} onSetup={change} hand={hand} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
