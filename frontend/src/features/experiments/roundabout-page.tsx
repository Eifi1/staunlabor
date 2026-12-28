import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RoundaboutRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/roundabout";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RoundaboutComputed, RoundaboutModel, RoundaboutTrick } from "./roundabout-sections";
import { MomentumBars, SceneView, type Child } from "./roundabout-views";
import { figures, type Ride, type RideFigures, type Way } from "./simulate/roundabout";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WAYS: readonly Way[] = ["with", "in", "against"];
/** The sliders' ends. */
const RUN_M_S = { lowest: 0, highest: 6 } as const;
const TURNS_S = { lowest: 0, highest: 0.6 } as const;
const CHILD_KG = { lowest: 10, highest: 80 } as const;
const DISC_KG = { lowest: 50, highest: 300 } as const;
const RADIUS_M = { lowest: 1, highest: 2.5 } as const;
/** The run-up is drawn for this long at most, and from no further off than this; a walk between rim and middle takes this long. */
const RUN_UP = { seconds: 1.2, metres: 2.5 } as const;
const WALK_S = 1.5;
/** The preview: when the child runs, when it walks inwards and how far, when it starts again. */
const PREVIEW = { run: 1, walk: 3, place: 0.25, loop: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Where the play is: the disc's angle, and the child waiting, `t` seconds into its run-up, or riding. */
interface Moment {
  phase: "before" | "run" | "on";
  t: number;
  angle: number;
  /** The rider's place, 0 in the middle, 1 at the rim, and where it is walking to. */
  place: number;
  target: number;
  /** The rider's angle from the marked bar. */
  seat: number;
}

const BEFORE: Moment = { phase: "before", t: 0, angle: 0, place: 1, target: 1, seat: 0 };

/** How long the child runs until it is at the rim. */
const runUpS = (ride: Ride) => (ride.run_m_s === 0 ? 0 : Math.min(RUN_UP.seconds, RUN_UP.metres / ride.run_m_s));

/** The child lands: at the rim, on the drawing's left side. */
const landed = (m: Moment, place = 1): Moment => ({
  ...m,
  phase: "on",
  t: 0,
  place,
  target: place,
  seat: Math.PI - m.angle,
});

/** The play `dt` seconds on. */
function step(m: Moment, ride: Ride, dt: number): Moment {
  const turns = m.phase === "on" ? figures(ride, m.place).now_turns_s : ride.turns_s;
  const next = { ...m, angle: (m.angle + 2 * Math.PI * turns * dt) % (2 * Math.PI), t: m.t + dt };
  if (m.phase === "run") return next.t >= runUpS(ride) ? landed(next) : next;
  const way = clamp(m.target - m.place, -dt / WALK_S, dt / WALK_S);
  return { ...next, place: clamp(m.place + way, 0, 1) };
}

/** The preview's play: the same steps, the child sent off by the clock. */
function previewStep(m: Moment, ride: Ride, dt: number): Moment {
  const next = step(m, ride, dt);
  if (next.phase === "before" && next.t > PREVIEW.run) return { ...next, phase: "run", t: 0 };
  if (next.phase === "on" && next.t > PREVIEW.loop) return { ...BEFORE, angle: next.angle };
  if (next.phase === "on" && next.t > PREVIEW.walk) return { ...next, target: PREVIEW.place };
  return next;
}

/** Where the drawing has the child. */
function childOf(m: Moment, ride: Ride): Child {
  if (m.phase === "on") return { place: m.place, seat: m.seat };
  return { ahead: ride.run_m_s * (runUpS(ride) - (m.phase === "run" ? m.t : 0)) };
}

/** The ride a check case asks for, over the reader's. */
function rideFrom(current: Ride, setting: CheckSetting): Ride {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    disc_kg: n("disc_kg", current.disc_kg),
    radius_m: n("radius_m", current.radius_m),
    turns_s: n("turns_s", current.turns_s),
    child_kg: n("child_kg", current.child_kg),
    run_m_s: n("run_m_s", current.run_m_s),
    way: WAYS.find((way) => way === setting.way) ?? current.way,
  };
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the jump did to the turning, by the figures as they are written, so that no line says "slower" between equal numbers. */
function jumpLine(say: Say, ride: Ride, shown: RideFigures, locale: string): string {
  const n = (v: number) => formatNumber(Math.abs(v), 2, locale);
  const [from, to, none] = [n(ride.turns_s), n(shown.landed_turns_s), n(0)];
  if (ride.turns_s === 0) return to === none ? say("rest") : say("started", { to });
  if (to === none && from !== none) return say("stopped", { from });
  if (shown.landed_turns_s < 0) return say("reversed", { from, to });
  if (from === to) return say("same", { to });
  return say(shown.landed_turns_s < ride.turns_s ? "slowed" : "sped", { from, to });
}

function statusOf(say: Say, m: Moment, ride: Ride, shown: RideFigures, locale: string): string[] {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (m.phase !== "on") {
    if (ride.turns_s === 0) return [say("still")];
    return [say("before", { turns: n(ride.turns_s, 2), rim: n(shown.rim_m_s, 1) })];
  }
  const jump = jumpLine(say, ride, shown, locale);
  return m.place === 1 ? [jump] : [jump, " ", say("inside", { now: n(Math.abs(shown.now_turns_s), 2) })];
}

/**
 * The roundabout (`experiments.roundabout`): a child jumps on with the turn, straight in or against it, and walks to the middle, from
 * the browser port (`simulate/roundabout.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RoundaboutPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.roundabout as RoundaboutRequest | undefined) ?? null;
  const [chosen, setRide] = useState<Ride | null>(null);
  const ride = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="roundabout"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.roundabout.at.jump")}</p>
          <p>{t("experiments.roundabout.at.ways")}</p>
        </>
      }
      whatHappens={<RoundaboutModel />}
      computed={<RoundaboutComputed />}
      sweetSpot={<RoundaboutTrick ride={start} />}
    >
      {defaults.isPending || !ride ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RoundaboutPlay ride={ride} onRide={setRide} />
      )}
    </ExhibitFrame>
  );
}

/** The jump and the walk inwards, again and again, for the overview. */
export function RoundaboutPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.roundabout as RoundaboutRequest | undefined;
  return start ? <RoundaboutPlay ride={start} preview paused={paused} /> : <PreviewPending />;
}

