import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { prefersReducedMotion, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WhirlRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/whirl";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  branches,
  chainSpeeds,
  criticalSpeeds,
  figures,
  follow,
  pageBalls,
  rpmOf,
  sweep,
  type Balls,
  type Whirl,
  type WhirlFigures,
} from "./simulate/whirl";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WhirlComputed, WhirlModel, WhirlTrick } from "./whirl-sections";
import { ResponseChart, SideView, TOP_RPM } from "./whirl-views";

/** Everything the reader sets: the balls on the string and each piece's length. */
interface Setup {
  count: number;
  link_m: number;
}

/** The motor: its speed, the whirl the string is in, and whether a run is still speeding up. */
interface Motor {
  rpm: number;
  whirl: Whirl;
  up: boolean;
}

/** The pieces' slider's ends, m; the balls the page offers. */
const LINK_M = { lowest: 0.5, highest: 1.2 } as const;
const COUNTS = [1, 2, 3] as const;
/** How fast a run turns the motor up and down, turns a minute each second. */
const RATES = [2, 5, 10] as const;
type Rate = (typeof RATES)[number];
/** The chart's steps from rest to the top speed, half a turn a minute each. */
const CHART_STEPS = 300;
/** The preview's string turns at 56 turns a minute, where it whirls in two parts. */
const PREVIEW_RPM = 56;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const omegaOf = (rpm: number) => (rpm * 2 * Math.PI) / 60;

function ballsOf(setup: Setup): Balls {
  return pageBalls(setup.count, setup.link_m);
}

function startOf(start: WhirlRequest): Setup {
  return { count: start.count, link_m: start.link_m };
}

/** The motor turned up from rest to `rpm`, slowly. */
function motorAt(setup: Setup, rpm: number): Motor {
  return { rpm, whirl: sweep(ballsOf(setup), omegaOf(rpm)), up: true };
}

/** The setup a check case asks for, over the reader's: what the page cannot show is left as the reader has it. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const count = settingNumber(setting, "count", current.count);
  const link = settingNumber(setting, "link_m", current.link_m);
  return {
    count: COUNTS.some((c) => c === count) ? count : current.count,
    link_m: link >= LINK_M.lowest && link <= LINK_M.highest ? link : current.link_m,
  };
}

/** One step of a run: up to the top speed, then down to rest. */
function ran(balls: Balls, motor: Motor, rate: number, dt: number): Motor {
  const up = motor.up && motor.rpm < TOP_RPM;
  const rpm = clamp(motor.rpm + (up ? rate : -rate) * dt, 0, TOP_RPM);
  return { rpm, up, whirl: follow(balls, motor.whirl, omegaOf(motor.rpm), omegaOf(rpm)) };
}

/**
 * The whirling string (`experiments.whirl`): one to three balls on a string a
 * motor turns, from the browser port (`simulate/whirl.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WhirlPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.whirl as WhirlRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="whirl"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.whirl.at.motor")}</p>
          <p>{t("experiments.whirl.at.shapes")}</p>
          <p>{t("experiments.whirl.at.question")}</p>
        </>
      }
      whatHappens={<WhirlModel />}
      computed={<WhirlComputed />}
      sweetSpot={<WhirlTrick balls={start ? ballsOf(startOf(start)) : null} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WhirlPlay setup={setup} startRpm={start.rpm} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The string turning in two parts, for the overview. */
export function WhirlPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.whirl as WhirlRequest | undefined;
  return start ? (
    <WhirlPlay setup={startOf(start)} startRpm={PREVIEW_RPM} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: how the string hangs or flies out now. */
function statusOf(t: (key: string, o?: Record<string, string>) => string, shown: WhirlFigures, locale: string) {
  const r = formatNumber(shown.largest_m * 100, 0, locale);
  if (!shown.out) return t("experiments.whirl.play.status.still", { r });
  return t(`experiments.whirl.play.status.parts_${shown.parts}`, { r });
}

/** The balls' count above the views. */
function WhirlChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.whirl.play.count")}
      labelPlacement="above"
      size="sm"
      value={String(setup.count)}
      onChange={(v: string) => onSetup({ ...setup, count: Number(v) })}
      options={COUNTS.map((n) => ({ value: String(n), label: t(`experiments.whirl.play.count_${n}`) }))}
    />
  );
}

