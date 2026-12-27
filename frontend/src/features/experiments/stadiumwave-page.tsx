import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StadiumwaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stadiumwave";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  BOUNDS,
  CAUGHT_SEATS,
  crowd,
  figures,
  over,
  SEATS,
  STEP_S,
  type Crowd,
  type Run,
  type Setup,
  type WaveFigures,
} from "./simulate/stadiumwave";
import { SIDE } from "./stage";
import { StadiumwaveComputed, StadiumwaveModel, StadiumwaveTrick } from "./stadiumwave-sections";
import { StadiumView, TimeChart } from "./stadiumwave-views";
import { useExperimentsDefaults } from "./use-experiments";

/** A run is followed for a minute: three rounds of the page's wave. */
const LONGEST_S = 60;
const SPEEDS = [1, 3] as const;
/** A frame that comes late, from a tab in the background, is not made up for beyond this, s. */
const LATEST_S = 0.5;
/** The preview begins with the wave on its way, and begins anew after this long, s. */
const PREVIEW = { from: 3, to: 40 } as const;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The crowd on the page: who it is, where it is, and the time not yet made up to a whole step. */
interface Stand {
  c: Crowd;
  run: Run;
  owed: number;
}

const ended = ({ c, run }: Stand) => run.step >= LONGEST_S / STEP_S || over(c, run);

/** A crowd whose group has just stood up, and what has become of it `seconds` later. */
function stand(setup: Setup, seconds = 0): Stand {
  const c = crowd(setup);
  return later({ c, run: begin(c), owed: 0 }, seconds);
}

function later(now: Stand, seconds: number): Stand {
  let steps = Math.floor((now.owed + seconds) / STEP_S + 1e-9);
  const owed = Math.max(0, now.owed + seconds - steps * STEP_S);
  let next = now;
  for (; steps > 0 && !ended(next); steps -= 1) next = { ...next, run: advance(next.c, next.run) };
  return { ...next, owed };
}

/**
 * The wave in the stadium (`experiments.stadiumwave`): 8000 people who rise when enough of those near them stand, from the
 * browser port (`simulate/stadiumwave.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function StadiumwavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stadiumwave as StadiumwaveRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stadiumwave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stadiumwave.at.stand")}</p>
          <p>{t("experiments.stadiumwave.at.you")}</p>
        </>
      }
      whatHappens={<StadiumwaveModel />}
      computed={<StadiumwaveComputed />}
      sweetSpot={<StadiumwaveTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StadiumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wave on its way round, for the overview. */
export function StadiumwavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stadiumwave as StadiumwaveRequest | undefined;
  return start ? <Rounds start={start} preview paused={paused} /> : <PreviewPending />;
}

