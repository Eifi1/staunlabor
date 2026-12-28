import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GiantswingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/giantswing";
import { ExhibitFrame } from "./exhibit-frame";
import { GiantswingComputed, GiantswingModel, GiantswingTrick } from "./giantswing-sections";
import { EnergyChart, SceneView } from "./giantswing-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  BEND_DEG,
  figures,
  moment,
  MOST_LOSS_J,
  MOST_SHORTEN_M,
  MOST_TURNS,
  MOVE_DEG,
  planned,
  PUSH_MS,
  start,
  STRETCH_DEG,
  type Giant,
  type GiantFigures,
  type Moment,
  type Move,
  type State,
} from "./simulate/giantswing";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Setup = GiantswingRequest;
type Hand = Setup["hand"];

const SPEEDS = [1, 0.25, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
const PREVIEW_SPEED = 0.5;
/** The preview's rest after its last turn, s; a frame's longest time; the angle between two points of chart and trail, °. */
const PREVIEW_REST_S = 1.5;
const LONGEST_FRAME_S = 0.1;
const SAMPLE_DEG = 2;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));
const giantOf = ({ shorten_m, loss_j, push_ms, bend_deg, stretch_deg }: Setup): Giant => ({
  shorten_m,
  loss_j,
  push_ms,
  bend_deg,
  stretch_deg,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Giant) => settingNumber(setting, key, current[key]);
  return {
    shorten_m: n("shorten_m"),
    loss_j: n("loss_j"),
    push_ms: n("push_ms"),
    bend_deg: n("bend_deg"),
    stretch_deg: n("stretch_deg"),
    hand: setting.hand === "own" ? "own" : "auto",
  };
}

/** The swing as it is stepped, and what this turn's drawings keep of it. */
interface Sim {
  s: State;
  moves: Move[];
  clock: number;
  turn: number;
  /** The energy in the handstand this turn began in. */
  base: number;
  samples: (readonly [number, number])[];
  trail: (readonly [number, number])[];
  rest: number;
}

function fresh(setup: Setup): Sim {
  const giant = giantOf(setup);
  const s = start(giant);
  const moves = setup.hand === "auto" ? planned(giant) : [];
  const now = moment(giant, moves, s);
  return {
    s,
    moves,
    clock: 0,
    turn: 1,
    base: now.energy_j,
    samples: [[0, 0]],
    trail: [[0, now.arm_m]],
    rest: 0,
  };
}

const isOver = ({ s }: Sim) => s.squared === 0 || s.theta_deg >= 360 * MOST_TURNS;

/** Runs `m` on by `dt` seconds; a new turn begins its chart and its trail anew. */
function run(giant: Giant, m: Sim, dt: number): void {
  m.clock += Math.min(dt, LONGEST_FRAME_S);
  while (m.s.t_s < m.clock && !isOver(m)) {
    m.s = advance(giant, m.moves, m.s);
    const over = isOver(m);
    if (m.s.theta_deg % SAMPLE_DEG !== 0 && !over) continue;
    const now = moment(giant, m.moves, m.s);
    const deg = m.s.theta_deg - 360 * (m.turn - 1);
    if (deg >= 360 && !over) {
      m.turn += 1;
      m.base = now.energy_j;
      m.samples = [[0, 0]];
      m.trail = [[m.s.theta_deg, now.arm_m]];
    } else {
      m.samples = [...m.samples, [deg, now.energy_j - m.base]];
      m.trail = [...m.trail, [m.s.theta_deg, now.arm_m]];
    }
  }
}

/** The move the reader is in the middle of, or none: another begins only after it. */
const isMoving = ({ moves, s }: Sim) => moves.length > 0 && s.theta_deg < moves[moves.length - 1][0] + MOVE_DEG;

/**
 * The giant swing on the high bar (`experiments.giantswing`): a gymnast circles the bar, bending at the bottom and stretching at
 * the top by himself or by the reader's hand, from the browser port (`simulate/giantswing.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GiantswingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.giantswing as GiantswingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="giantswing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.giantswing.at.bar")}</p>
          <p>{t("experiments.giantswing.at.you")}</p>
          <p>{t("experiments.giantswing.at.real")}</p>
        </>
      }
      whatHappens={<GiantswingModel />}
      computed={<GiantswingComputed />}
      sweetSpot={<GiantswingTrick giant={first ? giantOf(first) : null} />}
    >
      {defaults.isPending || !first ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GiantswingPlay first={first} />
      )}
    </ExhibitFrame>
  );
}

/** Five turns at half their pace, over and over, for the overview. */
export function GiantswingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.giantswing as GiantswingRequest | undefined;
  return first ? <GiantswingPlay first={first} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: in the handstand, on the way, short of the next handstand, or all turns done. */
