import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Flame, Hand, RotateCcw } from "lucide-react";
import { Button, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ForkBalanceRequest } from "@/shared/types";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/forks";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  NEAREST_M,
  centreHeightM,
  centreM,
  figures,
  handleEnd,
  joint,
  makeBalance,
  massKg,
  placed,
  restTiltRad,
  swingRad,
  toothpickEnds,
  type ForkBalance,
  type Point,
} from "./simulate/forks";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction } from "./play-controls";

/** The drawing, in centimetres from the rim, `y` down: room for every build
 *  the sliders reach, the forks as set down when they cannot hang. */
const VIEW = { left: -20, top: -11.5, width: 31, height: 36 } as const;
/** The glass, a tall wine glass whose rim's right edge the toothpick lies on:
 *  8 cm across the rim, its foot on the table 23.5 cm down. */
const GLASS =
  "M -8 0 C -8.9 3 -8.6 7 -5 11 L -4.35 11.6 L -4.35 22.6 C -6 22.9 -7.6 23.1 -7.8 23.5 L -0.2 23.5 " +
  "C -0.4 23.1 -2 22.9 -3.65 22.6 L -3.65 11.6 L -3 11 C 0.6 7 0.9 3 0 0";
const TABLE_Y = 23.5;
/** The nudge's swing either side of the rest, and the preview's, degrees. */
const NUDGE_DEG = 5;
const PREVIEW_DEG = 6;
/** Arrow keys on the handles turn the forks by a degree, or five with Shift;
 *  on the joint they move it a millimetre, or five. */
const KEY_DEG = [1, 5] as const;
const KEY_M = [0.001, 0.005] as const;
/** The tines' length in the drawing, cm, and where the four lie across the
 *  head, in halves of its height. */
const TINES_CM = 3.5;
const TINE_ACROSS = [-0.75, -0.25, 0.25, 0.75] as const;
/** The forks' second, behind the first in the side view: drawn this far off, cm. */
const BEHIND_CM = 0.35;
/** The trick's other build: the handles this far above the toothpick, degrees. */
const UP_DEG = -20;
const CHART_STEP_DEG = 1;
const FORK_HUE = 0;
const PICK_HUE = 3;
const CENTRE_HUE = 2;
const TIPS_HUE = 4;
const UP_HUE = 4;

/**
 * From this friction needed on, the verdict does not say "it holds" but how
 * hard the rim must grip: no measured friction of wood on glass was found
 * (`docs/experiments.md`), so the page draws no line where the toothpick
 * slides, only this one between a toothpick nearly level (the page's build
 * needs 0.014) and one leaning on friction. A choice, not a property of wood.
 */
const LEANING_FRICTION = 0.05;
type Verdict = "holds" | "leans" | "tips";
const verdictOf = (hangs: boolean, friction: number | null): Verdict =>
  !hangs ? "tips" : (friction ?? 0) >= LEANING_FRICTION ? "leans" : "holds";
const VERDICT_TONE: Record<Verdict, string> = { holds: "text-primary", leans: "text-warning", tips: "text-danger" };