/** The run, the roundabout and the rider's place, what happened and the figures, in the column beside the views. */
function RoundaboutControls({
  ride,
  onRide,
  moment,
  onPlace,
  onHold,
  shown,
}: {
  ride: Ride;
  onRide: (next: Ride) => void;
  moment: Moment;
  onPlace: (place: number) => void;
  onHold: () => void;
  shown: RideFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.roundabout.play.${key}`);
  const riding = moment.phase === "on";
  const slider = (key: Exclude<keyof Ride, "way">, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: ride[key],
    onChange: (v: number) => onRide({ ...ride, [key]: clamp(v, range.lowest, range.highest) }),
  });
  const say: Say = (key, o) => t(`experiments.roundabout.play.status.${key}`, o);
  /** A figure there is only once the child is on. */
  const after = (value: number) => (riding ? value : null);
  return (
    <>
      <SliderField {...slider("run_m_s", "m/s", RUN_M_S)} step={0.1} digits={1} />
      <SliderField {...slider("turns_s", "1/s", TURNS_S)} step={0.01} digits={2} marks={[0.3]} />
      <SliderField {...slider("child_kg", "kg", CHILD_KG)} step={1} digits={0} marks={[22]} />
      <SliderField {...slider("disc_kg", "kg", DISC_KG)} step={5} digits={0} marks={[120]} />
      <SliderField {...slider("radius_m", "m", RADIUS_M)} step={0.05} digits={2} marks={[1.8]} />
      {/* Whoever is in this field stops the child's walk, or the next frame would write over what he types. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("place")}
          hint={p("place_hint")}
          unit="%"
          min={0}
          max={100}
          step={1}
          digits={0}
          disabled={!riding}
          value={100 * moment.place}
          onChange={(v) => onPlace(clamp(v, 0, 100) / 100)}
        />
      </div>
      {/* Four lines kept free: while the child walks a second sentence joins the first, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary">
        {statusOf(say, moment, ride, shown, locale)}
      </StatusLine>
      <Figures
        tiles={[
          { key: "rim", label: p("rim"), value: shown.rim_m_s, digits: 1, unit: "m/s" },
          {
            key: "now",
            label: p("now"),
            value: riding ? shown.now_turns_s : ride.turns_s,
            digits: 2,
            unit: "1/s",
          },
          { key: "total", label: p("total"), value: after(shown.total_kg_m2_s), digits: 0, unit: "kg·m²/s" },
          { key: "lost", label: p("lost"), value: after(shown.lost_j), digits: 0, unit: "J" },
          { key: "axle", label: p("axle"), value: after(shown.axle_n_s), digits: 0, unit: "N·s" },
          { key: "walked", label: p("walked"), value: after(shown.walked_j), digits: 0, unit: "J" },
        ]}
      />
    </>
  );
}

function RoundaboutPlay({
  ride,
  onRide,
  preview = false,
  paused = false,
}: { ride: Ride; onRide?: (next: Ride) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [moment, setMoment] = useState<Moment>(BEFORE);
  const riding = moment.phase === "on";
  const shown = figures(ride, moment.place);

  useFrameLoop(running, (dt) => setMoment((m) => (preview ? previewStep : step)(m, ride, dt)));

  /** The child runs and jumps; for a reader who asked for reduced motion it is on at once. */
  const jump = () => {
    const from = { ...BEFORE, angle: moment.angle };
    if (!startsRunning()) setMoment(landed(from));
    else {
      setMoment({ ...from, phase: "run" });
      setRunning(true);
    }
  };
  /** To the middle or back to the rim, likewise at once under reduced motion. */
  const outside = moment.target > 0.5;
  const walk = () => {
    const target = outside ? 0 : 1;
    if (!startsRunning()) setMoment({ ...moment, target, place: target });
    else {
      setMoment({ ...moment, target });
      setRunning(true);
    }
  };
  /** Any change to the child or the roundabout: a new try, nobody on yet. */
  const change = (next: Ride) => {
    setMoment({ ...BEFORE, angle: moment.angle });
    onRide?.(next);
  };

  // A check case's "Set it up": its roundabout and child, the child already on it at its place.
  useCheckSetting("roundabout", (setting) => {
    if (preview || !onRide) return false;
    onRide(rideFrom(ride, setting));
    setMoment(landed({ ...BEFORE, angle: moment.angle }, clamp(settingNumber(setting, "place", 1), 0, 1)));
    return true;
  });

  const scene = <SceneView ride={ride} shown={shown} angle={moment.angle} child={childOf(moment, ride)} />;
  if (preview || !onRide) return scene;

  const p = (key: string) => t(`experiments.roundabout.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={moment.phase === "run"} onClick={jump}>
            {p("jump")}
          </Button>
          <Button size="sm" variant="secondary" disabled={!riding} onClick={walk}>
            {p(outside ? "inwards" : "outwards")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} started={moment.t > 0 || riding} />
          <RestartButton onClick={() => setMoment(BEFORE)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={ride.way}
            onChange={(way: Way) => change({ ...ride, way })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <MomentumBars shown={shown} riding={riding} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.roundabout.bars.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RoundaboutControls
            ride={ride}
            onRide={change}
            moment={moment}
            onPlace={(place) => setMoment({ ...moment, place, target: place })}
            onHold={() => setMoment((m) => ({ ...m, target: m.place }))}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
