import { useDeferredValue, useMemo, useRef, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  LoadingState,
  RunPauseButton,
  StaticLegend,
  ToggleGroup,
  seriesLegendEntries,
  svgPoint,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { Hand, RotateCcw, Send } from "lucide-react";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { rk4SecondOrder } from "./simulate/numerics";
import {
  AXLE_M,
  BEADS,
  EARTH_M_S2,
  STEP_S,
  TAP_NEAR_M,
  TAP_X_M,
  TAP_Y_M,
  WHEEL_M,
  accelerations,
  bottomN,
  centreM,
  hanging,
  landed,
  linkN,
  nearest,
  pullN,
  spacingM,
  start,
  stepAt,
  tap,
  throwLoop,
  waveSpeedMS,
  type Lasso,
} from "./simulate/lasso";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [0.25, 0.1, 1] as const;
type Speed = (typeof SPEEDS)[number];

/** The wheel's speed on the slider, m/s. */
const WHEEL_SPEED = { min: 1, max: 10 } as const;
/** The change card's sliders: the chain's mass per metre, kg/m, and the drag, 1/s. */
const DENSITY = { min: 0.05, max: 0.5 } as const;
const DRAG = { min: 0, max: 0.5 } as const;

/** The most steps one frame takes, so a frame after a long pause does not
 *  stall the page: a tenth of a second of the chain. */
const MOST_STEPS = 200;
/** How long after a tap the answer to the page's question is out, s of the
 *  chain's time: long enough to see the kink stay. */
const HELD_AFTER_S = 0.5;
/** How long the spot a tap struck stays marked, s of the chain's time. */
const MARK_S = 0.15;
/** Every this many beads a mark on the chain, so its run is seen. */
const MARK_EVERY = 8;

/** The preview: the loop hanging and running at a quarter of real time,
 *  knocked after this long, and hung up afresh after that long, s of the
 *  chain's time. */
const PREVIEW_SPEED = 0.25;
const PREVIEW_TAP_S = 0.3;
const PREVIEW_AGAIN_S = 1.5;

/** The trick's hanging loop: how long it runs before its pulls are read, s. */
const TRICK_SETTLE_S = 0.5;

/** The drawing, in centimetres, `y` down. Hanging, the wheel and the loop
 *  fill it, so a kink of a few centimetres shows on a phone; thrown, it
 *  widens to the floor, the axle's height below, and follows the loop. */
const VIEW = {
  hanging: { half: 55, top: -40, height: 120 },
  flying: { half: 90, top: -45, height: 200 },
  tick: 25,
} as const;

const HUE = { marks: 0, model: 0, formula: 4, pull: 2, tap: 6 } as const;

/** A check case's build: the wheel's speed, gravity and the drag. */
function caseBuild(l: Lasso, setting: CheckSetting): Lasso {
  return {
    ...l,
    speed_m_s: settingNumber(setting, "speed_m_s", l.speed_m_s),
    gravity_m_s2: settingNumber(setting, "gravity_m_s2", l.gravity_m_s2),
    drag_per_s: settingNumber(setting, "drag_per_s", l.drag_per_s),
  };
}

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

/** A closed Catmull–Rom curve through the points, as cubic Béziers. */
function smoothLoop(points: readonly [number, number][]): string {
  const n = points.length;
  const p = (i: number) => points[((i % n) + n) % n];
  const parts = [`M${p(0)[0].toFixed(1)},${p(0)[1].toFixed(1)}`];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6];
    const c2 = [c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6];
    parts.push(
      `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${c[0].toFixed(1)},${c[1].toFixed(1)}`,
    );
  }
  return `${parts.join(" ")}Z`;
}

/**
 * The wheel on its stand and the chain from the front, the floor below,
 * following the loop once it is thrown. `x` is the chain, m, `y` up from the
 * axle; `wheel` the wheel's turn, rad; `mark` a spot just struck.
 */
