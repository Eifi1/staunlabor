import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { Hand, RotateCcw, Send } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import { CHECKS } from "./checks/lasso";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { LassoBuild, LassoComputed, LassoModel, LassoTrick, caseBuild } from "./lasso-sections";
import { LassoView } from "./lasso-views";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { rk4SecondOrder } from "./simulate/numerics";
import {
  STEP_S,
  TAP_NEAR_M,
  TAP_X_M,
  TAP_Y_M,
  WHEEL_M,
  accelerations,
  bottomN,
  landed,
  nearest,
  pullN,
  start,
  stepAt,
  tap,
  throwLoop,
  waveSpeedMS,
  type Lasso,
} from "./simulate/lasso";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [0.25, 0.1, 1] as const;
type Speed = (typeof SPEEDS)[number];

/** The wheel's speed on the slider, m/s. */
const WHEEL_SPEED = { min: 1, max: 10 } as const;

/** The most steps one frame takes, so a frame after a long pause does not
 *  stall the page: a tenth of a second of the chain. */
const MOST_STEPS = 200;
/** How long after a tap the answer to the page's question is out, s of the
 *  chain's time: long enough to see the kink stay. */
const HELD_AFTER_S = 0.5;
/** How long the spot a tap struck stays marked, s of the chain's time. */
const MARK_S = 0.15;

/** The preview: the loop hanging and running at a quarter of real time,
 *  knocked after this long, and hung up afresh after that long, s of the
 *  chain's time. */
const PREVIEW_SPEED = 0.25;
const PREVIEW_TAP_S = 0.3;
const PREVIEW_AGAIN_S = 1.5;

/**
 * The lasso chain (`experiments.lasso`): a loop of 80 beads on springs run
 * round a wheel, stepped in the browser by the port (`simulate/lasso.ts`,
 * held to the engine by `simulate.test.ts`), knocked where the reader taps
 * and thrown off the wheel; the pull read off its links. No route.
 */
