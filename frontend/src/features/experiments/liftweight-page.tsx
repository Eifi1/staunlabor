import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { formatNumber } from "@/shared/lib/format";
import type { LiftweightRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/liftweight";
import { ExhibitFrame } from "./exhibit-frame";
import { LiftweightComputed, LiftweightModel, LiftweightTrick } from "./liftweight-sections";
import { IDLE_W, kwText, PowerChart, SceneView, useLiftWords } from "./liftweight-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CAR_KG,
  figures,
  GRIP,
  LOAD_KG,
  RATED_KG,
  WEIGHT_KG,
  type Ride,
  type RideFigures,
  type Way,
} from "./simulate/liftweight";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WAYS: readonly Way[] = ["up", "down"];
/** How long a ride is drawn, s; the lift itself takes 25. */
const RIDE_S = 6;
/** The preview's two rides, a rest after each, in rides; and where it starts, and stands still where it may not move. */
const REST = 1.15;
const STILL = 0.3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const back = (way: Way): Way => (way === "up" ? "down" : "up");

/** The ride a check case asks for, over the reader's. */
function rideFrom(current: Ride, setting: CheckSetting): Ride {
  return {
    load_kg: settingNumber(setting, "load_kg", current.load_kg),
    weight_kg: settingNumber(setting, "weight_kg", current.weight_kg),
    way: WAYS.find((way) => way === setting.way) ?? current.way,
  };
}

/**
 * The lift that lifts itself (`experiments.liftweight`): a car, a counterweight and the wheel between them; from the browser port
 * (`simulate/liftweight.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LiftweightPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.liftweight as LiftweightRequest | undefined) ?? null;
  const [chosen, setRide] = useState<Ride | null>(null);
  const ride = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="liftweight"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.liftweight.at.lift")}</p>
          <p>{t("experiments.liftweight.at.page")}</p>
        </>
      }
      whatHappens={<LiftweightModel />}
      computed={<LiftweightComputed />}
      sweetSpot={<LiftweightTrick ride={ride} />}
    >
      {defaults.isPending || !ride ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LiftweightPlay ride={ride} onRide={setRide} />
      )}
    </ExhibitFrame>
  );
}

/** The empty lift up and down again, for the overview: the meter runs backwards, then forwards. */
export function LiftweightPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.liftweight as LiftweightRequest | undefined;
  const [clock, setClock] = useState(STILL);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt / RIDE_S) % (2 * REST)));
  if (!start) return <PreviewPending />;
  const down = clock >= REST;
  const ride: Ride = { ...start, way: down ? "down" : "up" };
  const f = figures(ride);
  const at = Math.min(1, down ? clock - REST : clock);
  const before = down ? (figures({ ...start, way: "up" }).ride_wh ?? 0) : 0;
  return <SceneView ride={ride} f={f} at={at} meter={before + (f.ride_wh ?? 0) * at} />;
}

/** What the reader is told: which side is heavier, and whether the motor lifts or brakes. */
function useStatus(ride: Ride, f: RideFigures): string {
  const { say, locale } = useLiftWords();
  if (f.ratio === null) return say("play.status.none");
  if (f.power_w === null) {
    const ratio = formatNumber(f.ratio, 2, locale);
    // Rounded to the side on which the rope still holds.
    if (f.pull_kg > 0)
      return say("play.status.light", { ratio, kg: formatNumber(Math.ceil(f.lightest_kg), 0, locale) });
    return say("play.status.heavy", { ratio, kg: formatNumber(Math.floor(f.heaviest_kg), 0, locale) });
  }
  const values = { kg: formatNumber(Math.abs(f.pull_kg), 0, locale), kw: kwText(f.power_w, locale) };
  if (Math.abs(f.power_w) < IDLE_W) return say("play.status.idle", values);
  if (f.pull_kg === 0) return say("play.status.even", values);
  if (f.power_w < 0) return say(`play.status.gives_${ride.way}`, values);
  // The heavier side sinks, but friction eats more than its weight brings.
  const sinks = ride.way === "up" ? f.pull_kg < 0 : f.pull_kg > 0;
  return say(sinks ? "play.status.friction" : `play.status.takes_${ride.way}`, values);
}

interface ControlsProps {
  ride: Ride;
  onRide: (next: Partial<Ride>) => void;
  f: RideFigures;
}

