import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DizzyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dizzy";
import { DizzyComputed, DizzyModel, DizzyTrick } from "./dizzy-sections";
import { FeelingChart, RideView } from "./dizzy-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BRAKE_S,
  DANCERS_S,
  FADED_DEG_S,
  figures,
  SPEED_DEG_S,
  state,
  TAU_S,
  TURN_S,
  UNTRAINED_S,
  type DizzyFigures,
  type Spin,
  type State,
} from "./simulate/dizzy";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [1, 4] as const;
type Speed = (typeof SPEEDS)[number];
/** The ride is watched until the false turning is over, at least `least` seconds after the stop, and `rest` more. */
const WATCHED = { least: 5, rest: 3 } as const;
/** The preview: this long before the brake it begins, s, at four times the pace. */
const PREVIEW = { before: 5, rate: 4 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.dizzy.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The ride a check case asks for, over the reader's. */
function spinFrom(now: Spin, setting: CheckSetting): Spin {
  return {
    speed_deg_s: settingNumber(setting, "speed_deg_s", now.speed_deg_s),
    turn_s: settingNumber(setting, "turn_s", now.turn_s),
    brake_s: settingNumber(setting, "brake_s", now.brake_s),
    tau_s: settingNumber(setting, "tau_s", now.tau_s),
  };
}

const endOf = (spin: Spin, shown: DizzyFigures) =>
  spin.turn_s + spin.brake_s + Math.max(WATCHED.least, shown.lasts_s) + WATCHED.rest;

/**
 * Why the room keeps turning (`experiments.dizzy`): a swivel chair in the dark, how its turning feels and the ring of
 * liquid in the inner ear that says so, from the browser port (`simulate/dizzy.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DizzyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dizzy as DizzyRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dizzy"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dizzy.at.chair")}</p>
          <p>{t("experiments.dizzy.at.stop")}</p>
        </>
      }
      whatHappens={<DizzyModel />}
      computed={<DizzyComputed />}
      sweetSpot={<DizzyTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DizzyPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The last seconds before the stop and what is felt after it, again and again, for the overview. */
export function DizzyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dizzy as DizzyRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Spin } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const from = start.turn_s - PREVIEW.before;
  const [clock, setClock] = useState(from);
  const shown = figures(start);
  const end = endOf(start, shown);
  useFrameLoop(running, (dt) => setClock((was) => (was >= end ? from : was + dt * PREVIEW.rate)));
  return <RideView spin={start} shown={shown} now={state(start, clock)} clock={clock} />;
}

/** What the chair does and what is felt of it, in words that change only with the phase. */
function useStatus(spin: Spin, now: State, clock: number): string {
  const { p } = useWords();
  const chair = clock <= 0 || clock >= spin.turn_s + spin.brake_s ? "stands" : clock > spin.turn_s ? "brakes" : "turns";
  const felt = Math.abs(now.felt_deg_s) < FADED_DEG_S ? "nothing" : now.felt_deg_s > 0 ? "on" : "back";
  return `${p(`status.${chair}`)} ${p(`status.${felt}`)}`;
}

/** The chair's speed, how long it turns and brakes, and how slowly the feeling fades. */
function DizzySliders({ spin, onChange }: { spin: Spin; onChange: (change: Partial<Spin>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="°/s"
        value={spin.speed_deg_s}
        min={SPEED_DEG_S[0]}
        max={SPEED_DEG_S[1]}
        step={5}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_deg_s: clamp(v, SPEED_DEG_S) })}
      />
      <SliderField
        label={p("turn")}
        unit="s"
        value={spin.turn_s}
        min={TURN_S[0]}
        max={TURN_S[1]}
        step={1}
        digits={1}
        hint={p("turn_hint")}
        onChange={(v) => onChange({ turn_s: clamp(v, TURN_S) })}
      />
      <SliderField
        label={p("brake")}
        unit="s"
        value={spin.brake_s}
        min={BRAKE_S[0]}
        max={BRAKE_S[1]}
        step={0.5}
        digits={1}
        hint={p("brake_hint")}
        onChange={(v) => onChange({ brake_s: clamp(v, BRAKE_S) })}
      />
      <SliderField
        label={p("tau")}
        unit="s"
        value={spin.tau_s}
        min={TAU_S[0]}
        max={TAU_S[1]}
        step={0.01}
        digits={2}
        hint={p("tau_hint")}
        onChange={(v) => onChange({ tau_s: clamp(v, TAU_S) })}
      />
    </>
  );
}

function DizzyTiles({ shown }: { shown: DizzyFigures }) {
  const { p, n } = useWords();
  return (
    <Figures
      tiles={[
        { key: "lasts", label: p("lasts_tile"), value: shown.lasts_s, digits: 0, unit: "s" },
        { key: "after", label: p("after_tile"), value: Math.abs(shown.after_deg_s), digits: 0, unit: "°/s" },
        { key: "unfelt", label: p("unfelt_tile"), value: shown.unfelt_s, digits: 0, unit: "s" },
        {
          key: "turns",
          label: p("turns_tile"),
          value: shown.turns,
          digits: 1,
          note: p("turns_note", { felt: n(shown.felt_turns, 1) }),
        },
        {
          key: "shift",
          label: p("shift_tile"),
          value: shown.shift_deg,
          digits: 2,
          unit: "°",
        },
      ]}
    />
  );
}

function DizzyPlay({ start }: { start: Spin }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [spin, setSpin] = useState<Spin>(start);
  const [speed, setSpeed] = useState<Speed>(4);
  const [clock, setClock] = useState(0);
  // The clock as the frames add to it: several can come before React draws again.
  const time = useRef(0);
  const shown = figures(spin);
  const end = endOf(spin, shown);
  const now = state(spin, clock);
  const status = useStatus(spin, now, clock);

  const moveTo = (s: number) => {
    time.current = s;
    setClock(s);
  };

  useFrameLoop(running, (dt) => {
    moveTo(Math.min(time.current + dt * speed, end));
    if (time.current >= end) setRunning(false);
  });

  /** Another ride: the chair starts from rest. */
  const ride = (next: Spin) => {
    setSpin(next);
    moveTo(0);
    setRunning(true);
  };

  // A check case's "Set it up": its ride.
  useCheckSetting("dizzy", (setting) => {
    ride(spinFrom(spin, setting));
    return true;
  });

  /** Run from the start again where the ride is already over. */
  const play = (on: boolean) => {
    if (on && time.current >= end) moveTo(0);
    setRunning(on);
  };

  /** The brake put on now: to the next tenth of a second, so that what has been stays as it was. */
  const brake = () => {
    setSpin({ ...spin, turn_s: clamp(Math.ceil(time.current * 10) / 10, TURN_S) });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="accent" size="sm" disabled={clock <= 0 || clock >= spin.turn_s} onClick={brake}>
            {p("stop")}
          </Button>
          <RunPauseButton running={running} onRunningChange={play} started={clock > 0} />
          <RestartButton onClick={() => moveTo(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <div className="flex flex-wrap items-end gap-3">
            <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
            <Button variant="secondary" size="sm" onClick={() => ride({ ...spin, tau_s: UNTRAINED_S })}>
              {p("untrained", { tau: n(UNTRAINED_S, 2) })}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => ride({ ...spin, tau_s: DANCERS_S })}>
              {p("dancers", { tau: n(DANCERS_S, 2) })}
            </Button>
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <RideView spin={spin} shown={shown} now={now} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <FeelingChart spin={spin} end={end} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dizzy.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DizzySliders spin={spin} onChange={(change) => ride({ ...spin, ...change })} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DizzyTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
