import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Droplet, RotateCcw, RotateCw } from "lucide-react";
import { AlertBanner, Button } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CouetteRequest } from "@/shared/types/experiments";
import { holdTouch } from "@/shared/ui/grab";
import { SliderField } from "@/shared/ui/slider-field";
import { svgPoint } from "@/shared/ui/svg-point";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { useFrameLoop, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GLYCERINE_PA_S,
  HONEY_PA_S,
  PACE_RAD_S,
  THICKEST_PA_S,
  THINNEST_PA_S,
  TURNS,
  WATER_PA_S,
  apartM,
  figures,
  middleM,
  reynolds,
  share,
  start,
  step,
  type Couette,
  type Ink,
} from "./simulate/unstir";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing: the outer glass's radius in the view box's units, its middle. */
const VIEW = { size: 400, mid: 200, outer: 182 } as const;
/** The crank's knob: its distance from the axis as a share of the inner
 *  cylinder's radius, its radius, and the larger ring a finger may take. */
const KNOB = { at: 0.62, r: 15, grip: 30 } as const;
/** The ink's dots, px across, whatever the drawing's size. */
const DOT_PX = 2.4;
const INK_HUE = 1;
const LIQUID_HUE = 3;
const KNOB_COLOUR = "#e0a030";
const TURN = 2 * Math.PI;
/** The hand's rate is smoothed over this long, s, for the Reynolds number shown. */
const PACE_SMOOTH_S = 0.3;
/** A key turns the crank by a 24th of a turn, a page key by a quarter. */
const KEY_TURN = TURN / 24;
const PAGE_TURN = TURN / 4;
/** The preview waits this long at either end, s. */
const PREVIEW_WAIT_S = 1.5;
/** The crank's keyboard reaches this many turns either way. */
const MOST_TURNS = 40;

/** The exhibit with the liquid the reader chose. */
function couetteOf(base: CouetteRequest, viscosity: number | null): Couette {
  return { ...base, viscosity_pa_s: viscosity ?? base.viscosity_pa_s };
}

/**
 * Unstirring (`experiments.unstir`): ink in glycerine between two cylinders,
 * turned by the reader's hand and turned back, from the browser port
 * (`simulate/unstir.ts`, held to the engine by `simulate.test.ts`). No route.
 * The liquid's viscosity is the page's own setting; a new one is a new drop.
 */
