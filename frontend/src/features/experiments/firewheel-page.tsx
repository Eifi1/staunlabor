import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FirewheelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/firewheel";
import { ExhibitFrame } from "./exhibit-frame";
import { FirewheelComputed, FirewheelModel, FirewheelTrick } from "./firewheel-sections";
import { RunChart, WheelView } from "./firewheel-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, moment, type Moment, type Setup, type WheelFigures } from "./simulate/firewheel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders, in the order they stand in: how many of the shown unit one of the setup's is, and the ends in the shown unit. */
const SLIDERS = [
  { key: "thrust_n", unit: "N", per: 1, min: 0.1, max: 5, step: 0.1, digits: 2, log: true },
  { key: "burn_s", unit: "s", per: 1, min: 1, max: 12, step: 0.5, digits: 2, log: false },
  { key: "radius_m", unit: "cm", per: 100, min: 10, max: 100, step: 1, digits: 0, log: false },
  { key: "bar_mm", unit: "mm", per: 1, min: 0, max: 30, step: 1, digits: 0, log: false },
  { key: "friction_mnm", unit: "mN·m", per: 1, min: 0, max: 200, step: 1, digits: 0, log: false },
] as const;
/** The air's density with the switch on, kg/m³. */
const AIR = 1.2;

/** The clock runs on so long after the rockets have gone out, s, if the wheel does not stand before. */
const AFTER_S = 10;
/** The drawing turns so many times slower than the wheel, and never faster than one turn a second: the eye could not follow, and
 *  sparks that jump round many times a second would flicker. */
const SLOWER = 20;
/** The preview begins with the wheel at speed, s after the lighting, and rests at the end before it lights again, s. */
const PREVIEW = { from: 2, rest_s: 1.5 } as const;
/** From this share of the top speed on the wheel counts as held. */
const HELD = 0.99;

/** Where the page's clock stands and how far the drawn wheel has turned, turns. */
interface Clock {
  t: number;
  angle: number;
}
const LIT: Clock = { t: 0, angle: 0.08 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The run's end: the standstill, or a while after the rockets have gone out. */
function runEnd(s: Setup, shown: WheelFigures): number {
  if (shown.out_turns_s === 0) return s.burn_s;
  const last = s.burn_s + AFTER_S;
  return shown.stop_s > 0 ? Math.min(shown.stop_s, last) : last;
}

/** `dt` further, up to `end`. */
function further(s: Setup, now: Clock, dt: number, end: number): Clock {
  const t = Math.min(end, now.t + dt);
  return { t, angle: now.angle + dt * Math.min(1, moment(s, now.t).turns_s / SLOWER) };
}

/** The wheel a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, s[key]);
  return {
    rockets: n("rockets"),
    thrust_n: n("thrust_n"),
    burn_s: n("burn_s"),
    radius_m: n("radius_m"),
    bar_mm: n("bar_mm"),
    friction_mnm: n("friction_mnm"),
    air_kg_m3: n("air_kg_m3"),
  };
}

/** Which sentence says what the wheel is doing. */
function stateOf(s: Setup, shown: WheelFigures, now: Moment, t: number) {
  if (t === 0) return "ready";
  if (shown.out_turns_s === 0) return t < s.burn_s ? "stuck" : "stuck_out";
  if (t < s.burn_s) {
    if (s.air_kg_m3 === 0) return "airless";
    if (now.turns_s < HELD * shown.top_turns_s) return "faster";
    return s.friction_mnm > 0 ? "held" : "held_air";
  }
  if (shown.stop_s > 0 && t >= shown.stop_s) return "stands";
  return s.friction_mnm === 0 && s.air_kg_m3 === 0 ? "free" : "slower";
}

/**
 * The Catherine wheel (`experiments.firewheel`): two small rockets spin a bar until the air holds it, from the browser port
 * (`simulate/firewheel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FirewheelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.firewheel as FirewheelRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="firewheel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.firewheel.at.wheel")}</p>
          <p>{t("experiments.firewheel.at.watch")}</p>
        </>
      }
      whatHappens={<FirewheelModel />}
      computed={<FirewheelComputed />}
      sweetSpot={<FirewheelTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FirewheelPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel at its speed, running out and lit again, for the overview. */
export function FirewheelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.firewheel as FirewheelRequest | undefined;
  return start ? <FirewheelLoop start={start} paused={paused} /> : <PreviewPending />;
}

function FirewheelLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [now, setNow] = useState<Clock>({ ...LIT, t: PREVIEW.from });
  const end = runEnd(start, figures(start));
  useFrameLoop(running, (dt) =>
    setNow((was) => (was.t >= end + PREVIEW.rest_s ? { ...was, t: 0 } : further(start, was, dt, end + PREVIEW.rest_s))),
  );
  return <WheelView setup={start} now={moment(start, now.t)} angle={now.angle} clock={now.t} />;
}

/** The sliders and the two switches. */
function WheelControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.firewheel.play.${key}`);
  return (
    <>
      <Switch
        label={p("second")}
        description={p("second_hint")}
        checked={setup.rockets === 2}
        onCheckedChange={(on: boolean) => onSetup({ ...setup, rockets: on ? 2 : 1 })}
      />
      <Switch
        label={p("air")}
        description={p("air_hint")}
        checked={setup.air_kg_m3 > 0}
        onCheckedChange={(on: boolean) => onSetup({ ...setup, air_kg_m3: on ? AIR : 0 })}
      />
      {SLIDERS.map(({ key, unit, per, min, max, step, digits, log }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          value={setup[key] * per}
          min={min}
          max={max}
          step={step}
          digits={digits}
          log={log}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, min, max) / per })}
        />
      ))}
    </>
  );
}

/** The three torques at this moment, and the setting's own numbers. */
function WheelTiles({ setup, shown, now }: { setup: Setup; shown: WheelFigures; now: Moment }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.firewheel.play.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("push", 1000 * now.push_nm, 0, "mN·m"),
        tile("drag", 1000 * now.air_nm, 0, "mN·m"),
        tile("pin", 1000 * now.pin_nm, 0, "mN·m"),
        ...(setup.air_kg_m3 > 0 ? [tile("top", shown.top_turns_s, 1, "1/s")] : []),
        tile("out", shown.out_turns_s, 1, "1/s"),
        tile("work", shown.out_w, shown.out_w < 100 ? 1 : 0, "W"),
        tile("powder", shown.powder_g, 1, "g"),
      ]}
    />
  );
}

function FirewheelPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [clock, setClock] = useState(LIT);
  const shown = useMemo(() => figures(setup), [setup]);
  const end = runEnd(setup, shown);
  // A setting may end the run earlier than where the clock stands.
  const time = Math.min(clock.t, end);
  const now = moment(setup, time);

  useFrameLoop(running, (dt) => {
    const next = further(setup, { ...clock, t: time }, dt, end);
    setClock(next);
    if (next.t >= end) setRunning(false);
  });

  /** On from here, or lit anew once the run is over. */
  const run = (next: boolean) => {
    if (next && time >= end) setClock(LIT);
    setRunning(next);
  };

  // A check case's "Set it up": its wheel, lit anew.
  useCheckSetting("firewheel", (setting) => {
    onSetup(setupFrom(setup, setting));
    setClock(LIT);
    setRunning(true);
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.firewheel.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const status = p(`status.${stateOf(setup, shown, now, time)}`, {
    time: n(time, 1),
    turns: n(now.turns_s, 1),
    speed: n(3.6 * now.rim_m_s, 0),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={time > 0 && time < end} />
          <RestartButton onClick={() => setClock(LIT)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <WheelView setup={setup} now={now} angle={clock.angle} clock={time} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { slower: String(SLOWER) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <RunChart setup={setup} end={end} t={time} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.firewheel.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>{status}</StatusLine>
          <WheelControls setup={setup} onSetup={onSetup} />
          <WheelTiles setup={setup} shown={shown} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