function Rounds({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [now, setNow] = useState(() => stand(start, PREVIEW.from));
  useFrameLoop(running, (dt) =>
    setNow((was) =>
      was.run.step * STEP_S >= PREVIEW.to ? stand(start, PREVIEW.from) : later(was, Math.min(dt, LATEST_S)),
    ),
  );
  return <StadiumView c={now.c} run={now.run} />;
}

/** The step at which each seat of the middle row stood up first, and whether anyone did again long before a lap was over. */
function firsts(run: Run, lapSteps: number): { first: Map<number, number>; again: boolean } {
  const first = new Map<number, number>();
  const last = new Map<number, number>();
  let again = false;
  for (const [step, seat] of run.rises) {
    const before = last.get(seat);
    if (before === undefined) first.set(seat, step);
    else if (step - before < 0.8 * lapSteps) again = true;
    last.set(seat, step);
  }
  return { first, again };
}

/** Which of the status lines holds: what the crowd is doing at this moment. */
function statusKey({ c, run }: Stand, f: WaveFigures): string {
  const caught = run.spread >= CAUGHT_SEATS;
  if (over(c, run)) return caught ? "out" : f.smallest === null ? "never" : "fizzled";
  if (run.step === 0) return "start";
  const lapSteps = (f.lap_s ?? Infinity) / STEP_S;
  const { first, again } = firsts(run, lapSteps);
  if (again) return "many";
  if (!caught) return "spreading";
  const one = first.get(SEATS / 2 + CAUGHT_SEATS);
  const other = first.get(SEATS / 2 - CAUGHT_SEATS);
  // One wave alone comes to the second place only after most of a lap.
  if (one !== undefined && other !== undefined && Math.abs(one - other) < 0.7 * lapSteps) return "two";
  return c.setup.side_pct < 0 ? "one_ccw" : "one_cw";
}

function Status({ now, f }: { now: Stand; f: WaveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const values: Record<string, string> = {
    group: n(now.c.setup.group),
    need: n(f.smallest ?? 0),
    s: n(now.run.step * STEP_S, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.stadiumwave.play.status.${statusKey(now, f)}`, values)}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: keyof Setup;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
}

const SLIDERS: SliderRow[] = [
  { key: "group", unit: "", step: 1, digits: 0, marks: [30] },
  { key: "threshold_pct", unit: "%", step: 1, digits: 0, marks: [23] },
  { key: "side_pct", unit: "%", step: 5, digits: 0, marks: [0, 90] },
  { key: "reaction_s", unit: "s", step: 0.1, digits: 1, marks: [0.2] },
  { key: "rest_s", unit: "s", step: 0.5, digits: 1, marks: [2] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return SLIDERS.map(({ key, unit, step, digits, marks }) => {
    const [low, high] = BOUNDS[key];
    // What is typed between two steps goes to the nearer one: the crowd counts whole people and whole steps.
    const set = (v: number) => clamp(Number((Math.round(v / step) * step).toFixed(1)), low, high);
    return (
      <SliderField
        key={key}
        label={t(`experiments.stadiumwave.play.${key}`)}
        unit={unit}
        value={setup[key]}
        min={low}
        max={high}
        step={step}
        digits={digits}
        marks={marks}
        hint={t(`experiments.stadiumwave.play.${key}_hint`)}
        onChange={(v) => onChange({ ...setup, [key]: set(v) })}
      />
    );
  });
}

function Tiles({ f }: { f: WaveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.stadiumwave.play.${key}`, o);
  const runs = f.lap_s !== null;
  const none = runs ? undefined : p("no_front");
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: p("speed"),
          value: runs ? f.speed_m_s : null,
          digits: 1,
          unit: "m/s",
          note: none ?? p("seats_s", { seats: formatNumber(f.seats_s, 0, locale) }),
        },
        { key: "lap", label: p("lap"), value: f.lap_s, digits: 1, unit: "s", note: none },
        {
          key: "smallest",
          label: p("smallest"),
          value: f.smallest,
          digits: 0,
          note: f.smallest === null ? p("not_even") : undefined,
        },
        { key: "width", label: p("width"), value: runs ? f.width_seats : null, digits: 0, note: none },
        { key: "round", label: p("round"), value: f.round_s, digits: 1, unit: "s" },
      ]}
    />
  );
}

/** The ready-made tries: what each changes of the page's start. */
const TRIES: Record<string, Partial<Setup>> = {
  one: {},
  two: { side_pct: 0 },
  few: { group: 10 },
  restless: { rest_s: 0 },
};

/** The state of the play: the crowd, its clock and what the buttons do. */
function useStand(start: Setup) {
  const { running, setRunning } = useRunning({});
  const [now, setNow] = useState(() => stand(start));
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const { setup } = now.c;
  const f = useMemo(() => figures(setup), [setup]);
  const done = ended(now);

  useFrameLoop(running && !done, (dt) => setNow((was) => later(was, speed * Math.min(dt, LATEST_S))));

  /** Another crowd: its group stands up anew, and the clock runs or rests as before. */
  const change = (next: Setup) => setNow(stand(next));
  /** Run: on from here, or a new start where the run is over. */
  const run = (on: boolean) => {
    if (on && done) change(setup);
    setRunning(on);
  };
  const attempt = (name: string) => {
    change({ ...start, ...TRIES[name] });
    setRunning(true);
  };

  // A check case's "Set it up": its crowd at its moment.
  useCheckSetting("stadiumwave", (setting) => {
    const next = { ...setup };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), ...BOUNDS[key]);
    setRunning(false);
    setNow(stand(next, settingNumber(setting, "time_s", 0)));
    return true;
  });

  return { now, setup, f, done, running: running && !done, setRunning, speed, setSpeed, change, run, attempt };
}

function StadiumPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const play = useStand(start);
  const { now, setup, f, done, running } = play;
  const p = (key: string) => t(`experiments.stadiumwave.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={play.run} started={now.run.step > 0 && !done} />
          <RestartButton onClick={() => play.change(setup)} onRunningChange={play.setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2" role="group" aria-label={p("tries")}>
            {Object.keys(TRIES).map((name) => (
              <Button key={name} variant="secondary" size="sm" onClick={() => play.attempt(name)}>
                {p(`try.${name}`)}
              </Button>
            ))}
          </div>
          <SpeedToggle speeds={SPEEDS} value={play.speed} onChange={play.setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <StadiumView c={now.c} run={now.run} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeChart c={now.c} run={now.run} longest={LONGEST_S} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.stadiumwave.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status now={now} f={f} />
          <Sliders setup={setup} onChange={play.change} />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