function LassoView({
  x,
  wheel,
  flying,
  clock,
  mark,
  onTap,
}: {
  x: readonly number[];
  wheel: number;
  flying: boolean;
  clock: number | null;
  mark: [number, number] | null;
  onTap?: (px: number, py: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cm = (v: number) => v * 100;
  const frame = flying ? VIEW.flying : VIEW.hanging;
  const camera = flying ? Math.max(0, cm(centreM(x)[0])) : 0;
  const left = camera - frame.half;
  const floor = cm(AXLE_M);
  const beads = Array.from({ length: BEADS }, (_, i): [number, number] => [cm(x[2 * i]), -cm(x[2 * i + 1])]);
  const ticks = [];
  for (let k = Math.ceil(left / VIEW.tick); k * VIEW.tick <= left + 2 * frame.half; k++) ticks.push(k * VIEW.tick);
  const spokes = Array.from({ length: 6 }, (_, k) => wheel + (k * Math.PI) / 3);
  const tapped = (e: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (p && onTap) onTap(p[0] / 100, -p[1] / 100);
  };
  return (
    <svg
      viewBox={`${left} ${frame.top} ${2 * frame.half} ${frame.height}`}
      role="img"
      aria-label={t("experiments.lasso.view")}
      className={`${STAGE.wide} ${VIEW_FRAME} ${onTap ? "cursor-crosshair" : ""}`}
      onClick={onTap ? tapped : undefined}
    >
      <line
        x1={left}
        y1={floor}
        x2={left + 2 * frame.half}
        y2={floor}
        stroke="currentColor"
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {ticks.map((at) => (
        <g key={at}>
          <line
            x1={at}
            y1={floor}
            x2={at}
            y2={floor + (at % 100 === 0 ? 6 : 3)}
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
          {at % 100 === 0 && (
            <text x={at} y={floor + 15} fontSize={8} textAnchor="middle" fill="currentColor">
              {`${formatNumber(at / 100, 0, locale)} m`}
            </text>
          )}
        </g>
      ))}
      {/* The stand, the wheel and its spokes, turning clockwise. */}
      <line x1={0} y1={0} x2={0} y2={floor} stroke="currentColor" strokeWidth={3} vectorEffect="non-scaling-stroke" />
      <line
        x1={-20}
        y1={floor}
        x2={20}
        y2={floor}
        stroke="currentColor"
        strokeWidth={4}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={0}
        cy={0}
        r={cm(WHEEL_M)}
        fill="currentColor"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {spokes.map((angle, k) => (
        <line
          key={k}
          x1={0}
          y1={0}
          x2={cm(WHEEL_M) * Math.cos(angle)}
          y2={-cm(WHEEL_M) * Math.sin(angle)}
          stroke="currentColor"
          strokeOpacity={0.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <circle cx={0} cy={0} r={3} fill="currentColor" />
      <path
        d={smoothLoop(beads)}
        fill="none"
        stroke="currentColor"
        className="text-primary"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      {beads
        .filter((_, i) => i % MARK_EVERY === 0)
        .map(([bx, by], k) => (
          <circle key={k} cx={bx} cy={by} r={1.8} fill={hue(HUE.marks)} />
        ))}
      {mark && (
        <circle
          cx={cm(mark[0])}
          cy={-cm(mark[1])}
          r={6}
          fill="none"
          stroke={hue(HUE.tap)}
          strokeWidth={2}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {clock !== null && (
        <text x={left + 4} y={frame.top + 10} fontSize={frame.height / 25} fill="currentColor">
          {t("experiments.lasso.play.clock", { t: formatNumber(clock, 2, locale) })}
        </text>
      )}
    </svg>
  );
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

function LassoBuild({ lasso, onChange }: { lasso: Lasso; onChange: (next: Lasso) => void }) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.lasso.change.title")} hint={t("experiments.lasso.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.lasso.change.density")}
          unit="kg/m"
          value={lasso.density_kg_m}
          min={DENSITY.min}
          max={DENSITY.max}
          step={0.01}
          digits={2}
          onChange={(d) => onChange({ ...lasso, density_kg_m: d })}
        />
        <ToggleGroup
          label={t("experiments.lasso.change.gravity")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={lasso.gravity_m_s2 > 0 ? "earth" : "none"}
          onChange={(v: string) => onChange({ ...lasso, gravity_m_s2: v === "earth" ? EARTH_M_S2 : 0 })}
          options={[
            { value: "earth", label: t("experiments.lasso.change.earth") },
            { value: "none", label: t("experiments.lasso.change.none") },
          ]}
        />
        <SliderField
          label={t("experiments.lasso.change.drag")}
          unit="1/s"
          value={lasso.drag_per_s}
          min={DRAG.min}
          max={DRAG.max}
          step={0.01}
          digits={2}
          onChange={(d) => onChange({ ...lasso, drag_per_s: d })}
        />
      </div>
    </WidgetCard>
  );
}

function LassoModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.lasso.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.lasso.model.intro")}</p>
      <Equation
        tex={String.raw`\frac{T}{r} = \frac{\lambda\,v^2}{r} \quad\Rightarrow\quad T = \lambda\,v^2`}
        reads={t("experiments.lasso.model.pull")}
        symbols={[
          { tex: "T", meaning: s("T"), unit: "N" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "kg/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`c = \sqrt{T/\lambda} = v, \qquad v - c = 0`}
        reads={t("experiments.lasso.model.wave")}
        symbols={[{ tex: "c", meaning: s("c"), unit: "m/s" }]}
      />
      <p>{t("experiments.lasso.model.hanging")}</p>
      <Equation
        tex={String.raw`T = \lambda\,v^2 + \lambda\,g\,(a + h)`}
        reads={t("experiments.lasso.model.weight")}
        symbols={[
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.lasso.model.thrown")}</p>
      <Equation
        tex={String.raw`x(t) = \frac{u_0}{\gamma}\,\bigl(1 - e^{-\gamma t}\bigr)`}
        reads={t("experiments.lasso.model.travel")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "u_0", meaning: s("u0"), unit: "m/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{t("experiments.lasso.model.left")}</p>
    </>
  );
}

/** How the engine computes the chain: beads on springs, stepped together. */
function LassoComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.lasso.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m\,\ddot{\vec x}_i = \vec F_{i,i+1} + \vec F_{i,i-1} - m\,g\,\hat y - m\,\gamma\,\dot{\vec x}_i + \vec W_i, \qquad \vec F_{i,j} = \max\bigl(0,\; k\,(\ell_{ij} - a_0) + d\,\dot\ell_{ij}\bigr)\,\hat e_{ij}`}
        reads={t("experiments.lasso.computed.chain")}
        symbols={[
          { tex: String.raw`\vec x_i`, meaning: s("xi"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\vec F_{i,j}`, meaning: s("Fij"), unit: "N" },
          { tex: String.raw`\ell_{ij}`, meaning: s("lij"), unit: "m" },
          { tex: "a_0", meaning: s("a0"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
          { tex: "d", meaning: s("d"), unit: "N·s/m" },
          { tex: String.raw`\hat e_{ij}`, meaning: s("eij") },
          { tex: String.raw`\vec W_i`, meaning: s("Wi"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`W_{t} = -\,w\,m\,\kappa\,(u_t - v)`}
        reads={t("experiments.lasso.computed.wheel")}
        symbols={[
          { tex: "W_t", meaning: s("Wt"), unit: "N" },
          { tex: "w", meaning: s("w") },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/s" },
          { tex: "u_t", meaning: s("ut"), unit: "m/s" },
        ]}
      />
      <p>{t("experiments.lasso.computed.step")}</p>
    </>
  );
}

/** The pulls along the hanging loop's strand that runs down, model and
 *  formula, after the loop has run a while: what the shape needs, λv², and
 *  the weight below on top. */
function strandPulls(l: Lasso): { h: number; model: number; formula: number; pull: number }[] {
  let [x, u] = start(l);
  const a = accelerations(l, true);
  const steps = stepAt(TRICK_SETTLE_S) ?? 0;
  for (let k = 0; k < steps; k++) [x, u] = rk4SecondOrder(a, x, u, STEP_S);
  const shape = hanging(spacingM(l) * BEADS);
  const rows = [];
  for (let i = 0; i < BEADS; i++) {
    const j = i + 1 < BEADS ? i + 1 : 0;
    const mx = (x[2 * i] + x[2 * j]) / 2;
    const my = (x[2 * i + 1] + x[2 * j + 1]) / 2;
    if (mx <= 0 || my >= -WHEEL_M * Math.sin(shape.leave_rad)) continue;
    const h = my - shape.bottom_m;
    rows.push({
      h,
      model: linkN(l, x, i),
      formula: pullN(l) + l.density_kg_m * l.gravity_m_s2 * (shape.catenary_m + h),
      pull: pullN(l),
    });
  }
  return rows.sort((p, q) => p.h - q.h);
}

function LassoTrick({ lasso }: { lasso: Lasso }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Keyed by value: the page hands a new object with every render.
  const key = useDeferredValue(JSON.stringify(lasso));
  const l = useMemo(() => JSON.parse(key) as Lasso, [key]);
  const rows = useMemo(() => strandPulls(l), [l]);
  const shape = hanging(spacingM(l) * BEADS);
  const series = [
    { key: "model", label: t("experiments.lasso.chart.model"), color: hue(HUE.model), dot: true },
    { key: "formula", label: t("experiments.lasso.chart.formula"), color: hue(HUE.formula), dashed: true },
    { key: "pull", label: t("experiments.lasso.chart.pull"), color: hue(HUE.pull) },
  ];
  const top = pullN(l) + l.density_kg_m * l.gravity_m_s2 * (shape.catenary_m + shape.depth_m);
  return (
    <>
      <p>{t("experiments.lasso.sweet.pull")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.lasso.chart.tension")} (N)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "h",
          title: `${t("experiments.lasso.chart.height")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p>
        {t("experiments.lasso.sweet.numbers", {
          pull: formatNumber(pullN(l), 2, locale),
          top: formatNumber(top, 2, locale),
          share: formatNumber((100 * pullN(l)) / top, 0, locale),
        })}
      </p>
      <p>{t("experiments.lasso.sweet.faster")}</p>
    </>
  );
}
