import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FalseclimbRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/falseclimb";
import { ExhibitFrame } from "./exhibit-frame";
import { FalseclimbComputed, FalseclimbModel, FalseclimbTrick } from "./falseclimb-sections";
import { AFTER_S, FeltChart, FlightView } from "./falseclimb-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type FalseclimbFigures, type Flight } from "./simulate/falseclimb";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Flights one press sets: the first three have the same push along the cabin. */
const FLIGHTS = {
  level: { accel_ms2: 2, pitch_deg: 0 },
  climb: { accel_ms2: 0, pitch_deg: 11.8 },
  dive: { accel_ms2: 3.7, pitch_deg: -10 },
  brake: { accel_ms2: -2.8, pitch_deg: 0 },
} as const;
type FlightName = keyof typeof FLIGHTS;
const FLIGHT_NAMES = Object.keys(FLIGHTS) as FlightName[];

/** The sliders' ends: m/s², degrees, seconds. */
const ACCEL = [-5, 10] as const;
const PITCH = [-20, 20] as const;
const PUSH = [2, 20] as const;
const TAU = [0.5, 20] as const;
const SPEEDS = [1, 4] as const;
/** The preview: a stronger push, so that the card shows it, and how long a round lasts, s. */
const PREVIEW = { accel_ms2: 5, loop: 18 } as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * Speeding up or climbing (`experiments.falseclimb`): an aircraft that speeds up in the dark as it flies and as it
 * feels, from the browser port (`simulate/falseclimb.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function FalseclimbPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.falseclimb as FalseclimbRequest | undefined;
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  return (
    <ExhibitFrame
      exhibit="falseclimb"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.falseclimb.at.dark")}</p>
          <p>{t("experiments.falseclimb.at.ear")}</p>
          <p>{t("experiments.falseclimb.at.you")}</p>
        </>
      }
      whatHappens={<FalseclimbModel />}
      computed={<FalseclimbComputed />}
      sweetSpot={<FalseclimbTrick shown={shown} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FalseclimbPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A push in the dark, again and again, for the overview. */
export function FalseclimbPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.falseclimb as FalseclimbRequest | undefined;
  return start ? (
    <PreviewPlay start={{ ...start, accel_ms2: PREVIEW.accel_ms2 }} paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function PreviewPlay({ start, paused = false }: { start: Flight } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % PREVIEW.loop));
  return <FlightView flight={start} shown={figures(start)} t={clock} />;
}

/** What the reader is told: how the nose feels as the push ends and how it stands, and who noticed such a push. */
function useStatus(flight: Flight, shown: FalseclimbFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.falseclimb.play.status.${key}`, o);
  const deg = (value: number) => formatNumber(Number(value.toFixed(1)) + 0, 1, locale);
  const real = deg(flight.pitch_deg);
  if (flight.accel_ms2 === 0) return s("steady", { real });
  if (flight.view === "horizon") return s("seen", { real });
  const line = s(flight.accel_ms2 > 0 ? "faster" : "slower", {
    s: formatNumber(flight.push_s, 0, locale),
    felt: deg(shown.felt_end_deg),
    real,
  });
  return `${line} ${s(shown.noticed)}`;
}

