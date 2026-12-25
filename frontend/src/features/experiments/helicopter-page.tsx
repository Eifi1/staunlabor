import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HelicopterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/helicopter";
import { ExhibitFrame } from "./exhibit-frame";
import { HelicopterComputed, HelicopterModel, HelicopterTrick } from "./helicopter-sections";
import { BalanceView, HelicopterView } from "./helicopter-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ARM_M,
  DRIVES,
  figures,
  LAYOUTS,
  MAIN,
  MASS_KG,
  step,
  type HelicopterFigures,
  type Layout,
  type Setup,
  type Turn,
} from "./simulate/helicopter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the mass in kg, the push in N, the lever arm in m. */
const MASS = [600, 1270] as const;
const PUSH = [0, 1200] as const;
const ARM = [4, 7] as const;
/** The picture's rotor turns sixteen times slower than the helicopter's; the cabin turns in real time. */
const ROTOR_SHOWN_RAD_S = MAIN.tip_m_s / MAIN.radius_m / 16;
/** After three whole turns the picture stops. */
const MOST_RAD = 3 * 2 * Math.PI;
/** Less than this left over, N·m, and the cabin is said to be held: a push typed to the newton is. */
const HELD_NM = 5;
/** Slower than this, rad/s, nothing is said to turn. */
const STILL_RAD_S = 0.01;
const DEG = 180 / Math.PI;

/** What moves: the cabin, and the blades in the picture's slow time. */
interface Motion {
  turn: Turn;
  rotor: number;
}
const REST: Turn = { rate_rad_s: 0, angle_rad: 0 };
const START: Motion = { turn: REST, rotor: 0 };

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const done = (turn: Turn) => Math.abs(turn.angle_rad) >= MOST_RAD;

/** The helicopter a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "mass_kg" | "arm_m" | "push_n") => settingNumber(setting, key, current[key]);
  return {
    layout: LAYOUTS.find((layout) => layout === setting.layout) ?? current.layout,
    drive: DRIVES.find((drive) => drive === setting.drive) ?? current.drive,
    mass_kg: n("mass_kg"),
    arm_m: n("arm_m"),
    push_n: n("push_n"),
  };
}

/**
 * What the little rotor at the back is for (`experiments.helicopter`): a helicopter from above whose
 * cabin turns as soon as the push at its tail no longer cancels the rotor's torque, from the browser
 * port (`simulate/helicopter.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function HelicopterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.helicopter as HelicopterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="helicopter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.helicopter.at.hover")}</p>
          <p>{t("experiments.helicopter.at.play")}</p>
        </>
      }
      whatHappens={<HelicopterModel />}
      computed={<HelicopterComputed />}
      sweetSpot={<HelicopterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HelicopterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tail rotor stopped and the cabin turning, three turns and again, for the overview. */
export function HelicopterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.helicopter as HelicopterRequest | undefined;
  if (!start) return <PreviewPending />;
  return <HelicopterPlay start={{ ...start, layout: "stopped" }} preview paused={paused} />;
}

/** Which line the reader is told: what holds the cabin, or which way it goes. */
function stateOf(setup: Setup, shown: HelicopterFigures, turn: Turn): string {
  if (setup.drive === "none") {
    if (shown.back_nm > HELD_NM) return "off_push";
    return Math.abs(turn.rate_rad_s) > STILL_RAD_S ? "off_turning" : "off";
  }
  if (setup.layout !== "tail") return setup.layout;
  const left = shown.torque_nm - shown.back_nm;
  if (Math.abs(left) < HELD_NM) return Math.abs(turn.rate_rad_s) > STILL_RAD_S ? "braking" : "held";
  return left > 0 ? "right" : "left";
}