/** The people, the counterweight, the way, what follows and the figures. */
function LiftControls({ ride, onRide, f }: ControlsProps) {
  const { say } = useLiftWords();
  const status = useStatus(ride, f);
  const p = (key: string) => say(`play.${key}`);
  return (
    <>
      <SliderField
        label={p("load")}
        unit="kg"
        value={ride.load_kg}
        min={LOAD_KG[0]}
        max={LOAD_KG[1]}
        step={10}
        digits={0}
        marks={[360]}
        hint={p("load_hint")}
        onChange={(v) => onRide({ load_kg: clamp(v, LOAD_KG) })}
      />
      <SliderField
        label={p("weight")}
        unit="kg"
        value={ride.weight_kg}
        min={WEIGHT_KG[0]}
        max={WEIGHT_KG[1]}
        step={10}
        digits={0}
        marks={[1360]}
        hint={p("weight_hint")}
        onChange={(v) => onRide({ weight_kg: clamp(v, WEIGHT_KG) })}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        value={ride.way}
        onChange={(way: Way) => onRide({ way })}
        options={WAYS.map((value) => ({ value, label: p(value) }))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "ride", label: p("ride_tile"), value: f.ride_wh, digits: 1, unit: "Wh" },
          { key: "round", label: p("round_tile"), value: f.round_wh, digits: 1, unit: "Wh" },
          { key: "drum", label: p("drum_tile"), value: f.drum_w / 1000, digits: 1, unit: "kW" },
          { key: "worst", label: p("worst_tile"), value: f.worst_w / 1000, digits: 1, unit: "kW" },
          {
            key: "grip",
            label: p("grip_tile"),
            value: f.ratio === null ? null : (100 * f.ratio) / GRIP,
            digits: 0,
            unit: "%",
            note: f.holds ? undefined : p("grip_note"),
          },
        ]}
      />
    </>
  );
}

function LiftweightPlay({ ride, onRide }: { ride: Ride; onRide: (next: Ride) => void }) {
  const { say } = useLiftWords();
  const { running, setRunning } = useRunning({ initially: false });
  // How far this ride has come, naught to one, and what the meter counted on the rides before it, Wh.
  const [at, setAt] = useState(0);
  const [before, setBefore] = useState(0);
  const f = useMemo(() => figures(ride), [ride]);
  const meter = before + (f.ride_wh ?? 0) * at;
  const over = at >= 1;
  const p = (key: string) => say(`play.${key}`);

  useFrameLoop(running && f.holds, (dt) => {
    const next = Math.min(1, at + dt / RIDE_S);
    setAt(next);
    if (next >= 1) setRunning(false);
  });

  /** People get in or out, or the lift turns round: after a ride it leaves from where it stands and the meter keeps what it
   *  counted; a ride broken off does not count. Another counterweight is another lift, and its meter starts anew. */
  const set = (next: Partial<Ride>) => {
    setRunning(false);
    setAt(0);
    setBefore(next.weight_kg !== undefined ? 0 : over ? meter : before);
    onRide({ ...ride, way: over ? back(ride.way) : ride.way, ...next });
  };

  // A check case's "Set it up": its ride, at rest.
  useCheckSetting("liftweight", (setting) => {
    set(rideFrom(ride, setting));
    return true;
  });

  /** On from where it is; at the end of a ride, the way back. */
  const go = (on: boolean) => {
    if (on && over) set({});
    setRunning(on);
  };
  const restart = () => {
    setAt(0);
    setBefore(0);
  };
  const level = ride.weight_kg - CAR_KG;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && f.holds}
            onRunningChange={go}
            started={at > 0 && !over}
            disabled={!f.holds}
          />
          <RestartButton onClick={restart} onRunningChange={(on) => setRunning(on && f.holds)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => set({ load_kg: 0 })}>
            {p("empty")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={level < 0 || level > RATED_KG}
            onClick={() => set({ load_kg: level })}
          >
            {p("level")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ load_kg: RATED_KG })}>
            {p("full")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SceneView ride={ride} f={f} at={at} meter={meter} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <PowerChart ride={ride} f={f} />
            <figcaption className="text-center text-caption text-muted">{say("power.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LiftControls ride={ride} onRide={set} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
