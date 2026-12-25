import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GyrocompassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gyrocompass";
import { ExhibitFrame } from "./exhibit-frame";
import { GyrocompassComputed, GyrocompassModel, GyrocompassTrick } from "./gyrocompass-sections";
import { HeadingChart, motionKey, SceneView } from "./gyrocompass-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  figures,
  LEAST_RPM,
  MOST_DAMPING,
  MOST_KMH,
  MOST_RPM,
  MOST_START_DEG,
  off,
  type CompassFigures,
  type Setup,
  type State,
} from "./simulate/gyrocompass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock: as it is, or ten times as fast for a slow wheel or a high latitude. */
type Tempo = 1 | 10;
/** What the chart shows at a time, s, at the clock as it is. */
const SPAN_S = 60;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** The preview lets the axle go again after so long, s. */
const PREVIEW_LOOP_S = 40;
/** Below this the axle's rest counts as north itself, degrees. */
const NORTH_DEG = 0.05;

/** Naught, never "−0", for a turn the last digit does not show. */
const plain = (v: number) => (Math.abs(v) < 0.05 ? 0 : v);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    latitude_deg: n("latitude_deg"),
    spin_rpm: n("spin_rpm"),
    damping_per_s: n("damping_per_s"),
    start_deg: n("start_deg"),
    speed_kmh: n("speed_kmh"),
    course_deg: n("course_deg"),
  };
}

/** A stretch of the run: where it began, how long ago, and the axle now. */
interface Run {
  from: State;
  seconds: number;
  now: State;
}

const runFrom = (from: State): Run => ({ from, seconds: 0, now: from });

/** The run `dt` seconds on; past the chart's end a new stretch begins, its angle taken the short way round. */
function onward(s: Setup, run: Run, dt: number, span: number): Run {
  const now = advance(s, run.now, dt);
  const seconds = run.seconds + dt;
  if (seconds > span) return runFrom({ ...now, heading_deg: off(now.heading_deg) });
  return { ...run, seconds, now };
}

/**
 * The compass without a magnet (`experiments.gyrocompass`): a fast wheel with a level axle that finds north by
 * the earth's turning, from the browser port (`simulate/gyrocompass.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GyrocompassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.gyrocompass as GyrocompassRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="gyrocompass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gyrocompass.at.wheel")}</p>
          <p>{t("experiments.gyrocompass.at.north")}</p>
          <p>{t("experiments.gyrocompass.at.you")}</p>
        </>
      }
      whatHappens={<GyrocompassModel />}
      computed={<GyrocompassComputed />}
      sweetSpot={<GyrocompassTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GyrocompassPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The axle let go in the east and swinging in to north, again and again, for the overview. */
export function GyrocompassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gyrocompass as GyrocompassRequest | undefined;
  return start ? <GyrocompassPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Where the axle's rest lies, as the key of its words. */
function goalKey(rest: number): string {
  if (Math.abs(rest) < NORTH_DEG) return "north";
  if (Math.abs(rest) > 180 - NORTH_DEG) return "south";
  return rest < 0 ? "west" : "east";
}

