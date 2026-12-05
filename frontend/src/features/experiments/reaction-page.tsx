import { useDeferredValue, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  LoadingState,
  StaticLegend,
  seriesLegendEntries,
  holdTouch,
  useFrameLoop,
  RestartButton,
  RunPauseButton,
} from "@eifi1/ui-kit";
import { Eraser } from "lucide-react";
import { SeriesChart } from "@/shared/charts/series-chart";
import { logAxis, log10Value } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import {
  FLASH_X,
  LAYER,
  Q,
  STEP_TAU,
  behaviour,
  blueShare,
  eigenvalues,
  epsilon,
  growth,
  implicitStep,
  layerPoke,
  layerStart,
  layerStep,
  layerWipe,
  onset,
  periodTau,
  run,
  start,
  steadyX,
  tauS,
  type Beaker,
  type Behaviour,
  type LayerState,
  type Reaction,
} from "./simulate/reaction";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** How fast the beaker's clock runs: a minute, or four, a second. */
const SPEEDS = [60, 240] as const;
type Speed = (typeof SPEEDS)[number];

/** The run the page reads the beaker from and charts, in τ (25 minutes). */
const SHOWN_TAU = 30;

/** The factor's slider. */
const F_RANGE = { min: 0.3, max: 3.0, step: 0.01 } as const;

/** The solution's own colours, the same in a light and a dark page: ferroin,
 *  reduced, red; ferriin, oxidised, blue. */
const RED = [192, 40, 46] as const;
const BLUE = [38, 84, 196] as const;

/** The colour of a mix that is `share` blue. */
function mixColour(share: number): [number, number, number] {
  return [0, 1, 2].map((k) => Math.round(RED[k] + (BLUE[k] - RED[k]) * share)) as [number, number, number];
}

const rgb = ([r, g, b]: [number, number, number]) => `rgb(${r} ${g} ${b})`;

/** The hues of HBrO₂ and the catalyst in the charts; the trick's line. */
const HUE = { x: 0, z: 2, growth: 4 } as const;

/** The layer's clock against real time, its τ a second, and the most steps a
 *  frame may take on a slow phone before the layer goes slower instead. */
const LAYER_TAU_PER_S = 1.5;
const LAYER_MOST_STEPS = 3;
/** How far, in cells, a pointer moves before a tap becomes a wipe. */
const WIPE_AFTER_CELLS = 2;

/** A check case's build: the factor. */
function caseBuild(r: Reaction, setting: CheckSetting): Reaction {
  return { ...r, f: settingNumber(setting, "f", r.f) };
}

/**
 * The pulsing reaction (`experiments.reaction`): the Oregonator's two
 * equations stepped by the browser port (`simulate/reaction.ts`, held to the
 * engine by `simulate.test.ts`) in a stirred beaker whose colour is the
 * oxidised catalyst, the run's concentrations charted beside it, and a thin
 * layer of it, cell by cell, under the reader's taps. No route.
 */