/** The motor's speed, the pieces' length and the figures, in the column beside the views. */
function WhirlControls({
  setup,
  onSetup,
  rpm,
  onRpm,
  shown,
  critical,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  rpm: number;
  onRpm: (next: number) => void;
  shown: WhirlFigures;
  critical: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.whirl.play.${key}`, o);
  const unit = p("rpm_unit");
  const chain = rpmOf(chainSpeeds(ballsOf(setup))[0]);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit={unit}
        value={rpm}
        min={0}
        max={TOP_RPM}
        step={0.5}
        digits={1}
        marks={critical.map((c) => Math.round(c * 10) / 10)}
        hint={p("speed_hint")}
        onChange={(v) => onRpm(clamp(v, 0, TOP_RPM))}
      />
      <SliderField
        label={p("link")}
        unit="m"
        value={setup.link_m}
        min={LINK_M.lowest}
        max={LINK_M.highest}
        step={0.05}
        digits={2}
        marks={[0.8]}
        hint={p("link_hint")}
        onChange={(v) => onSetup({ ...setup, link_m: clamp(v, LINK_M.lowest, LINK_M.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, shown, locale)}
      </p>
      <Figures
        tiles={[
          ...critical.map((c, k) => ({
            key: `critical${k}`,
            label: p("critical", { k: String(k + 1) }),
            value: c,
            digits: 1,
            unit,
          })),
          { key: "chain", label: p("chain"), value: chain, digits: 1, unit },
          ...shown.radii_m.map((r, k) => ({
            key: `radius${k}`,
            label: p("radius", { k: String(k + 1) }),
            value: r * 100,
            digits: 1,
            unit: "cm",
          })),
          { key: "tension", label: p("tension"), value: shown.tension_n, digits: 2, unit: "N" },
          { key: "power", label: p("power"), value: shown.power_w * 1000, digits: 1, unit: "mW" },
        ]}
      />
    </>
  );
}

function WhirlPlay({
  setup,
  startRpm,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; startRpm: number; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [motor, setMotor] = useState<Motor>(() => motorAt(setup, startRpm));
  const [phase, setPhase] = useState(0);
  const [rate, setRate] = useState<Rate>(5);
  const [still] = useState(() => !preview && prefersReducedMotion(false));
  const balls = ballsOf(setup);
  // By the string's own numbers: the page builds its start anew each render,
  // and the chart's 301 scans are worth keeping while only the motor turns.
  const { count, link_m } = setup;
  const critical = useMemo(() => criticalSpeeds(ballsOf({ count, link_m })).map(rpmOf), [count, link_m]);
  const points = useMemo(
    () =>
      branches(ballsOf({ count, link_m }), omegaOf(TOP_RPM), CHART_STEPS).map(([o, r, k]) => [rpmOf(o), r, k] as const),
    [count, link_m],
  );
  const shown = figures(balls, omegaOf(motor.rpm), motor.whirl);
  const done = !motor.up && motor.rpm <= 0;
  const turning = (preview ? !paused : !still) && motor.rpm > 0;

  useFrameLoop(running || turning, (dt) => {
    if (turning) setPhase((a) => (a + omegaOf(motor.rpm) * dt) % (2 * Math.PI));
    if (!running || preview) return;
    // From the motor as it stands, not as this render saw it: frames that come
    // before the next render would each start again from the same speed.
    setMotor((m) => ran(balls, m, rate, dt));
    if (done) setRunning(false);
  });

  /** Another string: the motor turned up to the same speed again, from rest. */
  const change = (next: Setup, rpm = motor.rpm) => {
    setMotor(motorAt(next, rpm));
    onSetup?.(next);
  };

  // A check case's "Set it up": its string, and the motor turned up to its speed.
  useCheckSetting("whirl", (setting) => {
    if (preview || !onSetup) return false;
    setRunning(false);
    change(setupFrom(setup, setting), clamp(settingNumber(setting, "rpm", motor.rpm), 0, TOP_RPM));
    return true;
  });

  const side = <SideView balls={balls} whirl={motor.whirl} phase={phase} rpm={motor.rpm} />;
  if (preview || !onSetup) return side;

  const p = (key: string) => t(`experiments.whirl.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              if (on && done) setMotor((m) => ({ ...m, up: true }));
              setRunning(on);
            }}
          />
          <RestartButton
            onRunningChange={setRunning}
            onClick={() => {
              setPhase(0);
              setMotor(motorAt(setup, 0));
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <WhirlChoices setup={setup} onSetup={(next) => change(next)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {side}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ResponseChart
              balls={balls}
              points={points}
              critical={critical}
              rpm={motor.rpm}
              largest={shown.largest_m}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.whirl.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle
            speeds={RATES}
            value={rate}
            onChange={setRate}
            label={p("rate")}
            labelOf={(r) => p(`rate_${r}`)}
          />
          <WhirlControls
            setup={setup}
            onSetup={(next) => change(next)}
            rpm={motor.rpm}
            onRpm={(rpm) => {
              setRunning(false);
              setMotor((m) => ({ ...m, rpm, whirl: follow(balls, m.whirl, omegaOf(m.rpm), omegaOf(rpm)) }));
            }}
            shown={shown}
            critical={critical}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