function useStatus(sim: Sim, now: Moment, push: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { s, turn } = sim;
  const key = s.theta_deg === 0 ? "start" : s.squared === 0 ? "short" : isOver(sim) ? "done" : "turning";
  return t(`experiments.giantswing.play.status.${key}`, {
    n: n(turn, 0),
    turns: n(MOST_TURNS, 0),
    speed: n(now.speed_ms, 1),
    push: n(push, 1),
    weights: n(now.weights, 1),
    deg: n(360 * turn - s.theta_deg, 1),
  });
}

/** Who bends, and the pace of the picture, above the views. */
function GiantswingChoices({
  hand,
  speed,
  onHand,
  onSpeed,
}: {
  hand: Hand;
  speed: Speed;
  onHand: (next: Hand) => void;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.giantswing.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("hand")}
        labelPlacement="above"
        size="sm"
        value={hand}
        onChange={onHand}
        options={[
          { value: "auto", label: p("hand_auto") },
          { value: "own", label: p("hand_own") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </>
  );
}

function GiantswingSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.giantswing.play.${key}`);
  const own = setup.hand === "own";
  return (
    <>
      <SliderField
        label={p("shorten")}
        unit="cm"
        value={100 * setup.shorten_m}
        min={0}
        max={100 * MOST_SHORTEN_M}
        step={0.5}
        digits={1}
        hint={p("shorten_hint")}
        onChange={(v) => onSetup({ ...setup, shorten_m: clamp(v / 100, [0, MOST_SHORTEN_M]) })}
      />
      <SliderField
        label={p("bend_at")}
        unit="°"
        value={setup.bend_deg}
        min={BEND_DEG[0]}
        max={BEND_DEG[1]}
        step={5}
        digits={0}
        marks={[0]}
        disabled={own}
        hint={p("bend_at_hint")}
        onChange={(v) => onSetup({ ...setup, bend_deg: clamp(v, BEND_DEG) })}
      />
      <SliderField
        label={p("stretch_at")}
        unit="°"
        value={setup.stretch_deg}
        min={STRETCH_DEG[0]}
        max={STRETCH_DEG[1]}
        step={5}
        digits={0}
        marks={[0]}
        disabled={own}
        hint={p("stretch_at_hint")}
        onChange={(v) => onSetup({ ...setup, stretch_deg: clamp(v, STRETCH_DEG) })}
      />
      <SliderField
        label={p("loss")}
        unit="J"
        value={setup.loss_j}
        min={0}
        max={MOST_LOSS_J}
        step={10}
        digits={0}
        hint={p("loss_hint")}
        onChange={(v) => onSetup({ ...setup, loss_j: clamp(v, [0, MOST_LOSS_J]) })}
      />
      <SliderField
        label={p("push")}
        unit="m/s"
        value={setup.push_ms}
        min={PUSH_MS[0]}
        max={PUSH_MS[1]}
        step={0.01}
        digits={2}
        hint={p("push_hint")}
        onChange={(v) => onSetup({ ...setup, push_ms: clamp(v, PUSH_MS) })}
      />
    </>
  );
}

/** The figures: this moment's, then the first turn's and what every turn wins, for a bend and a stretch at the set moments. */
function GiantswingTiles({ now, shown }: { now: Moment; shown: GiantFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.giantswing.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const round = shown.end_deg >= 360;
  const straightRound = shown.straight_end_deg >= 360;
  return (
    <>
      <Figures
        tiles={[
          { key: "arm", label: p("arm_tile"), value: 100 * now.arm_m, digits: 1, unit: "cm" },
          { key: "force", label: p("force_tile"), value: now.weights, digits: 1, unit: "×", note: p("force_note") },
        ]}
      />
      <Figures
        title={p("planned")}
        tiles={[
          {
            key: "gain",
            label: p("gain_tile"),
            value: shown.gain_j,
            digits: 0,
            unit: "J",
            note: p("gain_note", { joules: n(shown.instant_gain_j, 0) }),
          },
          {
            key: "needed",
            label: p("needed_tile"),
            value: shown.needed_m === null ? null : 100 * shown.needed_m,
            digits: 1,
            unit: "cm",
            note: shown.needed_m === null ? p("needed_none") : p("needed_note"),
          },
          {
            key: "peak",
            label: p("peak_tile"),
            value: shown.peak_weights,
            digits: 1,
            unit: "×",
            note: p("peak_note", { deg: n(shown.peak_deg, 0) }),
          },
          { key: "low", label: p("low_tile"), value: shown.low_ms, digits: 1, unit: "m/s" },
          {
            key: "time",
            label: p("time_tile"),
            value: round ? shown.time_s : null,
            digits: 2,
            unit: "s",
            note: round ? undefined : p("time_none"),
          },
          {
            key: "straight",
            label: p("straight_tile"),
            value: straightRound ? null : 360 - shown.straight_end_deg,
            digits: 1,
            unit: "°",
            note: p(straightRound ? "straight_round" : "straight_note"),
          },
        ]}
      />
    </>
  );
}

function GiantswingPlay({ first, preview = false, paused = false }: { first: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(first);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const sim = useRef<Sim>(fresh(first));
  const [shot, setShot] = useState<Sim>(() => fresh(first));
  const giant = giantOf(setup);
  const own = setup.hand === "own";
  const now = moment(giant, shot.moves, shot.s);
  const status = useStatus(shot, now, setup.push_ms);
  // By the reader's hand there are no set moments: the figures are for the best ones.
  const { shorten_m, loss_j, push_ms } = setup;
  const [bend_deg, stretch_deg] = own ? [0, 0] : [setup.bend_deg, setup.stretch_deg];
  const shown = useMemo(
    () => figures({ shorten_m, loss_j, push_ms, bend_deg, stretch_deg }),
    [shorten_m, loss_j, push_ms, bend_deg, stretch_deg],
  );

  useFrameLoop(running, (dt) => {
    const m = sim.current;
    if (preview && isOver(m)) {
      m.rest += dt;
      if (m.rest > PREVIEW_REST_S) sim.current = fresh(setup);
    } else {
      run(giant, m, dt * (preview ? PREVIEW_SPEED : speed));
      if (isOver(m) && !preview) setRunning(false);
    }
    setShot({ ...sim.current });
  });

  /** Back into the handstand, with `next`. */
  const restart = (next: Setup) => {
    sim.current = fresh(next);
    setShot({ ...sim.current });
  };
  const change = (next: Setup) => {
    setSetup(next);
    restart(next);
  };
  const go = (on: boolean) => {
    if (on && isOver(sim.current)) restart(setup);
    setRunning(on);
  };
  /** The reader's own bend, or stretch, from here on. */
  const bent = shot.moves.length > 0 && shot.moves[shot.moves.length - 1][1] === 1;
  const act = () => {
    const m = sim.current;
    if (isOver(m) || isMoving(m)) return;
    m.moves = [...m.moves, [m.s.theta_deg, bent ? 0 : 1]];
    setShot({ ...m });
    setRunning(true);
  };

  // A check case's "Set it up": its swing, in the handstand.
  useCheckSetting("giantswing", (setting) => {
    if (preview) return false;
    change(setupFrom(setup, setting));
    setRunning(false);
    return true;
  });

  const scene = <SceneView s={shot.s} now={now} turn={shot.turn} moves={shot.moves} trail={shot.trail} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.giantswing.${key}`);
  const over = isOver(shot);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={shot.s.theta_deg > 0 && !over} onRunningChange={go} />
          <RestartButton onClick={() => restart(setup)} onRunningChange={setRunning} />
          {own && (
            <Button variant="accent" size="sm" disabled={over || isMoving(shot)} onClick={act}>
              {p(bent ? "play.stretch" : "play.bend")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <GiantswingChoices
            hand={setup.hand}
            speed={speed}
            onHand={(hand) => change({ ...setup, hand })}
            onSpeed={setSpeed}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EnergyChart samples={shot.samples} loss={setup.loss_j} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine>{status}</StatusLine>
          <GiantswingSliders setup={setup} onSetup={change} />
          <GiantswingTiles now={now} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