/** The acceleration, the nose, how long the push lasts and how late the feeling comes. */
function FlightSliders({ flight, onChange }: { flight: Flight; onChange: (change: Partial<Flight>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.falseclimb.play.${key}`);
  return (
    <>
      <SliderField
        label={p("accel")}
        unit="m/s²"
        value={flight.accel_ms2}
        min={ACCEL[0]}
        max={ACCEL[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("accel_hint")}
        onChange={(v) => onChange({ accel_ms2: clamp(v, ACCEL) })}
      />
      <SliderField
        label={p("pitch")}
        unit="°"
        value={flight.pitch_deg}
        min={PITCH[0]}
        max={PITCH[1]}
        step={0.1}
        digits={1}
        marks={[0]}
        hint={p("pitch_hint")}
        onChange={(v) => onChange({ pitch_deg: clamp(v, PITCH) })}
      />
      <SliderField
        label={p("push")}
        unit="s"
        value={flight.push_s}
        min={PUSH[0]}
        max={PUSH[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ push_s: clamp(v, PUSH) })}
      />
      <SliderField
        label={p("tau")}
        unit="s"
        value={flight.tau_s}
        min={TAU[0]}
        max={TAU[1]}
        step={0.5}
        digits={1}
        hint={p("tau_hint")}
        onChange={(v) => onChange({ tau_s: clamp(v, TAU) })}
      />
    </>
  );
}

function FlightTiles({ shown }: { shown: FalseclimbFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.falseclimb.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "vector", label: p("vector_tile"), value: shown.vector_deg, digits: 1, unit: "°" },
        { key: "felt", label: p("felt_tile"), value: shown.felt_end_deg, digits: 1, unit: "°" },
        { key: "fades", label: p("fades_tile"), value: shown.fades_s, digits: 1, unit: "s" },
        { key: "strength", label: p("strength_tile"), value: shown.strength_g, digits: 2, unit: "g" },
        { key: "surplus", label: p("surplus_tile"), value: shown.surplus_ms2, digits: 1, unit: "m/s²" },
        { key: "climb", label: p("climb_tile"), value: shown.climb_deg, digits: 1, unit: "°" },
        { key: "gained", label: p("gained_tile"), value: shown.gained_ms * 3.6, digits: 0, unit: "km/h" },
      ]}
    />
  );
}

/** The flight a check case asks for, over the reader's. */
function flightFrom(was: Flight, setting: CheckSetting): Flight {
  const n = (key: "accel_ms2" | "pitch_deg" | "push_s" | "tau_s") => settingNumber(setting, key, was[key]);
  return {
    accel_ms2: n("accel_ms2"),
    pitch_deg: n("pitch_deg"),
    push_s: n("push_s"),
    tau_s: n("tau_s"),
    view: setting.view === "horizon" ? "horizon" : "none",
  };
}

/** The flights one press sets, and what there is to see. */
function FlightChoices({ flight, onChange }: { flight: Flight; onChange: (change: Partial<Flight>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.falseclimb.play.${key}`);
  const chosen = FLIGHT_NAMES.find(
    (name) => FLIGHTS[name].accel_ms2 === flight.accel_ms2 && FLIGHTS[name].pitch_deg === flight.pitch_deg,
  );
  return (
    <>
      <ToggleGroup
        label={p("flight")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={chosen ?? ""}
        onChange={(v: string) => {
          const name = FLIGHT_NAMES.find((one) => one === v);
          if (name) onChange(FLIGHTS[name]);
        }}
        options={FLIGHT_NAMES.map((name) => ({ value: name, label: p(`flights.${name}`) }))}
      />
      <ToggleGroup
        label={p("view")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={flight.view}
        onChange={(v: string) => onChange({ view: v === "horizon" ? "horizon" : "none" })}
        options={[
          { value: "none", label: p("views.none") },
          { value: "horizon", label: p("views.horizon") },
        ]}
      />
    </>
  );
}

function FalseclimbPlay({ start }: { start: Flight }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.falseclimb.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [flight, setFlight] = useState<Flight>(start);
  // The page opens at the end of the push, as after every change: what the status tells of is then what is drawn.
  const [clock, setClock] = useState(start.push_s);
  // Whether the clock stands where a run has brought it, not where a changed setting has put it.
  const [ran, setRan] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(flight), [flight]);
  const status = useStatus(flight, shown);
  const end = flight.push_s + AFTER_S;

  useFrameLoop(running, (dt) => {
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another flight stands at the end of its push, so that a slider's work is seen at once. */
  const change = (next: Partial<Flight>) => {
    const flown = { ...flight, ...next };
    setFlight(flown);
    setClock(flown.push_s);
    setRan(false);
    setRunning(false);
  };
  const go = (on: boolean) => {
    if (on && (!ran || clock >= end)) setClock(0);
    if (on) setRan(true);
    setRunning(on);
  };

  // A check case's "Set it up": its flight, flown from the start unless the reader asked for less motion.
  useCheckSetting("falseclimb", (setting) => {
    change(flightFrom(flight, setting));
    if (startsRunning()) {
      setClock(0);
      setRan(true);
      setRunning(true);
    }
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={ran && clock > 0 && clock < end} onRunningChange={go} />
          <RestartButton
            onClick={() => {
              setClock(0);
              setRan(true);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <FlightChoices flight={flight} onChange={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FlightView flight={flight} shown={shown} t={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <FeltChart flight={flight} shown={shown} t={clock} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FlightSliders flight={flight} onChange={change} />
          <FlightTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