export function LassoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<Lasso | null>(null);
  const [speedHere, setSpeed] = useState<number | null>(null);
  const held = useHeld();
  const base = build ?? defaults.data?.lasso ?? null;
  const speed = speedHere ?? base?.speed_m_s ?? null;
  useTakeCheckRequest("lasso", base, (setting, current) => {
    const next = caseBuild(current, setting);
    setSpeed(next.speed_m_s);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="lasso"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lasso.at.run")}</p>
          <p>{t("experiments.lasso.at.knock")}</p>
        </>
      }
      whatHappens={<LassoModel />}
      computed={<LassoComputed />}
      sweetSpot={
        base && speed !== null ? (
          <LassoTrick lasso={{ ...base, speed_m_s: speed }} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !base || speed === null ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <LassoPlay key={JSON.stringify(base)} base={base} speed={speed} onSpeed={setSpeed} held={held} />
          <LassoBuild lasso={base} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The loop running round its wheel, knocked, and hung up afresh. */
export function LassoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const l = defaults.data?.lasso;
  return l ? <LassoPlay base={l} speed={l.speed_m_s} preview paused={paused} /> : <PreviewPending />;
}

/** The play's state between frames. */
interface Sim {
  x: number[];
  u: number[];
  /** Steps since the loop was hung up. */
  step: number;
  owed: number;
  /** The wheel's turn, rad, clockwise as it decreases. */
  wheel: number;
  flying: boolean;
  down: boolean;
  /** A check case's tap, throw and stop, as steps; and the last tap's step and spot. */
  tapAt: number | null;
  throwAt: number | null;
  stopAt: number | null;
  tapped: number | null;
  spot: [number, number] | null;
}

function fresh(
  l: Lasso,
  tapAt: number | null = null,
  throwAt: number | null = null,
  stopAt: number | null = null,
): Sim {
  const [x, u] = start(l);
  return {
    x,
    u,
    step: 0,
    owed: 0,
    wheel: 0,
    flying: false,
    down: false,
    tapAt,
    throwAt,
    stopAt,
    tapped: null,
    spot: null,
  };
}

/** What the drawing and the figures show of the state. */
interface Shown {
  x: number[];
  wheel: number;
  step: number;
  flying: boolean;
  down: boolean;
  spot: [number, number] | null;
}

const shownOf = (s: Sim): Shown => ({
  x: s.x,
  wheel: s.wheel,
  step: s.step,
  flying: s.flying,
  down: s.down,
  spot: s.tapped !== null && (s.step - s.tapped) * STEP_S < MARK_S ? s.spot : null,
});

function LassoPlay({
  base,
  speed,
  onSpeed,
  held,
  preview = false,
  paused = false,
}: {
  base: Lasso;
  speed: number;
  onSpeed?: (v: number) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const l = useMemo(() => ({ ...base, speed_m_s: speed }), [base, speed]);
  const onWheel = useMemo(() => accelerations(l, true), [l]);
  const inFlight = useMemo(() => accelerations(base, false), [base]);
  const [initial] = useState(() => fresh(l));
  const sim = useRef<Sim>(initial);
  const { running, setRunning } = useRunning({ preview, paused });
  const [rateHere, setRate] = useState<Speed>(0.25);
  const [shown, setShown] = useState<Shown>(() => shownOf(initial));
  const rate = preview ? PREVIEW_SPEED : rateHere;
  const show = held?.show;

  const knock = (s: Sim, px: number, py: number) => {
    s.u = tap(s.x, s.u, px, py);
    s.tapped = s.step;
    s.spot = [px, py];
  };

  const advance = (dt: number) => {
    const s = sim.current;
    s.owed += (dt * rate) / STEP_S;
    const steps = Math.min(MOST_STEPS, Math.floor(s.owed));
    s.owed -= Math.floor(s.owed);
    for (let k = 0; k < steps && !s.down; k++) {
      if (s.stopAt !== null && s.step >= s.stopAt) break;
      if (s.step === s.tapAt) knock(s, TAP_X_M, TAP_Y_M);
      if (s.step === s.throwAt && !s.flying) {
        s.u = throwLoop(s.u);
        s.flying = true;
      }
      [s.x, s.u] = rk4SecondOrder(s.flying ? inFlight : onWheel, s.x, s.u, STEP_S);
      s.step += 1;
      s.wheel -= (speed * STEP_S) / WHEEL_M;
      if (s.flying && landed(s.x)) s.down = true;
    }
    if (s.tapped !== null && (s.step - s.tapped) * STEP_S >= HELD_AFTER_S) show?.();
    setShown(shownOf(s));
    return s.down || (s.stopAt !== null && s.step >= s.stopAt);
  };

  useFrameLoop(running, (dt) => {
    const done = advance(dt);
    if (preview) {
      const s = sim.current;
      if (s.tapped === null && s.step * STEP_S >= PREVIEW_TAP_S) knock(s, TAP_X_M, TAP_Y_M);
      if (s.step * STEP_S >= PREVIEW_TAP_S + PREVIEW_AGAIN_S) sim.current = fresh(l);
    } else if (done) setRunning(false);
  });

  const hangUp = () => {
    sim.current = fresh(l);
    setShown(shownOf(sim.current));
  };
  const tapHere = (px: number, py: number) => {
    const s = sim.current;
    if (s.down || nearest(s.x, px, py)[1] > TAP_NEAR_M) return;
    knock(s, px, py);
    setShown(shownOf(s));
    setRunning(true);
  };
  const throwIt = () => {
    const s = sim.current;
    if (s.flying) return;
    s.u = throwLoop(s.u);
    s.flying = true;
    setShown(shownOf(s));
    setRunning(true);
  };

  useCheckSetting("lasso", (setting) => {
    // A case of another build waits for the page to build its twin.
    if (preview || !sameBuild(caseBuild(base, setting), base)) return false;
    const at = (key: string) => {
      const value = setting[key];
      return typeof value === "number" ? stepAt(value) : null;
    };
    sim.current = fresh(caseBuild(base, setting), at("tap_s"), at("throw_s"), at("time_s"));
    setShown(shownOf(sim.current));
    setRunning(true);
    return true;
  });

  const view = (
    <LassoView
      x={shown.x}
      wheel={shown.wheel}
      flying={shown.flying}
      clock={preview ? null : shown.step * STEP_S}
      mark={shown.spot}
      onTap={preview ? undefined : tapHere}
    />
  );
  if (preview) return view;
  const bottom = bottomN(l, shown.x);
  return (
    <WidgetCard
      title={t("experiments.lasso.play.title")}
      hint={t("experiments.lasso.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="accent" size="sm" disabled={shown.flying} onClick={() => tapHere(TAP_X_M, TAP_Y_M)}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.lasso.play.tap")}
          </Button>
          <Button variant="secondary" size="sm" disabled={shown.flying} onClick={throwIt}>
            <Send className="size-4" aria-hidden />
            {t("experiments.lasso.play.throw")}
          </Button>
          <Button variant="secondary" size="sm" onClick={hangUp}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.lasso.play.hang")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          {view}
          {shown.down && <p className="text-sm text-secondary">{t("experiments.lasso.play.landed")}</p>}
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.lasso.play.speed")}
            unit="m/s"
            value={speed}
            min={WHEEL_SPEED.min}
            max={WHEEL_SPEED.max}
            step={0.1}
            digits={1}
            onChange={(v) => onSpeed?.(v)}
          />
          <SpeedToggle speeds={SPEEDS} value={rateHere} onChange={setRate} />
          <Figures
            tiles={[
              { key: "pull", label: t("experiments.lasso.figures.pull"), value: pullN(l), digits: 2, unit: "N" },
              { key: "bottom", label: t("experiments.lasso.figures.bottom"), value: bottom, digits: 2, unit: "N" },
              {
                key: "wave",
                label: t("experiments.lasso.figures.wave"),
                value: waveSpeedMS(bottom, l.density_kg_m),
                digits: 2,
                unit: "m/s",
                held: !held?.shown,
              },
            ]}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm">
                {t("experiments.lasso.play.answer", {
                  wave: formatNumber(waveSpeedMS(bottom, l.density_kg_m), 2, locale),
                  speed: formatNumber(speed, 1, locale),
                })}
              </p>
            </HeldAnswer>
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
