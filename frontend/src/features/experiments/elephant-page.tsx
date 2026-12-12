import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button, Chip, Switch, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElephantRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ElephantBuild, ElephantComputed, ElephantModel, ElephantTrick } from "./elephant-sections";
import { ElephantView, JET_DRAWN_M, type Streak } from "./elephant-view";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import {
  STEP_S,
  airSpeed,
  axes,
  cover,
  fallen,
  jetCoordinates,
  startState,
  step,
  width,
  type State,
} from "./simulate/elephant";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { HeldAnswer, useHeld } from "./held";
import { STAGE } from "./stage";
import { useElephantFigures, useExperimentsDefaults } from "./use-experiments";
import { G } from "./simulate/constants";

/** A push across: the ball given this speed sideways, about what a flick of a finger gives. */
const PUSH_M_S = 0.8;
/** The auto mode tilts the trunk this many degrees a second, and waits this long once the ball is down. */
const AUTO_DEG_PER_S = 3;
const AUTO_PAUSE_S = 1.5;
/** The steepest the page's slider tilts the trunk. */
const MAX_TILT = 60;
/** How fast the trunk turns to the tilt the reader sets, degrees a second: a
 *  trunk turned by hand, not one that jumps. A jump of 30° swings the jet out
 *  from under the ball in no time, and it falls — true, and not the exhibit. */
const TURN_DEG_PER_S = 15;
/** The air in the drawing moves at the jet's speed times this, so an eye can follow it. */
const SLOW = 0.06;
const STREAKS = 70;
/** Where the floor is, metres below the opening, as the drawing has it. */
const FLOOR_M = -0.55;

interface Sim {
  state: State;
  tilt: number;
  /** Seconds since the ball fell, while it lies on the floor in the auto mode. */
  down: number | null;
  streaks: { s: number; q: number }[];
}

interface View {
  ball: [number, number];
  s: number;
  e: number;
  air: number;
  tilt: number;
  status: "resting" | "floating" | "fallen";
  streaks: Streak[];
}

const freshStreaks = () =>
  Array.from({ length: STREAKS }, () => ({ s: Math.random() * JET_DRAWN_M, q: Math.random() * 2 - 1 }));

/**
 * The Bernoulli elephant (`experiments.elephant`): a ball floating on the air
 * an elephant blows up through its trunk. The ball's flight is the engine's,
 * stepped in the browser every frame (`simulate/elephant.ts`, held by
 * `simulate.test.ts`), with the air, the tilt and the pushes the reader sets;
 * the float height, the curves and the tilt it falls at are the server's.
 */
