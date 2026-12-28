import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PythagorasRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pythagoras";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { PythagorasComputed, PythagorasModel, PythagorasTrick } from "./pythagoras-sections";
import { ShareChart, WheelView } from "./pythagoras-views";
import {
  ANGLE_DEG,
  figures,
  pour,
  SIDE_CM,
  STEP_S,
  type PythagorasFigures,
  type Setup,
  type Shape,
  type Water,
} from "./simulate/pythagoras";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the wheel turns by itself, ° a second: half a turn takes three seconds. */
const TURN_DEG_S = 60;
/** Water that moves less than this between two frames stands, and a box with less than this is empty to the eye, L. */
const STILL_L = 1e-9;
const NAUGHT_L = 5e-4;
/** The longest step a late frame may take, s. */
const LONGEST_S = 0.1;
/** The preview opens this long after the wheel was turned over, and rests this long before it turns again, s. */
const OPENS_S = 1.5;
const REST_S = 2.5;

const SHAPES: readonly Shape[] = ["square", "triangle", "strip"];
const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** The wheel and its water: where it is turned to and where it is going, °; whether anything still moves; the time not yet poured, s. */
interface Wheel {
  turn: number;
  goal: number;
  moving: boolean;
  owed: number;
  water: Water;
}

/** The wheel at its start: the third box on top and empty, the other two full. */
function filled(setup: Setup): Wheel {
  const { a_l, b_l } = figures(setup);
  return { turn: 0, goal: 0, moving: false, owed: 0, water: { a_l, b_l, c_l: 0, from_a_l_s: 0, from_b_l_s: 0 } };
}

/** The wheel on its way to the next half turn, or, if it was on its way already, as it is. */
function tipped(wheel: Wheel): Wheel {
  if (wheel.moving) return wheel;
  const turn = wheel.turn >= 360 ? 0 : wheel.turn;
  return { ...wheel, turn, goal: turn < 180 ? 180 : 360, moving: true };
}

/** The wheel `dt` seconds later: turned towards its goal, the water poured in the engine's whole steps. */
function later(setup: Setup, wheel: Wheel, dt: number): Wheel {
  const { goal, water } = wheel;
  const turn = goal > wheel.turn ? Math.min(goal, wheel.turn + TURN_DEG_S * dt) : goal;
  const time = wheel.owed + dt;
  const steps = Math.floor(time / STEP_S + 1e-6);
  if (steps === 0) return { ...wheel, turn, owed: time };
  const next = pour(setup, turn, [water.a_l, water.b_l, water.c_l], steps * STEP_S);
  const moved = Math.abs(next.a_l - water.a_l) + Math.abs(next.b_l - water.b_l) + Math.abs(next.c_l - water.c_l);
  return {
    turn,
    goal,
    moving: turn !== goal || moved > STILL_L,
    owed: Math.max(0, time - steps * STEP_S),
    water: next,
  };
}

/** The wheel at its goal with all its water at rest, at once: for a reader who asked for reduced motion, and for a check case. */
function settled(setup: Setup, wheel: Wheel): Wheel {
  let next: Wheel = { ...wheel, turn: wheel.goal, moving: true };
  for (let i = 0; i < 40 && next.moving; i += 1) next = later(setup, next, 1);
  return { ...next, moving: false };
}

/**
 * Two squares fill a third (`experiments.pythagoras`): flat boxes of water on a triangle's sides, on a wheel that is turned over, from the
 * browser port (`simulate/pythagoras.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PythagorasPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pythagoras as PythagorasRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="pythagoras"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pythagoras.at.wheel")}</p>
          <p>{t("experiments.pythagoras.at.page")}</p>
        </>
      }
      whatHappens={<PythagorasModel />}
      computed={<PythagorasComputed />}
      sweetSpot={<PythagorasTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PythagorasPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wheel turned over again and again, for the overview. */
export function PythagorasPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pythagoras as PythagorasRequest | undefined;
  return start ? <PythagorasPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Where the water is, and the running sentence with the widest numbers it comes to. */