export function UnstirPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const base = defaults.data?.unstir ?? null;
  const [viscosity, setViscosity] = useState<number | null>(null);
  const c = base ? couetteOf(base, viscosity) : null;
  // A check case's "Set it up": the liquid here; the play, built anew for it
  // or already in it, puts in a new drop and turns the cylinder.
  useTakeCheckRequest("unstir", c, (setting, current) => {
    const next = settingNumber(setting, "viscosity_pa_s", current.viscosity_pa_s);
    if (next !== current.viscosity_pa_s) setViscosity(next);
  });
  return (
    <ExhibitFrame
      exhibit="unstir"
      atTheExhibit={
        <>
          <p>{t("experiments.unstir.at.cylinders")}</p>
          <p>{t("experiments.unstir.at.turn")}</p>
          <p>{t("experiments.unstir.at.origin")}</p>
        </>
      }
      whatHappens={<UnstirModel />}
      computed={<UnstirComputed />}
      sweetSpot={c ? <UnstirTrick c={c} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    >
      {defaults.isPending || !c ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <UnstirPlay key={c.viscosity_pa_s} c={c} />
          <UnstirBuild c={c} onViscosity={setViscosity} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Four turns forward, a pause, four back, and again: the drop smeared and whole. */
export function UnstirPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const base = defaults.data?.unstir;
  return base ? <UnstirPlay c={couetteOf(base, null)} preview paused={paused} /> : <PreviewPending />;
}

/** Where a point of the drop is drawn. */
function place(r: number, theta: number, scale: number): [number, number] {
  return [VIEW.mid + scale * r * Math.cos(theta), VIEW.mid + scale * r * Math.sin(theta)];
}

/**
 * The exhibit from above: the outer glass, the glycerine, the inner cylinder
 * with its crank, the drop's points, and dashed where the drop was put in.
 * Angles count clockwise on the screen, as the crank turns forward.
 */
function UnstirView({
  c,
  ink,
  onTurn,
  onKeyTurn,
}: {
  c: Couette;
  ink: Ink;
  /** The hand's turn, rad, as the knob is dragged round. */
  onTurn?: (turn: number) => void;
  /** A key's turn, rad, which the crank makes at the exhibit's pace. */
  onKeyTurn?: (turn: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [held, setHeld] = useState(false);
  const last = useRef<number | null>(null);
  const scale = VIEW.outer / c.outer_m;
  const inner = c.inner_m * scale;
  const middle = middleM(c);
  const crank = ink.turned_rad - Math.PI / 2;
  const [kx, ky] = place(c.inner_m * KNOB.at, crank, scale);
  const dots = useMemo(() => {
    let d = "";
    for (let i = 0; i < ink.r_m.length; i++) {
      const [x, y] = place(ink.r_m[i], ink.theta[i], scale);
      d += `M${x.toFixed(1)} ${y.toFixed(1)}h0`;
    }
    return d;
  }, [ink, scale]);
  const angleAt = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    return p ? Math.atan2(p[1] - VIEW.mid, p[0] - VIEW.mid) : null;
  };
  const hold = (e: PointerEvent<SVGGElement>) => {
    const svg = (e.currentTarget as SVGGElement).ownerSVGElement;
    if (!onTurn || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    last.current = angleAt(svg, e.clientX, e.clientY);
    setHeld(true);
  };
  const release = () => {
    last.current = null;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const by: Record<string, number> = {
      ArrowRight: KEY_TURN,
      ArrowUp: KEY_TURN,
      ArrowLeft: -KEY_TURN,
      ArrowDown: -KEY_TURN,
      PageUp: PAGE_TURN,
      PageDown: -PAGE_TURN,
    };
    if (!(e.key in by) || !onKeyTurn) return;
    e.preventDefault();
    onKeyTurn(by[e.key]);
  };
  const turns = ink.turned_rad / TURN;
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size}`}
      role="img"
      aria-label={t("experiments.unstir.view")}
      className={`aspect-square w-full rounded-lg border border-subtle bg-surface-2 text-muted ${onTurn ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (last.current === null || !onTurn) return;
        const now = angleAt(e.currentTarget, e.clientX, e.clientY);
        if (now === null) return;
        // The turn since the last move, the short way round.
        let turn = now - last.current;
        if (turn > Math.PI) turn -= TURN;
        if (turn < -Math.PI) turn += TURN;
        last.current = now;
        onTurn(turn);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <circle cx={VIEW.mid} cy={VIEW.mid} r={VIEW.outer} fill={hue(LIQUID_HUE)} fillOpacity={0.14} />
      <circle
        cx={VIEW.mid}
        cy={VIEW.mid}
        r={VIEW.outer}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeOpacity={0.7}
      />
      {/* Where the drop was put in. */}
      <circle
        cx={VIEW.mid + middle * scale}
        cy={VIEW.mid}
        r={c.drop_m * scale}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.6}
      />
      <path
        d={dots}
        stroke={hue(INK_HUE)}
        strokeWidth={DOT_PX}
        strokeLinecap="round"
        strokeOpacity={0.85}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={VIEW.mid}
        cy={VIEW.mid}
        r={inner}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeOpacity={0.8}
      />
      {/* Four marks on the inner cylinder, turning with it. */}
      {[0, 1, 2, 3].map((k) => {
        const a = ink.turned_rad + (k * Math.PI) / 2;
        const [x1, y1] = place(c.inner_m * 0.82, a, scale);
        const [x2, y2] = place(c.inner_m * 0.96, a, scale);
        return (
          <line
            key={k}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="currentColor"
            strokeWidth={3}
            strokeLinecap="round"
            strokeOpacity={0.6}
          />
        );
      })}
      <line x1={VIEW.mid} y1={VIEW.mid} x2={kx} y2={ky} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <circle cx={VIEW.mid} cy={VIEW.mid} r={7} fill="currentColor" />
      <g
        ref={onTurn ? holdTouch : undefined}
        onPointerDown={hold}
        onKeyDown={keys}
        tabIndex={onTurn ? 0 : undefined}
        role={onTurn ? "slider" : undefined}
        aria-label={onTurn ? t("experiments.unstir.play.crank") : undefined}
        aria-valuemin={onTurn ? -MOST_TURNS : undefined}
        aria-valuemax={onTurn ? MOST_TURNS : undefined}
        aria-valuenow={onTurn ? Number(turns.toFixed(2)) : undefined}
        aria-valuetext={
          onTurn ? t("experiments.unstir.play.turns_value", { turns: formatNumber(turns, 2, locale) }) : undefined
        }
        className={onTurn ? `outline-none ${held ? "cursor-grabbing" : "cursor-grab"}` : undefined}
      >
        <circle cx={kx} cy={ky} r={KNOB.grip} fill="transparent" />
        <circle cx={kx} cy={ky} r={KNOB.r} fill={KNOB_COLOUR} stroke="currentColor" strokeWidth={2} />
      </g>
    </svg>
  );
}

interface Sim {
  ink: Ink;
  first: Ink;
  /** The hand's turn since the last frame, rad. */
  pending: number;
  /** Where the crank is to be turned to, one after another at the exhibit's pace, rad. */
  queue: number[];
  /** The preview's pause at either end, s. */
  wait: number;
  /** The hand's rate, smoothed, rad/s. */
  pace: number;
}

function fresh(c: Couette): Sim {
  const first = start(c);
  return { ink: first, first, pending: 0, queue: [], wait: 0, pace: 0 };
}

function UnstirPlay({ c, preview = false, paused = false }: { c: Couette } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [initial] = useState(() => fresh(c));
  const sim = useRef<Sim>(initial);
  const [view, setView] = useState({ ink: initial.ink, pace: 0, first: initial.first });
  const { running, setRunning } = useRunning({ preview, paused });
  const show = () => setView({ ink: sim.current.ink, pace: sim.current.pace, first: sim.current.first });
  /** A new drop, and the crank to these angles, rad, at the exhibit's pace. */
  const begin = (queue: number[]) => {
    sim.current = { ...fresh(c), queue };
    show();
  };
  // A check case: a new drop in the case's liquid, turned as the case says.
  useCheckSetting("unstir", (setting) => {
    if (preview || settingNumber(setting, "viscosity_pa_s", c.viscosity_pa_s) !== c.viscosity_pa_s) return false;
    const four = TURNS * TURN;
    begin(setting.drive === "forward" ? [four] : setting.drive === "there_and_back" ? [four, 0] : []);
    setRunning(true);
    return true;
  });

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    let turn = s.pending;
    s.pending = 0;
    if (preview && s.queue.length === 0) {
      // Four turns forward, a pause, back to the start, a pause, and again.
      s.wait += dt;
      if (s.wait >= PREVIEW_WAIT_S) {
        s.wait = 0;
        s.queue.push(s.ink.turned_rad > TURN ? 0 : TURNS * TURN);
      }
    }
    if (s.queue.length > 0) {
      const left = s.queue[0] - (s.ink.turned_rad + turn);
      const most = PACE_RAD_S * dt;
      if (Math.abs(left) <= most) {
        turn += left;
        s.queue.shift();
      } else {
        turn += Math.sign(left) * most;
      }
    }
    s.ink = step(c, s.ink, turn, dt);
    const rate = dt > 0 ? Math.abs(turn) / dt : 0;
    s.pace += (rate - s.pace) * Math.min(1, dt / PACE_SMOOTH_S);
    show();
  });

  const drawing = (
    <UnstirView
      c={c}
      ink={view.ink}
      onTurn={
        preview
          ? undefined
          : (turn) => {
              sim.current.pending += turn;
              sim.current.queue = [];
              setRunning(true);
            }
      }
      onKeyTurn={
        preview
          ? undefined
          : (turn) => {
              const s = sim.current;
              const from = s.queue.length > 0 ? s.queue[s.queue.length - 1] : s.ink.turned_rad + s.pending;
              const to = Math.max(-MOST_TURNS * TURN, Math.min(MOST_TURNS * TURN, from + turn));
              s.queue = [to];
              setRunning(true);
            }
      }
    />
  );
  if (preview) return drawing;

  const turned = view.ink.turned_rad / TURN;
  const handRe = reynolds(c, view.pace);
  const crankTo = (queue: number[]) => {
    sim.current.queue = queue;
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.unstir.play.title")}
      hint={t("experiments.unstir.play.hint")}
      actions={<RunPauseButton running={running} onToggle={() => setRunning((r) => !r)} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant="secondary" size="sm" onClick={() => crankTo([view.ink.turned_rad + TURNS * TURN])}>
            <RotateCw className="size-4" aria-hidden />
            {t("experiments.unstir.play.forward")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => crankTo([0])}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.unstir.play.back")}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => begin([])}>
            <Droplet className="size-4" aria-hidden />
            {t("experiments.unstir.play.new_drop")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            {drawing}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.unstir.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {handRe > 1 && (
            <AlertBanner tone="warning">
              {t("experiments.unstir.play.fast", { re: formatNumber(handRe, 1, locale) })}
            </AlertBanner>
          )}
          <Figures
            tiles={[
              {
                key: "turned",
                label: t("experiments.unstir.play.turned"),
                value: turned,
                digits: 2,
                unit: t("experiments.unstir.play.turns_unit"),
              },
              {
                key: "apart",
                label: t("experiments.unstir.play.apart"),
                value: apartM(view.first, view.ink) * 1000,
                digits: 2,
                unit: "mm",
              },
              { key: "re", label: t("experiments.unstir.play.reynolds"), value: handRe, digits: 2 },
              { key: "time", label: t("experiments.unstir.play.time"), value: view.ink.t_s, digits: 0, unit: "s" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The liquid: from water to honey, its viscosity setting the ink's diffusion
 *  and the Reynolds number; past one, the page says the model no longer holds. */
function UnstirBuild({ c, onViscosity }: { c: Couette; onViscosity: (viscosity: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(c);
  return (
    <WidgetCard title={t("experiments.unstir.change.title")} hint={t("experiments.unstir.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <SliderField
            label={t("experiments.unstir.change.viscosity")}
            unit="mPa·s"
            value={c.viscosity_pa_s * 1000}
            min={THINNEST_PA_S * 1000}
            max={THICKEST_PA_S * 1000}
            step={1}
            digits={0}
            log
            marks={[
              { value: WATER_PA_S * 1000, label: t("experiments.unstir.change.water") },
              { value: GLYCERINE_PA_S * 1000, label: t("experiments.unstir.change.glycerine") },
              { value: HONEY_PA_S * 1000, label: t("experiments.unstir.change.honey") },
            ]}
            hint={t("experiments.unstir.change.viscosity_hint")}
            onChange={(x) => onViscosity(Math.min(100, Math.max(1e-4, x / 1000)))}
          />
          {f.reynolds > 1 && (
            <AlertBanner tone="warning">
              {t("experiments.unstir.change.thin", {
                re: formatNumber(f.reynolds, 0, locale),
                ta: formatNumber(f.taylor, 0, locale),
              })}
            </AlertBanner>
          )}
        </div>
        <Figures
          tiles={[
            {
              key: "reynolds",
              label: t("experiments.unstir.change.reynolds"),
              value: f.reynolds,
              digits: f.reynolds < 10 ? 2 : 0,
            },
            {
              key: "minute",
              label: t("experiments.unstir.change.minute"),
              value: f.minute_m * 1e6,
              digits: 1,
              unit: "µm",
            },
            { key: "settle", label: t("experiments.unstir.change.settle"), value: f.settle_s, digits: 2, unit: "s" },
          ]}
        />
      </div>
    </WidgetCard>
  );
}

function UnstirModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.unstir.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.unstir.model.intro")}</p>
      <Equation
        tex={String.raw`v(r) = A\,r + \frac{B}{r}, \qquad A = -\frac{\Omega R_1^2}{R_2^2 - R_1^2}, \qquad B = \frac{\Omega R_1^2 R_2^2}{R_2^2 - R_1^2}`}
        reads={t("experiments.unstir.model.profile")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "m/s" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\Omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "R_1", meaning: s("r1"), unit: "m" },
          { tex: "R_2", meaning: s("r2"), unit: "m" },
          { tex: "A", meaning: s("a"), unit: "1/s" },
          { tex: "B", meaning: s("b"), unit: "m²/s" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi(r) = s(r)\,\alpha, \qquad s(r) = \frac{v(r)}{r\,\Omega} = \frac{R_1^2\,(R_2^2 - r^2)}{r^2\,(R_2^2 - R_1^2)}`}
        reads={t("experiments.unstir.model.share")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "rad" },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{t("experiments.unstir.model.back")}</p>
      <Equation
        tex={String.raw`\mathrm{Re} = \frac{\rho\,\Omega\,R_1\,d}{\eta}, \qquad d = R_2 - R_1`}
        reads={t("experiments.unstir.model.reynolds")}
        symbols={[
          { tex: String.raw`\mathrm{Re}`, meaning: s("re") },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "Pa·s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\langle x^2 \rangle = 2\,D\,t, \qquad D = \frac{k_\mathrm{B}\,T}{6\pi\,\eta\,a}`}
        reads={t("experiments.unstir.model.diffusion")}
        symbols={[
          { tex: String.raw`\langle x^2 \rangle`, meaning: s("x2"), unit: "m²" },
          { tex: "D", meaning: s("diffusivity"), unit: "m²/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`k_\mathrm{B}`, meaning: s("kb"), unit: "J/K" },
          { tex: "T", meaning: s("temperature"), unit: "K" },
          { tex: "a", meaning: s("ink"), unit: "m" },
        ]}
      />
      <p>{t("experiments.unstir.model.water")}</p>
      <p>{t("experiments.unstir.model.left_out")}</p>
    </>
  );
}

/** How the page moves the drop: each point turned by its ring's share, then kicked. */
function UnstirComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.unstir.computed.${key}`);
  return (
    <>
      <p>{c("drop")}</p>
      <Equation
        tex={String.raw`\varphi_i \leftarrow \varphi_i + s(r_i)\,\Delta\alpha, \qquad \langle \Delta x^2 \rangle = \langle \Delta y^2 \rangle = 2\,D\,\Delta t`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\varphi_i, r_i`, meaning: c("point"), unit: "rad, m" },
          { tex: String.raw`\Delta\alpha`, meaning: c("turn"), unit: "rad" },
          { tex: String.raw`\Delta x, \Delta y`, meaning: c("kick"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: c("frame"), unit: "s" },
        ]}
      />
      <p>{c("exact")}</p>
    </>
  );
}

/** Each ring's turns after four turns of the cylinder, across the gap: the drop's edges marked. */
function UnstirTrick({ c }: { c: Couette }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(c);
  const rows = useMemo(
    () =>
      Array.from({ length: 61 }, (_, i) => {
        const r = c.inner_m + ((c.outer_m - c.inner_m) * i) / 60;
        return { r: r * 100, turns: TURNS * share(c, r) };
      }),
    [c],
  );
  const middle = middleM(c);
  return (
    <>
      <p>{t("experiments.unstir.sweet.trick")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "turns", label: t("experiments.unstir.chart.turns"), color: hue(INK_HUE) }]}
        axes={[
          {
            id: "y",
            title: t("experiments.unstir.chart.turns"),
            format: (x) => formatNumber(x, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "r",
          title: `${t("experiments.unstir.chart.radius")} (cm)`,
          format: (x) => formatNumber(x, 1, locale),
        }}
        markers={[
          {
            x: (middle - c.drop_m) * 100,
            y: TURNS * f.inner_share,
            label: t("experiments.unstir.chart.inner_edge"),
            tone: "danger" as const,
          },
          {
            x: (middle + c.drop_m) * 100,
            y: TURNS * f.outer_share,
            label: t("experiments.unstir.chart.outer_edge"),
            tone: "danger" as const,
          },
        ]}
      />
      <p>
        {t("experiments.unstir.sweet.edges", {
          inner: formatNumber(TURNS * f.inner_share, 2, locale),
          outer: formatNumber(TURNS * f.outer_share, 2, locale),
          spread: formatNumber(f.spread_turns, 1, locale),
        })}
      </p>
      <p>{t("experiments.unstir.sweet.blur")}</p>
    </>
  );
}