export function ElephantPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<ElephantRequest | null>(null);
  const exhibit = build ?? defaults.data?.elephant ?? null;
  const figures = useElephantFigures(exhibit);

  return (
    <ExhibitFrame
      exhibit="elephant"
      atTheExhibit={
        <>
          <p>{t("experiments.elephant.at.blow")}</p>
          <p>{t("experiments.elephant.at.float")}</p>
        </>
      }
      whatHappens={<ElephantModel />}
      computed={<ElephantComputed />}
      sweetSpot={<ElephantTrick figures={figures.data ?? null} exhibit={exhibit} />}
    >
      {defaults.isPending || !exhibit ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ElephantPlay exhibit={exhibit} onChange={setBuild} limit={figures.data?.tilt_limit_deg ?? null} />
          <ElephantBuild exhibit={exhibit} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's auto mode alone, for the overview's previews
 *  (`preview-mode.tsx`): the jet tilted slowly until the ball falls, and set
 *  on the trunk again. */
export function ElephantPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const exhibit = defaults.data?.elephant;
  return exhibit ? (
    <ElephantPlay exhibit={exhibit} onChange={() => {}} limit={null} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function ElephantPlay({
  exhibit,
  onChange,
  limit,
  preview = false,
  paused = false,
}: {
  exhibit: ElephantRequest;
  onChange: (next: ElephantRequest) => void;
  limit: number | null;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [tilt, setTilt] = useState(0);
  const [auto, setAuto] = useState(preview);
  // How far it tilts before the ball falls, once the reader has seen it fall.
  const held = useHeld();
  const show = held.show;
  const { running, setRunning } = useRunning({ preview, paused });
  // The ball set on the trunk, once: a state's initialiser, so the render never
  // reads the ref the loop then steps.
  const [initial] = useState<Sim>(() => ({
    state: startState(exhibit),
    tilt: 0,
    down: null,
    streaks: freshStreaks(),
  }));
  const sim = useRef<Sim>(initial);
  const [view, setView] = useState<View>(() => viewOf(exhibit, initial));
  // The loop reads the latest build and tilt without restarting: a change acts
  // on the ball in the air rather than setting it back on the trunk.
  useFrameLoop(running, (dt) => {
    const current = sim.current;
    const el = exhibit;
    if (auto) {
      if (current.down !== null) {
        current.down += dt;
        if (current.down > AUTO_PAUSE_S) {
          current.tilt = 0;
          current.state = startState(el);
          current.down = null;
        }
      } else current.tilt = Math.min(MAX_TILT, current.tilt + AUTO_DEG_PER_S * dt);
    } else {
      const turn = TURN_DEG_PER_S * dt;
      current.tilt = Math.max(current.tilt - turn, Math.min(current.tilt + turn, tilt));
    }
    const steps = Math.round(dt / STEP_S);
    for (let k = 0; k < steps; k += 1) {
      if (current.down === null && fallen(el, current.state)) current.down = 0;
      current.state = current.down === null ? step(el, current.tilt, current.state) : drop(el, current.state);
    }
    moveStreaks(el, current, dt);
    setView(viewOf(el, current));
    if (current.down !== null) show();
    if (auto) setTilt(Math.round(current.tilt));
  });

  const push = (sign: 1 | -1) => {
    if (sim.current.down !== null) return;
    const [x, y, vx, vy] = sim.current.state;
    sim.current.state = [x, y, vx + sign * PUSH_M_S, vy];
    // A push or a tilt is the reader asking to see the ball answer: paused
    // (reduced motion), it starts the clock.
    setRunning(true);
  };
  const restart = () => {
    sim.current.state = startState(exhibit, tilt);
    sim.current.down = null;
    sim.current.tilt = tilt;
    setView(viewOf(exhibit, sim.current));
  };
  // A check case's "Set it up" takes the whole case here: the build, the
  // tilt, and the ball set back on the rim, as a change in the air would not.
  useCheckSetting("elephant", (setting) => {
    if (preview) return false;
    const next: ElephantRequest = {
      ...exhibit,
      jet: {
        ...exhibit.jet,
        opening_m: settingNumber(setting, "opening_m", exhibit.jet.opening_m),
        speed_m_s: settingNumber(setting, "speed_m_s", exhibit.jet.speed_m_s),
      },
      ball: {
        ...exhibit.ball,
        diameter_m: settingNumber(setting, "diameter_m", exhibit.ball.diameter_m),
        mass_kg: settingNumber(setting, "mass_kg", exhibit.ball.mass_kg),
      },
      coanda: settingNumber(setting, "coanda", exhibit.coanda),
    };
    const nextTilt = settingNumber(setting, "tilt", tilt);
    setAuto(false);
    setTilt(nextTilt);
    sim.current.state = startState(next, nextTilt);
    sim.current.down = null;
    sim.current.tilt = nextTilt;
    setView(viewOf(next, sim.current));
    onChange(next);
    return true;
  });
  const flow = exhibit.jet.speed_m_s * Math.PI * (exhibit.jet.opening_m ** 2 / 4) * 3600;

  if (preview) return <ElephantView elephant={exhibit} tiltDeg={view.tilt} ball={view.ball} streaks={view.streaks} />;
  return (
    <WidgetCard
      title={t("experiments.elephant.play.title")}
      hint={t(auto ? "experiments.elephant.play.hint_auto" : "experiments.elephant.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={restart} />
        </>
      }
    >
      <div className={`view-group grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_18rem] ${STAGE.withSide}`}>
        <ElephantView elephant={exhibit} tiltDeg={view.tilt} ball={view.ball} streaks={view.streaks} />
        <div className="space-y-4">
          <SliderField
            label={t("experiments.elephant.play.air")}
            unit="m/s"
            value={exhibit.jet.speed_m_s}
            min={5}
            max={25}
            step={0.5}
            digits={1}
            hint={t("experiments.elephant.play.air_hint", { flow: formatNumber(flow, 0, locale) })}
            onChange={(v) => onChange({ ...exhibit, jet: { ...exhibit.jet, speed_m_s: v } })}
          />
          <SliderField
            label={t("experiments.elephant.play.tilt")}
            unit="°"
            value={tilt}
            min={0}
            max={MAX_TILT}
            step={1}
            digits={0}
            hint={t("experiments.elephant.play.tilt_hint")}
            onChange={(v) => {
              setAuto(false);
              setTilt(v);
              setRunning(true);
            }}
          />
          <Switch
            label={t("experiments.elephant.play.auto")}
            description={t("experiments.elephant.play.auto_hint", { rate: formatNumber(AUTO_DEG_PER_S, 0, locale) })}
            checked={auto}
            onCheckedChange={(on) => {
              setAuto(on);
              if (on) {
                setRunning(true);
                sim.current.tilt = 0;
                sim.current.state = startState(exhibit);
                sim.current.down = null;
              }
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => push(-1)} disabled={view.status === "fallen"}>
              <ArrowLeft className="size-4" aria-hidden />
              {t("experiments.elephant.play.push_left")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => push(1)} disabled={view.status === "fallen"}>
              {t("experiments.elephant.play.push_right")}
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          </div>
          <Chip tone={view.status === "floating" ? "success" : view.status === "fallen" ? "danger" : "neutral"}>
            {t(`experiments.elephant.play.${view.status}`)}
          </Chip>
          <Figures
            tiles={[
              {
                key: "height",
                label: t("experiments.elephant.play.height"),
                value: view.status === "fallen" ? null : view.s * 100,
                digits: 0,
                unit: "cm",
              },
              {
                key: "air",
                label: t("experiments.elephant.play.air_at_ball"),
                value: view.status === "fallen" ? null : view.air,
                digits: 1,
                unit: "m/s",
              },
              {
                key: "off",
                label: t("experiments.elephant.play.off_axis"),
                value: view.status === "fallen" ? null : Math.abs(view.e) * 100,
                digits: 1,
                unit: "cm",
              },
              {
                key: "limit",
                label: t("experiments.elephant.play.falls_at"),
                value: limit,
                digits: 0,
                unit: "°",
                held: !held.shown,
              },
            ]}
          />
          {/* The tile itself is the answer: until then, where it will be. */}
          <HeldAnswer held={held}>{null}</HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** Out of the jet, the ball falls to the floor and lies there: the drawing's
 *  end of a fall, which the engine's run stops before. */
function drop(el: ElephantRequest, state: State): State {
  const [x, y, vx, vy] = state;
  const floor = FLOOR_M + el.ball.diameter_m / 2;
  if (y <= floor) return [x, floor, 0, 0];
  const nvy = vy - G * STEP_S;
  return [x + vx * STEP_S, Math.max(floor, y + nvy * STEP_S), vx * 0.999, nvy];
}

/** The air's streaks: each moves along the jet at the jet's speed where it is, slowed, and starts again at the trunk. */
function moveStreaks(el: ElephantRequest, sim: Sim, dt: number) {
  for (const st of sim.streaks) {
    const e = st.q * 1.4 * width(el.jet, st.s);
    st.s += airSpeed(el.jet, st.s, e) * dt * SLOW;
    if (st.s > JET_DRAWN_M) {
      st.s -= JET_DRAWN_M;
      st.q = Math.random() * 2 - 1;
    }
  }
}

function viewOf(el: ElephantRequest, sim: Sim): View {
  const [x, y] = sim.state;
  const [s, e] = jetCoordinates(sim.tilt, x, y);
  const [[ax, ay], [nx, ny]] = axes(sim.tilt);
  const resting = Math.abs(s - restOf(el)) < 1e-6 && sim.down === null;
  const u0 = Math.max(el.jet.speed_m_s, 1e-6);
  const streaks = sim.streaks.map(({ s: ss, q }) => {
    const ee = q * 1.4 * width(el.jet, ss);
    const len = (0.06 * airSpeed(el.jet, ss, ee)) / u0;
    return {
      x1: ss * ax + ee * nx,
      y1: ss * ay + ee * ny,
      x2: (ss + len) * ax + ee * nx,
      y2: (ss + len) * ay + ee * ny,
    };
  });
  return {
    ball: [x, y],
    s,
    e,
    air: Math.sqrt(cover(el, s, e).mean_square),
    tilt: sim.tilt,
    status: sim.down !== null ? "fallen" : resting ? "resting" : "floating",
    streaks,
  };
}

function restOf(el: ElephantRequest): number {
  const r = el.ball.diameter_m / 2;
  const half = el.jet.opening_m / 2;
  return Math.sqrt(r * r - half * half);
}