function useStatus(shown: PythagorasFigures, water: Water): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (litres: number) => formatNumber(litres, 2, locale);
  const say = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.pythagoras.play.status.${key}`, values);
  const left = water.a_l + water.b_l;
  const between = (now: number, others: number) =>
    say("between", { now: n(now), room: n(shown.room_l), left: n(others) });
  const widest = [between(Math.min(shown.room_l, shown.water_l), shown.water_l)];
  if (water.c_l < NAUGHT_L) return { status: say("ready", { water: n(shown.water_l) }), widest };
  if (left < NAUGHT_L) {
    const fits = Math.abs(shown.missing_l) < NAUGHT_L;
    return {
      status: fits ? say("fits", { water: n(shown.water_l) }) : say("gap", { gap: n(shown.missing_l) }),
      widest,
    };
  }
  if (shown.room_l - water.c_l < NAUGHT_L) return { status: say("over", { left: n(left) }), widest };
  return { status: between(water.c_l, left), widest };
}

/** What stands on the triangle's sides, the two sides and the angle between them. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pythagoras.play.${key}`);
  const side = (label: string, value: number, mark: number, set: (cm: number) => void) => (
    <SliderField
      label={label}
      unit="cm"
      value={value}
      min={SIDE_CM[0]}
      max={SIDE_CM[1]}
      step={1}
      digits={0}
      marks={[mark]}
      onChange={(v) => set(Math.round(clamp(v, SIDE_CM)))}
    />
  );
  return (
    <>
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.shape}
        onChange={(v: Shape) => onChange({ shape: v })}
        options={SHAPES.map((shape) => ({ value: shape, label: p(`shapes.${shape}`) }))}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        marks={[90]}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: Math.round(clamp(v, ANGLE_DEG)) })}
      />
      {side(p("side_a"), setup.a_cm, 30, (a_cm) => onChange({ a_cm }))}
      {side(p("side_b"), setup.b_cm, 40, (b_cm) => onChange({ b_cm }))}
    </>
  );
}

function Tiles({ shown }: { shown: PythagorasFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.pythagoras.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("area_a", shown.area_a_cm2, 0, "cm²"),
        tile("area_b", shown.area_b_cm2, 0, "cm²"),
        tile("area_c", shown.area_c_cm2, 0, "cm²"),
        tile("side_c", shown.c_cm, 1, "cm"),
      ]}
    />
  );
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    a_cm: settingNumber(setting, "a_cm", current.a_cm),
    b_cm: settingNumber(setting, "b_cm", current.b_cm),
    angle_deg: settingNumber(setting, "angle_deg", current.angle_deg),
    shape: SHAPES.find((shape) => shape === setting.shape) ?? current.shape,
  };
}

/** The preview's first picture: the wheel just turned over, the water on its way down. */
function opened(setup: Setup): Wheel {
  const { a_l, b_l } = figures(setup);
  return { turn: 180, goal: 180, moving: true, owed: 0, water: pour(setup, 180, [a_l, b_l, 0], OPENS_S) };
}

function PythagorasPlay({ start, preview = false, paused = false }: { start: PythagorasRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [wheel, setWheel] = useState<Wheel>(() => (preview ? opened(start) : filled(start)));
  /** In the preview, how long the wheel has stood, s. */
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const { status, widest } = useStatus(shown, wheel.water);

  useFrameLoop(running, (dt) => {
    if (wheel.moving) {
      const next = later(setup, wheel, Math.min(dt, LONGEST_S));
      setWheel(next);
      if (!next.moving && !preview) setRunning(false);
      return;
    }
    if (!preview) {
      setRunning(false);
      return;
    }
    setRested(rested + dt >= REST_S ? 0 : rested + dt);
    if (rested + dt >= REST_S) setWheel(tipped(wheel));
  });

  /** Tips the wheel over, or goes on, or stops. For a reader who asked for reduced motion the water is at rest at once. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setWheel((now) => settled(setup, tipped(now)));
      return;
    }
    if (on) setWheel(tipped);
    setRunning(on);
  };
  /** The wheel turned by hand: it stands where the hand leaves it, and the water runs. */
  const turnTo = (degrees: number) => {
    const turn = clamp(degrees, [0, 360]);
    const next: Wheel = { ...wheel, turn, goal: turn, moving: true };
    const moves = startsRunning();
    setWheel(moves ? next : settled(setup, next));
    setRunning(moves);
  };
  /** Another triangle or other boxes: filled anew, the third box on top. */
  const change = (next: Partial<Setup>) => {
    const other = { ...setup, ...next };
    setRunning(false);
    setSetup(other);
    setWheel(filled(other));
  };

  // A check case's "Set it up": its triangle and boxes, tipped over, the water at rest.
  useCheckSetting("pythagoras", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setRunning(false);
    setSetup(next);
    setWheel(settled(next, { ...filled(next), goal: settingNumber(setting, "turn_deg", 180) }));
    return true;
  });

  const scene = <WheelView setup={setup} turn={wheel.turn} water={wheel.water} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.pythagoras.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={wheel.moving} onRunningChange={go} />
          <RestartButton onClick={() => setWheel(filled(setup))} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ShareChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          {/* The clock turns the wheel, so a reader who types in its field stops it first. */}
          <div onFocusCapture={() => wheel.turn !== wheel.goal && setRunning(false)}>
            <SliderField
              label={p("turn")}
              unit="°"
              value={wheel.turn}
              min={0}
              max={360}
              step={1}
              digits={0}
              marks={[180]}
              hint={p("turn_hint")}
              onChange={turnTo}
            />
          </div>
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