const cm = (m: number) => m * 100;
const deg = (rad: number) => (rad * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
/** A point of the glass's frame, m, in the drawing's: centimetres, `y` down. */
const onPaper = ([x, z]: Point): Point => [cm(x), -cm(z)];

interface Setup {
  crossing_m: number;
  angle_deg: number;
  burnt: boolean;
}

const balanceOf = (data: ForkBalanceRequest, setup: Setup): ForkBalance =>
  makeBalance({ fork: data.fork, toothpick: data.toothpick, ...setup });

/**
 * The balancing forks (`experiments.forks`): two forks and a toothpick on a
 * glass's rim, from the side; the centre of mass, the rest, the small swing and
 * the figures from the browser port (`simulate/forks.ts`, held to the engine by
 * `simulate.test.ts`). No route.
 */
export function ForksPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.forks;
  return (
    <ExhibitFrame
      exhibit="forks"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.forks.at.setup")}</p>
          <p>{t("experiments.forks.at.hangs")}</p>
          <p>{t("experiments.forks.at.burn")}</p>
        </>
      }
      whatHappens={data ? <ForksModel data={data} /> : null}
      computed={<ForksComputed />}
      sweetSpot={data ? <ForksTrick data={data} /> : null}
    >
      {defaults.isPending || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ForksPlay data={data} />
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's forks rocking gently on the rim, again and again. */
export function ForksPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.forks;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  if (!data) return <PreviewPending />;
  const balance = balanceOf(data, data);
  return <ForksView balance={balance} tilt={swingRad(balance, rad(PREVIEW_DEG), time)} showCentre />;
}

/** Which of the two grips the hand holds, and the tilt the drawing had as it took
 *  hold: the pointer is read against that, so the forks settling at a new rest
 *  under the finger do not feed back into where the finger points. */
interface Grip {
  kind: "angle" | "crossing";
  tilt: number;
}

function ForksView({
  balance,
  tilt,
  showCentre,
  onSetup,
}: {
  balance: ForkBalance;
  /** The toothpick's tilt as drawn, outer end down; ignored where it cannot hang. */
  tilt: number;
  showCentre: boolean;
  onSetup?: (change: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ref = useRef<SVGSVGElement | null>(null);
  const grip = useRef<Grip | null>(null);
  const hangs = restTiltRad(balance) !== null;
  // Where it cannot hang, drawn as set down, the toothpick level.
  const drawn = hangs ? tilt : 0;
  const at = (p: Point) => onPaper(placed(p, drawn));
  const [jx, jy] = at(joint(balance));
  const [ex, ey] = at(handleEnd(balance));
  const [[ix, iy], [ox, oy]] = toothpickEnds(balance).map(at);
  const [cx, cy] = at(centreM(balance));
  // The head: a block from the tines at the joint back along the fork.
  const f = balance.fork;
  const [ux, uy] = [(ex - jx) / cm(f.length_m), (ey - jy) / cm(f.length_m)];
  const [nx, ny] = [-uy * (cm(f.head_height_m) / 2), ux * (cm(f.head_height_m) / 2)];
  const [hx, hy] = [jx + ux * cm(f.head_m), jy + uy * cm(f.head_m)];
  // Drawn as four tines from the joint and a neck behind them: only a picture,
  // the model's head is the whole block.
  const [tx, ty] = [jx + ux * TINES_CM, jy + uy * TINES_CM];
  const neck = `M ${tx + nx} ${ty + ny} L ${hx + nx} ${hy + ny} L ${hx - nx} ${hy - ny} L ${tx - nx} ${ty - ny} Z`;
  const tines = TINE_ACROSS.map((s) => [jx + nx * s, jy + ny * s, tx + nx * s, ty + ny * s] as const);

  const toCm = (e: PointerEvent<SVGElement>): Point | null => {
    const p = ref.current ? svgPoint(ref.current, e.clientX, e.clientY) : null;
    return p ? [p[0], -p[1]] : null;
  };
  // The pointer in the body's frame, from the rim, at the tilt the hand took hold at.
  const fromGlass = ([x, z]: Point, at: number): Point => [
    x * Math.cos(at) - z * Math.sin(at),
    x * Math.sin(at) + z * Math.cos(at),
  ];
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const g = grip.current;
    const p = toCm(e);
    if (!g || !p || !onSetup) return;
    const [bx, bz] = fromGlass([p[0] / 100, p[1] / 100], g.tilt);
    if (g.kind === "crossing") {
      onSetup({ crossing_m: Math.round(Math.min(balance.toothpick.length_m, Math.max(NEAREST_M, bx)) * 1000) / 1000 });
    } else {
      const angle = deg(Math.atan2(-bz, -(bx - balance.crossing_m)));
      onSetup({ angle_deg: Math.round(Math.min(ANGLE_DEG[1], Math.max(ANGLE_DEG[0], angle))) });
    }
  };
  const take = (kind: Grip["kind"]) => (e: PointerEvent<SVGCircleElement>) => {
    e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
    grip.current = { kind, tilt: drawn };
  };
  const letGo = () => {
    grip.current = null;
  };
  const key = (kind: Grip["kind"]) => (e: KeyboardEvent<SVGCircleElement>) => {
    if (!onSetup) return;
    const sign =
      e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (sign === 0) return;
    e.preventDefault();
    const big = e.shiftKey ? 1 : 0;
    if (kind === "angle") {
      const next = Math.min(ANGLE_DEG[1], Math.max(ANGLE_DEG[0], balance.angle_deg + sign * KEY_DEG[big]));
      onSetup({ angle_deg: next });
    } else {
      const next = balance.crossing_m + sign * KEY_M[big];
      onSetup({
        crossing_m: Math.round(Math.min(balance.toothpick.length_m, Math.max(NEAREST_M, next)) * 1000) / 1000,
      });
    }
  };

  const forkShape = (dx: number, dy: number, opacity: number) => (
    <g transform={`translate(${dx} ${dy})`} opacity={opacity}>
      <line x1={hx} y1={hy} x2={ex} y2={ey} stroke={hue(FORK_HUE)} strokeWidth={0.55} strokeLinecap="round" />
      <path d={neck} fill={hue(FORK_HUE)} stroke={hue(FORK_HUE)} strokeWidth={0.1} strokeLinejoin="round" />
      {tines.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={hue(FORK_HUE)} strokeWidth={0.17} strokeLinecap="round" />
      ))}
    </g>
  );
  const grab = (kind: Grip["kind"], x: number, y: number) => (
    <g>
      <circle cx={x} cy={y} r={0.7} fill="none" stroke="currentColor" strokeWidth={0.12} />
      <circle
        cx={x}
        cy={y}
        r={1.8}
        fill="transparent"
        tabIndex={0}
        role="slider"
        aria-label={t(kind === "angle" ? "experiments.forks.play.grip_handles" : "experiments.forks.play.grip_joint")}
        aria-valuemin={kind === "angle" ? ANGLE_DEG[0] : cm(NEAREST_M)}
        aria-valuemax={kind === "angle" ? ANGLE_DEG[1] : cm(balance.toothpick.length_m)}
        aria-valuenow={kind === "angle" ? balance.angle_deg : Math.round(cm(balance.crossing_m) * 10) / 10}
        aria-valuetext={
          kind === "angle"
            ? `${formatNumber(balance.angle_deg, 0, locale)}°`
            : `${formatNumber(cm(balance.crossing_m), 1, locale)} cm`
        }
        className="cursor-grab outline-none focus-visible:stroke-current"
        strokeWidth={0.15}
        // The kit's `holdTouch`: Chrome ignores `touch-action` inside a
        // drawing, so a finger on a grip scrolled the page instead.
        ref={holdTouch}
        onPointerDown={take(kind)}
        onKeyDown={key(kind)}
      />
    </g>
  );

  return (
    <svg
      ref={ref}
      viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`}
      role={onSetup ? "group" : "img"}
      aria-label={t("experiments.forks.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onSetup ? "select-none" : ""}`}
      onPointerMove={move}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <line
        x1={VIEW.left}
        y1={TABLE_Y}
        x2={VIEW.left + VIEW.width}
        y2={TABLE_Y}
        stroke="currentColor"
        strokeWidth={0.12}
      />
      <path d={GLASS} className="fill-current" fillOpacity={0.08} stroke="currentColor" strokeWidth={0.15} />
      {/* The vertical through the rim, where the toothpick rests: at rest the
          centre of mass hangs on it. */}
      {showCentre && (
        <line
          x1={0}
          y1={-3}
          x2={0}
          y2={Math.max(cy + 3, 3)}
          stroke="currentColor"
          strokeWidth={0.1}
          strokeDasharray="0.6 0.4"
        />
      )}
      {forkShape(BEHIND_CM, -BEHIND_CM, 0.55)}
      <line x1={ix} y1={iy} x2={ox} y2={oy} stroke={hue(PICK_HUE)} strokeWidth={0.25} strokeLinecap="round" />
      {balance.burnt && <circle cx={ix} cy={iy} r={0.22} className="fill-current text-primary" />}
      {forkShape(0, 0, 1)}
      <circle cx={0} cy={0} r={0.3} className="fill-current text-primary" />
      {showCentre && (
        <circle cx={cx} cy={cy} r={0.6} fill={hue(hangs ? CENTRE_HUE : TIPS_HUE)} stroke="white" strokeWidth={0.1} />
      )}
      {onSetup && grab("crossing", jx, jy)}
      {onSetup && grab("angle", ex, ey)}
    </svg>
  );
}