function useStatus(setup: Setup, shown: HelicopterFigures, turn: Turn): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.helicopter.play.status.${key}`, o);
  const told = s(stateOf(setup, shown, turn), {
    hold: n(shown.hold_n, 0),
    rate: n(Math.abs(shown.settle_rad_s) * DEG, 1),
    first: n(shown.first_turn_s, 1),
  });
  return done(turn) ? `${told} ${s("over")}` : told;
}

/** The mass, the push at the tail and the boom. */
function HelicopterSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.helicopter.play.${key}`);
  return (
    <>
      <SliderField
        label={p("push")}
        unit="N"
        value={setup.push_n}
        min={PUSH[0]}
        max={PUSH[1]}
        step={1}
        digits={0}
        hint={p("push_hint")}
        disabled={setup.layout !== "tail"}
        onChange={(v) => onChange({ push_n: clamp(v, PUSH) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.mass_kg}
        min={MASS[0]}
        max={MASS[1]}
        step={1}
        digits={0}
        marks={[MASS_KG]}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: clamp(v, MASS) })}
      />
      <SliderField
        label={p("arm")}
        unit="m"
        value={setup.arm_m}
        min={ARM[0]}
        max={ARM[1]}
        step={0.01}
        digits={2}
        marks={[ARM_M]}
        hint={p("arm_hint")}
        disabled={setup.layout !== "tail"}
        onChange={(v) => onChange({ arm_m: clamp(v, ARM) })}
      />
    </>
  );
}

function HelicopterTiles({ shown, turn }: { shown: HelicopterFigures; turn: Turn }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.helicopter.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "torque", label: p("torque_tile"), value: shown.torque_nm, digits: 0, unit: "N·m" },
        { key: "hold", label: p("hold_tile"), value: shown.hold_n, digits: 0, unit: "N" },
        { key: "rate", label: p("rate_tile"), value: turn.rate_rad_s * DEG, digits: 0, unit: "°/s" },
        { key: "main", label: p("main_tile"), value: shown.main_w / 1000, digits: 0, unit: "kW" },
        { key: "tail", label: p("tail_tile"), value: shown.tail_w / 1000, digits: 1, unit: "kW" },
        { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 1, unit: "%" },
      ]}
    />
  );
}

function HelicopterPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [motion, setMotion] = useState(START);
  const shown = figures(setup);
  const status = useStatus(setup, shown, motion.turn);

  useFrameLoop(running, (dt) => {
    const rotor = (motion.rotor + dt * ROTOR_SHOWN_RAD_S) % (2 * Math.PI);
    const turn = step(setup, motion.turn, dt);
    if (preview && done(turn)) return setMotion({ turn: REST, rotor });
    setMotion({ turn, rotor });
    if (done(turn)) setRunning(false);
  });

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });
  /** Run after three turns starts from rest. */
  const run = (on: boolean) => {
    if (on && done(motion.turn)) setMotion({ ...motion, turn: REST });
    setRunning(on);
  };
  /** A press that changes what holds the cabin also lets it go. */
  const play = (next: Partial<Setup>) => {
    change(next);
    run(true);
  };
  const choose = (layout: Layout) => {
    play({ layout });
    // Two rotors on one mast are another helicopter: it does not go on with this one's turn.
    if (layout === "pair" || setup.layout === "pair") setMotion({ ...motion, turn: REST });
  };

  // A check case's "Set it up": its helicopter, from rest.
  useCheckSetting("helicopter", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    setMotion({ ...motion, turn: REST });
    return true;
  });

  const scene = <HelicopterView setup={setup} turn={motion.turn} rotor={motion.rotor} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.helicopter.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={motion.rotor > 0} />
          <RestartButton onClick={() => setMotion(START)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.layout !== "tail"}
            onClick={() => play({ push_n: clamp(shown.hold_n, PUSH) })}
          >
            {p("hold")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("layout")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.layout}
            onChange={(v: string) => choose(LAYOUTS.find((layout) => layout === v) ?? setup.layout)}
            options={LAYOUTS.map((layout) => ({ value: layout, label: p(`layouts.${layout}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BalanceView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.helicopter.balance.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Switch
            label={p("engine")}
            description={p("engine_hint")}
            checked={setup.drive === "engine"}
            onCheckedChange={(on: boolean) => play({ drive: on ? "engine" : "none" })}
          />
          <HelicopterSliders setup={setup} onChange={change} />
          <HelicopterTiles shown={shown} turn={motion.turn} />
        </div>
      </div>
    </WidgetCard>
  );
}