/** The latitude, the wheel, the travel and where the axle is let go. */
function GyrocompassSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gyrocompass.play.${key}`);
  return (
    <>
      <SliderField
        label={p("latitude")}
        unit="°"
        value={setup.latitude_deg}
        min={0}
        max={90}
        step={1}
        digits={0}
        marks={[47]}
        hint={p("latitude_hint")}
        onChange={(v) => onSetup({ latitude_deg: clamp(v, 0, 90) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/h"
        value={setup.speed_kmh}
        min={0}
        max={MOST_KMH}
        step={1}
        digits={0}
        marks={[37, 900]}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ speed_kmh: clamp(v, 0, MOST_KMH) })}
      />
      <SliderField
        label={p("course")}
        unit="°"
        value={setup.course_deg}
        min={0}
        max={360}
        step={5}
        digits={0}
        marks={[90, 180, 270]}
        hint={p("course_hint")}
        onChange={(v) => onSetup({ course_deg: clamp(v, 0, 360) })}
      />
      <SliderField
        label={p("spin")}
        unit="/min"
        value={setup.spin_rpm}
        min={LEAST_RPM}
        max={MOST_RPM}
        step={500}
        digits={0}
        marks={[20_000]}
        hint={p("spin_hint")}
        onChange={(v) => onSetup({ spin_rpm: clamp(v, LEAST_RPM, MOST_RPM) })}
      />
      <SliderField
        label={p("damping")}
        unit="1/s"
        value={setup.damping_per_s}
        min={0}
        max={MOST_DAMPING}
        step={0.05}
        digits={2}
        marks={[0.2]}
        hint={p("damping_hint")}
        onChange={(v) => onSetup({ damping_per_s: clamp(v, 0, MOST_DAMPING) })}
      />
      <SliderField
        label={p("start")}
        unit="°"
        value={setup.start_deg}
        min={-MOST_START_DEG}
        max={MOST_START_DEG}
        step={5}
        digits={0}
        marks={[-90, 0, 90]}
        hint={p("start_hint")}
        onChange={(v) => onSetup({ start_deg: clamp(v, -MOST_START_DEG, MOST_START_DEG) })}
      />
    </>
  );
}

/** What the axle does and where it is going, in words, and this setup's numbers. */
function GyrocompassReadout({ setup, shown, now }: { setup: Setup; shown: CompassFigures; now: State }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.gyrocompass.play.${key}`, o);
  const rest = shown.rest_deg;
  const words: string[] = [];
  const atPole = setup.latitude_deg === 90;
  if (atPole) words.push(p("status.pole"));
  if (rest === null) words.push(p("status.nothing"));
  else {
    words.push(p(`status.${motionKey(setup, shown, now)}`));
    // At the pole itself there is no north to be beside of.
    if (!atPole) words.push(p(`status.${goalKey(rest)}`, { n: formatNumber(Math.abs(rest), 1, locale) }));
  }
  const none = rest === null ? p("none") : undefined;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {words.join(" ")}
      </p>
      <Figures
        tiles={[
          { key: "earth", label: p("earth_part"), value: plain(shown.north_deg_h), digits: 1, unit: "°/h" },
          { key: "travel", label: p("travel_part"), value: plain(shown.west_deg_h), digits: 1, unit: "°/h" },
          {
            key: "error",
            label: p("error"),
            value: rest === null || atPole ? null : Math.abs(rest),
            digits: 1,
            unit: "°",
            note: atPole ? p("no_north") : none,
          },
          {
            key: "period",
            label: p("period"),
            value: shown.period_s,
            digits: 1,
            unit: "s",
            note: none ?? p("period_note"),
          },
          {
            key: "settled",
            label: p("settled"),
            value: shown.settled_s,
            digits: 0,
            unit: "s",
            note: shown.settled_s === null ? p("settled_never") : p("settled_note"),
          },
          { key: "moment", label: p("moment"), value: 1000 * shown.moment_nm, digits: 2, unit: "mN·m" },
        ]}
      />
    </>
  );
}

function GyrocompassPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tempo, setTempo] = useState<Tempo>(1);
  const span = SPAN_S * tempo;
  // For a reader who asked for reduced motion the axle has already swung for as long as the chart shows.
  const lookedAt = (s: Setup, from: State): Run => onward(s, runFrom(from), span, span);
  const [run, setRun] = useState<Run>(() =>
    preview || startsRunning() ? runFrom(begin(setup)) : lookedAt(setup, begin(setup)),
  );
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    if (preview && run.seconds > PREVIEW_LOOP_S) setRun(runFrom(begin(setup)));
    else setRun(onward(setup, run, Math.min(dt, MOST_FRAME_S) * tempo, span));
  });

  /** Goes on from `from` with `next`: in motion, or for reduced motion straight to what becomes of it. */
  const goOn = (next: Setup, from: State) => {
    const moves = startsRunning();
    setRun(moves ? runFrom(from) : lookedAt(next, from));
    if (moves) setRunning(true);
    onSetup?.(next);
  };
  /** A new start lets the axle go again from there; anything else meets it as it swings. */
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    goOn(next, part.start_deg === undefined ? { ...run.now, heading_deg: off(run.now.heading_deg) } : begin(next));
  };

  // A check case's "Set it up": its setting, the axle let go at its start.
  useCheckSetting("gyrocompass", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    goOn(next, begin(next));
    return true;
  });

  const scene = <SceneView setup={setup} now={run.now} fast={tempo === 10} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.gyrocompass.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setRun(runFrom(begin(setup)))} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("tempo")}
            labelPlacement="above"
            size="sm"
            value={String(tempo)}
            onChange={(v: string) => {
              setTempo(v === "10" ? 10 : 1);
              setRun(runFrom({ ...run.now, heading_deg: off(run.now.heading_deg) }));
            }}
            options={[
              { value: "1", label: p("tempo_real") },
              { value: "10", label: p("tempo_fast") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HeadingChart setup={setup} from={run.from} seconds={run.seconds} now={run.now} span={span} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.gyrocompass.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GyrocompassSliders setup={setup} onSetup={change} />
          <GyrocompassReadout setup={setup} shown={shown} now={run.now} />
        </div>
      </div>
    </WidgetCard>
  );
}