function ForksPlay({ data }: { data: ForkBalanceRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>({
    crossing_m: data.crossing_m,
    angle_deg: data.angle_deg,
    burnt: data.burnt,
  });
  const [swing, setSwing] = useState<{ amplitude: number; t: number } | null>(null);
  // The answer to the page's question, the centre of mass, once the reader has
  // moved the forks, nudged them or burnt the toothpick.
  const held = useHeld();
  const balance = useMemo(() => balanceOf(data, setup), [data, setup]);
  const f = useMemo(() => figures(balance), [balance]);
  useFrameLoop(swing !== null, (dt) => setSwing((s) => (s ? { ...s, t: s.t + dt } : s)));
  const rest = restTiltRad(balance);
  const tilt = rest === null ? 0 : swing ? swingRad(balance, swing.amplitude, swing.t) : rest;

  const change = (next: Partial<Setup>) => {
    // A new joint is a new toothpick: the burnt one would not reach.
    const fresh = next.crossing_m !== undefined && next.crossing_m !== setup.crossing_m;
    setSetup((s) => ({ ...s, ...next, burnt: fresh ? false : (next.burnt ?? s.burnt) }));
    setSwing(null);
    held.show();
  };
  useCheckSetting("forks", (setting) => {
    setSetup({
      crossing_m: settingNumber(setting, "crossing_m", setup.crossing_m),
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      burnt: setting.toothpick === "burnt",
    });
    setSwing(null);
    held.show();
    return true;
  });
  const nudge = () => {
    setSwing({ amplitude: rad(NUDGE_DEG), t: 0 });
    held.show();
  };
  const depth = f.hangs ? cm(f.distance_m) : null;
  const verdict = verdictOf(f.hangs, f.friction);

  return (
    <WidgetCard
      title={t("experiments.forks.play.title")}
      hint={t("experiments.forks.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={nudge} disabled={!f.hangs}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.forks.play.nudge")}
          </Button>
          <IconAction
            icon={RotateCcw}
            label={t("experiments.forks.play.still")}
            variant="secondary"
            disabled={swing === null}
            onClick={() => setSwing(null)}
          />
          {setup.burnt ? (
            <Button variant="secondary" size="sm" onClick={() => change({ burnt: false })}>
              {t("experiments.forks.play.fresh")}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => change({ burnt: true })} disabled={f.inside_m === 0}>
              <Flame className="size-4" aria-hidden />
              {t("experiments.forks.play.burn")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <ForksView balance={balance} tilt={tilt} showCentre={held.shown} onSetup={change} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.forks.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className={`text-sm font-medium ${VERDICT_TONE[verdict]}`} role="status">
            {verdict === "leans"
              ? t("experiments.forks.play.leans", {
                  mu: formatNumber(f.friction ?? 0, 2, locale),
                  tilt: formatNumber(Math.abs(f.tilt_deg ?? 0), 1, locale),
                })
              : t(`experiments.forks.play.${verdict}`)}
          </p>
          {f.hangs && (
            <HeldAnswer held={held}>
              <p className="text-sm text-secondary">
                {t("experiments.forks.play.where", { depth: formatNumber(depth ?? 0, 1, locale) })}
              </p>
            </HeldAnswer>
          )}
          <Figures
            tiles={[
              { key: "tilt", label: t("experiments.forks.play.tilt"), value: f.tilt_deg, digits: 1, unit: "°" },
              {
                key: "reach",
                label: t("experiments.forks.play.reach"),
                value: f.reach_m === null ? null : cm(f.reach_m),
                digits: 1,
                unit: "cm",
              },
              {
                key: "back",
                label: t("experiments.forks.play.back"),
                value: f.back_m === null ? null : cm(f.back_m),
                digits: 1,
                unit: "cm",
              },
              {
                key: "depth",
                label: t("experiments.forks.play.depth"),
                value: depth,
                digits: 1,
                unit: "cm",
                held: !held.shown,
              },
              { key: "period", label: t("experiments.forks.play.period"), value: f.period_s, digits: 2, unit: "s" },
              { key: "friction", label: t("experiments.forks.play.friction"), value: f.friction, digits: 2 },
            ]}
          />
          <SliderField
            label={t("experiments.forks.play.angle")}
            unit="°"
            value={setup.angle_deg}
            min={ANGLE_DEG[0]}
            max={ANGLE_DEG[1]}
            step={1}
            digits={0}
            hint={t("experiments.forks.play.angle_hint")}
            onChange={(v) => change({ angle_deg: Math.round(Math.min(ANGLE_DEG[1], Math.max(ANGLE_DEG[0], v))) })}
          />
          <SliderField
            label={t("experiments.forks.play.crossing")}
            unit="cm"
            value={cm(setup.crossing_m)}
            min={cm(NEAREST_M)}
            max={cm(data.toothpick.length_m)}
            step={0.1}
            digits={1}
            hint={t("experiments.forks.play.crossing_hint", {
              length: formatNumber(cm(data.toothpick.length_m), 1, locale),
            })}
            onChange={(v) =>
              change({
                crossing_m: Math.round(Math.min(data.toothpick.length_m, Math.max(NEAREST_M, v / 100)) * 1000) / 1000,
              })
            }
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The exhibit's build's figures, for the prose: the page's own numbers. */
function useExhibitFigures(data: ForkBalanceRequest) {
  return useMemo(() => {
    const balance = balanceOf(data, data);
    const burnt = balanceOf(data, { ...data, burnt: true });
    const down = balanceOf(data, { ...data, angle_deg: 90 });
    const rest = restTiltRad(balance) ?? 0;
    const [x0, z0] = centreM(balance);
    const [x1, z1] = centreM(burnt);
    return {
      balance,
      f: figures(balance),
      burnt: figures(burnt),
      down: figures(down),
      mass: massKg(balance),
      lost: massKg(balance) - massKg(burnt),
      shift: Math.hypot(x1 - x0, z1 - z0),
      drop: -placed(handleEnd(balance), rest)[1],
    };
  }, [data]);
}

function ForksModel({ data }: { data: ForkBalanceRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.forks.symbols.${key}`);
  const { f, mass } = useExhibitFigures(data);
  const n = (value: number | null, digits: number) => formatNumber(value ?? 0, digits, locale);
  return (
    <>
      <p>{t("experiments.forks.model.intro")}</p>
      <Equation
        tex={String.raw`\vec r_S = \frac{\sum_i m_i\,\vec r_i}{\sum_i m_i}`}
        reads={t("experiments.forks.model.centre", {
          fork: n(data.fork.mass_kg * 1000, 0),
          pick: n(data.toothpick.mass_kg * 1000, 2),
          total: n(mass * 1000, 1),
        })}
        symbols={[
          { tex: String.raw`\vec r_S`, meaning: s("r_s"), unit: "m" },
          { tex: "m_i", meaning: s("m_i"), unit: "kg" },
          { tex: String.raw`\vec r_i`, meaning: s("r_i"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\tan\theta_0 = \frac{x_S}{-z_S}, \qquad d = \sqrt{x_S^2 + z_S^2}`}
        reads={t("experiments.forks.model.rest", {
          depth: n(cm(f.distance_m), 1),
          tilt: n(Math.abs(f.tilt_deg ?? 0), 1),
        })}
        symbols={[
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: "x_S, z_S", meaning: s("xz_s"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`I_O = \sum_i \left(I_i + m_i\,r_i^2\right)`}
        reads={t("experiments.forks.model.inertia")}
        symbols={[
          { tex: "I_O", meaning: s("i_o"), unit: "kg·m²" },
          { tex: "I_i", meaning: s("i_i"), unit: "kg·m²" },
          { tex: "r_i", meaning: s("dist_i"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{I_O}{m\,g\,d}}`}
        reads={t("experiments.forks.model.period", { period: n(f.period_s, 2) })}
        symbols={[
          { tex: "T", meaning: s("t_period"), unit: "s" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\mu \ge \lvert\tan\theta_0\rvert`}
        reads={t("experiments.forks.model.friction", { mu: n(f.friction, 2), level: n(LEANING_FRICTION, 2) })}
        symbols={[
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
        ]}
      />
    </>
  );
}

function ForksComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.forks.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.forks.computed.system", { nudge: NUDGE_DEG })}</p>
      <Equation
        tex={String.raw`\theta(t) = \theta_0 + A\cos\frac{2\pi\,t}{T}`}
        reads={t("experiments.forks.computed.swing")}
        symbols={[
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
          { tex: "A", meaning: s("a"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "T", meaning: s("t_period"), unit: "s" },
        ]}
      />
      <p>{t("experiments.forks.computed.check")}</p>
      <p>{t("experiments.forks.computed.left_out")}</p>
    </>
  );
}

function ForksTrick({ data }: { data: ForkBalanceRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { balance, f, burnt, down, mass, lost, shift, drop } = useExhibitFigures(data);
  const n = (value: number | null, digits: number) => formatNumber(value ?? 0, digits, locale);
  const rows = useMemo(() => {
    const up = makeBalance({ ...balance, angle_deg: UP_DEG });
    return Array.from({ length: 180 / CHART_STEP_DEG + 1 }, (_, k) => {
      const a = -90 + k * CHART_STEP_DEG;
      return { deg: a, set: cm(centreHeightM(balance, rad(a))), up: cm(centreHeightM(up, rad(a))) };
    });
  }, [balance]);
  return (
    <>
      <p>
        {t("experiments.forks.sweet.below", {
          reach: n(cm(f.reach_m ?? 0), 1),
          drop: n(cm(drop), 1),
          depth: n(cm(f.distance_m), 1),
        })}
      </p>
      <p className="text-sm text-secondary">{t("experiments.forks.chart.hint", { up: -UP_DEG })}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "set", label: t("experiments.forks.chart.as_set"), color: hue(CENTRE_HUE) },
          { key: "up", label: t("experiments.forks.chart.up", { up: -UP_DEG }), color: hue(UP_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.forks.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "deg", title: `${t("experiments.forks.chart.tilt")} (°)`, format: (v) => formatNumber(v, 0, locale) }}
      />
      <p>
        {t("experiments.forks.sweet.burn", {
          inside: n(cm(f.inside_m), 1),
          mg: n(lost * 1e6, 0),
          total: n(mass * 1000, 1),
          shift: n(shift * 1e6, 0),
          dtilt: n((burnt.tilt_deg ?? 0) - (f.tilt_deg ?? 0), 3),
        })}
      </p>
      <p>{t("experiments.forks.sweet.down", { tilt: n(down.tilt_deg, 0), mu: n(down.friction, 2) })}</p>
    </>
  );
}