export function ReactionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<Reaction | null>(null);
  const held = useHeld();
  const r = build ?? defaults.data?.reaction ?? null;
  useTakeCheckRequest("reaction", r, (setting, current) => {
    const next = caseBuild(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="reaction"
      atTheExhibit={
        <>
          <p>{t("experiments.reaction.at.dish")}</p>
          <p>{t("experiments.reaction.at.layer")}</p>
        </>
      }
      whatHappens={<ReactionModel />}
      computed={<ReactionComputed />}
      sweetSpot={<ReactionTrick r={r} />}
    >
      {defaults.isPending || !r ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BeakerPlay key={JSON.stringify(r)} r={r} held={held} onChange={setBuild} />
          <LayerPlay />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's beaker at four minutes a second, for the overview. */
export function ReactionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const r = defaults.data?.reaction;
  return r ? <BeakerPlay r={r} preview paused={paused} /> : <PreviewPending />;
}

/** The beaker from the side: the glass, the liquid in its colour, the
 *  stirring bar, and the clock. */
function BeakerView({ share, minutes }: { share: number; minutes: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const liquid = rgb(mixColour(share));
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={t("experiments.reaction.play.view")}
      className={`aspect-square ${VIEW_FRAME}`}
    >
      <path d="M 52 58 L 52 176 Q 52 184 60 184 L 140 184 Q 148 184 148 176 L 148 58 Z" fill={liquid} />
      <ellipse cx={100} cy={58} rx={48} ry={5} fill={liquid} opacity={0.75} />
      <rect x={86} y={172} width={28} height={6} rx={3} fill="currentColor" opacity={0.7} />
      <path
        d="M 44 30 L 50 34 L 50 176 Q 50 186 60 186 L 140 186 Q 150 186 150 176 L 150 30"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {[80, 110, 140].map((y) => (
        <line
          key={y}
          x1={136}
          x2={150}
          y1={y}
          y2={y}
          stroke="currentColor"
          strokeWidth={1}
          opacity={0.6}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {minutes !== null && (
        <text x={12} y={20} fontSize={12} fill="currentColor">
          {t("experiments.reaction.play.clock", { min: formatNumber(minutes, 1, locale) })}
        </text>
      )}
    </svg>
  );
}

/** What the beaker's run shows, worked out once per build: the play card and
 *  the trick ask for the same run, and each is 120 000 steps. */
let lastRun: { key: string; beaker: Beaker } | null = null;

function shownRun(r: Reaction): Beaker {
  const key = JSON.stringify(r);
  if (lastRun?.key !== key) lastRun = { key, beaker: run(r, SHOWN_TAU) };
  return lastRun.beaker;
}

/** The beaker's state between frames: where it is, its step count, the steps
 *  owed, and the flashes seen. */
interface Sim {
  x: number;
  z: number;
  steps: number;
  owed: number;
  flashes: number;
}

function startSim(r: Reaction): Sim {
  const [x, z] = start(r);
  return { x, z, steps: 0, owed: 0, flashes: 0 };
}

function BeakerPlay({
  r,
  held,
  onChange,
  preview = false,
  paused = false,
}: { r: Reaction; held?: Held; onChange?: (next: Reaction) => void } & PreviewMode) {
  const { t } = useTranslation();
  const sim = useRef<Sim>(startSim(r));
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(60);
  const speed = preview ? 240 : speedHere;
  const [frame, setFrame] = useState(() => ({ z: start(r)[1], tau: 0 }));
  const eps = epsilon(r);
  const show = held?.show;

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    s.owed += (dt * speed) / tauS(r) / STEP_TAU;
    const steps = Math.floor(s.owed);
    s.owed -= steps;
    for (let k = 0; k < steps; k++) {
      const [nx, nz] = implicitStep(r.f, eps, Q, s.x, s.z, STEP_TAU);
      if (s.x < FLASH_X && FLASH_X <= nx) s.flashes += 1;
      s.x = nx;
      s.z = nz;
      s.steps += 1;
    }
    if (s.flashes >= 2) show?.();
    setFrame({ z: s.z, tau: s.steps * STEP_TAU });
  });

  const restart = () => {
    sim.current = startSim(r);
    setFrame({ z: sim.current.z, tau: 0 });
  };
  useCheckSetting("reaction", (setting) => {
    if (preview) return false;
    if (!sameBuild(caseBuild(r, setting), r)) return false;
    restart();
    setRunning(true);
    return true;
  });

  const share = blueShare(r.f, frame.z);
  const minutes = (frame.tau * tauS(r)) / 60;
  if (preview) return <BeakerView share={share} minutes={null} />;
  return (
    <WidgetCard
      title={t("experiments.reaction.play.title")}
      hint={t("experiments.reaction.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              restart();
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={SIDE.top}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speedHere}
            onChange={setSpeed}
            labelOf={(v) => t(`experiments.reaction.play.speed_${v}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            <BeakerView share={share} minutes={minutes} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.reaction.play.caption")}
            </figcaption>
          </figure>
          <BeakerChart r={r} minutes={minutes} />
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.reaction.play.f")}
            unit="f"
            value={r.f}
            min={F_RANGE.min}
            max={F_RANGE.max}
            step={F_RANGE.step}
            digits={2}
            hint={t("experiments.reaction.play.f_hint")}
            onChange={(f) => onChange?.({ ...r, f })}
          />
          <BeakerFigures r={r} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the beaker does with this factor, read from the run the page shows. */
function verdictKey(r: Reaction, kind: Behaviour): string {
  if (kind !== "resting") return kind;
  return blueShare(r.f, steadyX(r.f, Q)) > 0.5 ? "resting_blue" : "resting_red";
}

function BeakerFigures({ r, held }: { r: Reaction; held?: Held }) {
  const { t } = useTranslation();
  // The run is 120 000 steps: while the slider moves, the last one stays.
  const later = useDeferredValue(r);
  const beaker = useMemo(() => shownRun(later), [later]);
  const kind = behaviour(later, beaker);
  const period = periodTau(beaker);
  const edges = useMemo(() => onset(later), [later]);
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-primary">
        {t(`experiments.reaction.play.regime_${verdictKey(later, kind)}`)}
      </p>
      <Figures
        tiles={[
          {
            key: "growth",
            label: t("experiments.reaction.figures.growth"),
            value: growth(later),
            digits: 2,
            unit: "1/τ",
          },
          { key: "low", label: t("experiments.reaction.figures.low"), value: edges?.[0], digits: 3 },
          { key: "high", label: t("experiments.reaction.figures.high"), value: edges?.[1], digits: 3 },
          {
            key: "period",
            label: t("experiments.reaction.figures.period"),
            value: period === null ? null : (period * tauS(later)) / 60,
            digits: 1,
            unit: "min",
            held: !held?.shown,
          },
        ]}
      />
      {held && <HeldAnswer held={held}>{null}</HeldAnswer>}
    </div>
  );
}

/** HBrO₂ and the oxidised catalyst over the run the page shows, on a
 *  logarithmic axis (x spans four decades), the play's clock marked; drawn
 *  anew a few times a minute of the beaker's time, not every frame. */
function BeakerChart({ r, minutes }: { r: Reaction; minutes: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const later = useDeferredValue(r);
  const toMin = tauS(later) / 60;
  const end = SHOWN_TAU * toMin;
  const mark = minutes <= end ? Math.floor(minutes * 2) / 2 : null;
  return useMemo(() => {
    const beaker = shownRun(later);
    const rows = beaker.t_tau.flatMap((tau, i) =>
      i % 2 === 0 ? [{ t: tau * toMin, x: log10Value(beaker.x[i]), z: log10Value(beaker.z[i]) }] : [],
    );
    const series = [
      { key: "x", label: t("experiments.reaction.chart.x"), color: hue(HUE.x) },
      { key: "z", label: t("experiments.reaction.chart.z"), color: hue(HUE.z) },
    ];
    return (
      <div className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[logAxis({ id: "y", title: t("experiments.reaction.chart.amount"), locale: locale })]}
          x={{
            key: "t",
            title: `${t("experiments.reaction.chart.time")} (min)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={mark === null ? [] : [{ axis: "x", value: mark }]}
          animationMs={0}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
      </div>
    );
  }, [later, toMin, mark, t, locale, hue]);
}

// ── the thin layer ───────────────────────────────────────────────────────────

/** The layer's cells as pixels: each cell's colour by its oxidised share,
 *  the cells outside the dish clear. */
function paint(canvas: HTMLCanvasElement | null, state: LayerState) {
  const ctx = canvas?.getContext?.("2d");
  if (!canvas || !ctx) return;
  const n = LAYER.cells;
  const image = ctx.createImageData(n, n);
  for (let c = 0; c < n * n; c++) {
    if (!state.inside[c]) continue;
    const [red, green, blue] = mixColour(blueShare(LAYER.f, state.z[c]));
    image.data[4 * c] = red;
    image.data[4 * c + 1] = green;
    image.data[4 * c + 2] = blue;
    image.data[4 * c + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * The thin layer in its dish, from above: a tap oxidises a spot, a drag
 * wipes the cells under it back to rest. The canvas holds the finger
 * (`holdTouch`), so a drag on the dish wipes rather than scrolls; the dish is
 * no taller than the stage, so the page scrolls beside it.
 */
function LayerPlay() {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<LayerState>(layerStart(LAYER));
  const owed = useRef(0);
  const touch = useRef<{ row: number; col: number; wiping: boolean } | null>(null);
  // At rest until the first tap: a resting dish needs no steps.
  const { running, setRunning } = useRunning({ initially: false });

  useEffect(() => paint(canvas.current, layer.current), []);

  useFrameLoop(running, (dt) => {
    owed.current += (dt * LAYER_TAU_PER_S) / LAYER.step;
    const steps = Math.min(LAYER_MOST_STEPS, Math.floor(owed.current));
    owed.current = Math.min(owed.current - steps, 1);
    for (let k = 0; k < steps; k++) layerStep(LAYER, layer.current);
    if (steps > 0) paint(canvas.current, layer.current);
  });

  /** The pointer in cells from the dish's corner. */
  const cellAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const size = box.width || 1;
    return {
      row: ((e.clientY - box.top) / size) * LAYER.cells,
      col: ((e.clientX - box.left) / size) * LAYER.cells,
    };
  };
  const fresh = () => {
    layer.current = layerStart(LAYER);
    paint(canvas.current, layer.current);
  };

  return (
    <WidgetCard
      title={t("experiments.reaction.layer.title")}
      hint={t("experiments.reaction.layer.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={fresh}>
            <Eraser className="size-4" aria-hidden />
            {t("experiments.reaction.layer.fresh")}
          </Button>
        </>
      }
    >
      <figure className="mx-auto w-full max-w-md space-y-1">
        <div className={`${VIEW_FRAME} p-2`}>
          <canvas
            ref={(el) => {
              canvas.current = el;
              return holdTouch(el);
            }}
            width={LAYER.cells}
            height={LAYER.cells}
            role="img"
            aria-label={t("experiments.reaction.layer.view")}
            className="aspect-square w-full cursor-crosshair touch-none select-none rounded-full border border-subtle"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              touch.current = { ...cellAt(e), wiping: false };
            }}
            onPointerMove={(e) => {
              const from = touch.current;
              if (!from) return;
              const at = cellAt(e);
              if (!from.wiping && Math.hypot(at.row - from.row, at.col - from.col) < WIPE_AFTER_CELLS) return;
              from.wiping = true;
              layerWipe(LAYER, layer.current, at.row, at.col);
              paint(canvas.current, layer.current);
            }}
            onPointerUp={(e) => {
              const from = touch.current;
              touch.current = null;
              if (!from || from.wiping) return;
              const at = cellAt(e);
              layerPoke(LAYER, layer.current, at.row, at.col);
              paint(canvas.current, layer.current);
              setRunning(true);
            }}
            onPointerCancel={() => {
              touch.current = null;
            }}
          />
        </div>
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.reaction.layer.caption")}
        </figcaption>
      </figure>
    </WidgetCard>
  );
}

// ── what happens, how it is computed, the trick ──────────────────────────────

function ReactionModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.reaction.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.reaction.model.intro")}</p>
      <Equation
        tex={String.raw`\varepsilon\,\frac{dx}{d\tau} = x\,(1 - x) - f z\,\frac{x - q}{x + q}, \qquad \frac{dz}{d\tau} = x - z`}
        reads={t("experiments.reaction.model.equations")}
        symbols={[
          { tex: "x", meaning: s("x") },
          { tex: "z", meaning: s("z") },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\varepsilon`, meaning: s("eps") },
          { tex: "q", meaning: s("q") },
          { tex: String.raw`\tau`, meaning: s("tau") },
        ]}
      />
      <Equation
        tex={String.raw`\tau = k_c B\, t, \qquad \varepsilon = \frac{k_c B}{k_3 A}, \qquad q = \frac{2 k_1 k_4}{k_2 k_3}, \qquad x = \frac{2 k_4 X}{k_3 A}, \qquad z = \frac{k_c k_4 B Z}{(k_3 A)^2}`}
        reads={t("experiments.reaction.model.scales")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "A, B", meaning: s("ab"), unit: "mol/l" },
          { tex: "X, Z", meaning: s("XZ"), unit: "mol/l" },
          { tex: String.raw`k_1 \ldots k_4,\ k_c`, meaning: s("k"), unit: "l/(mol·s)" },
        ]}
      />
      <Equation
        tex={String.raw`x^* = z^* = \tfrac12\left(1 - f - q + \sqrt{(1 - f - q)^2 + 4q\,(1 + f)}\right)`}
        reads={t("experiments.reaction.model.rest")}
        symbols={[{ tex: String.raw`x^*, z^*`, meaning: s("rest") }]}
      />
      <Equation
        tex={String.raw`\lambda = \frac{T \pm \sqrt{T^2 - 4D}}{2}, \qquad T = a - 1, \quad D = -a - b, \qquad a = \frac{1 - 2x^* - \frac{2 q f x^*}{(x^* + q)^2}}{\varepsilon}, \quad b = -\frac{f\,(x^* - q)}{\varepsilon\,(x^* + q)}`}
        reads={t("experiments.reaction.model.eigen")}
        symbols={[
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "1/τ" },
          { tex: "T, D", meaning: s("TD") },
          { tex: "a, b", meaning: s("ab_j") },
        ]}
      />
      <p>{t("experiments.reaction.model.edges")}</p>
      <p>{t("experiments.reaction.model.left")}</p>
    </>
  );
}

function ReactionComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.reaction.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\varepsilon\,(x_1 - x_0) = h\,R(x_1, z_1), \qquad z_1 = \frac{z_0 + h\,x_1}{1 + h}, \qquad R(x, z) = x\,(1 - x) - f z\,\frac{x - q}{x + q}`}
        reads={t("experiments.reaction.computed.step")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "τ" },
          { tex: "x_0, z_0", meaning: s("x0") },
          { tex: "x_1, z_1", meaning: s("x1") },
          { tex: "R", meaning: s("R") },
        ]}
      />
      <p>{t("experiments.reaction.computed.stiff")}</p>
      <Equation
        tex={String.raw`\frac{\partial x}{\partial \tau} = \frac{R(x, z)}{\varepsilon} + \nabla^2 x, \qquad \frac{\partial z}{\partial \tau} = x - z + \nabla^2 z, \qquad \nabla^2 u_{ij} \approx \frac{\sum_{\text{neighbours}} (u - u_{ij})}{\Delta^2}`}
        reads={t("experiments.reaction.computed.layer")}
        symbols={[
          { tex: String.raw`\nabla^2`, meaning: s("laplace") },
          { tex: String.raw`u_{ij}`, meaning: s("u") },
          { tex: String.raw`\Delta`, meaning: s("delta") },
        ]}
      />
      <p>{t("experiments.reaction.computed.layer_left")}</p>
    </>
  );
}

/** The factors the trick's chart is drawn over. */
const TRICK_F = Array.from({ length: 271 }, (_, i) => 0.3 + i * 0.01);

function ReactionTrick({ r }: { r: Reaction | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const later = useDeferredValue(r);
  const rows = useMemo(
    () => (later ? TRICK_F.map((f) => ({ f, growth: eigenvalues(f, epsilon(later), Q)[0][0] })) : []),
    [later],
  );
  if (!later) return <LoadingState className="py-6" label={t("common.loading")} />;
  const edges = onset(later);
  const beaker = shownRun(later);
  const period = periodTau(beaker);
  const re = growth(later);
  const series = [{ key: "growth", label: t("experiments.reaction.chart.growth"), color: hue(HUE.growth) }];
  return (
    <>
      <p>{t("experiments.reaction.sweet.intro")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.reaction.chart.growth")} (1/τ)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{ key: "f", title: t("experiments.reaction.chart.f"), format: (v) => formatNumber(v, 1, locale) }}
        references={[
          { axis: "y", value: 0 },
          ...(edges ?? []).map((edge) => ({ axis: "x", value: edge, label: formatNumber(edge, 3, locale) })),
          { axis: "x", value: later.f, label: `f = ${formatNumber(later.f, 2, locale)}`, tone: "brand" as const },
        ]}
      />
      <p>
        {re > 0 && period !== null
          ? t("experiments.reaction.sweet.unstable", {
              f: formatNumber(later.f, 2, locale),
              re: formatNumber(re, 2, locale),
              period: formatNumber((period * tauS(later)) / 60, 1, locale),
            })
          : re > 0
            ? t("experiments.reaction.sweet.slow", {
                f: formatNumber(later.f, 2, locale),
                re: formatNumber(re, 2, locale),
              })
            : t("experiments.reaction.sweet.stable", {
                f: formatNumber(later.f, 2, locale),
                re: formatNumber(re, 2, locale),
              })}
      </p>
      <p>{t("experiments.reaction.sweet.loop")}</p>
    </>
  );
}
