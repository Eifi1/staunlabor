import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Waves } from "lucide-react";
import { Button, LoadingState, Slider, Switch } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { CageRequest } from "@/shared/types/experiments";
import { holdTouch } from "@/shared/ui/grab";
import { SliderField } from "@/shared/ui/slider-field";
import { svgPoint } from "@/shared/ui/svg-point";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useFrameLoop } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BARS,
  SHELL,
  SWEEPS,
  barRadiusShare,
  centreShare,
  field,
  figures,
  homogenizedShare,
  pointFields,
  relax,
  start,
  sweep,
  type Relaxed,
} from "./simulate/cage";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing shows the cage out to this many of its radii from the middle. */
const VIEW = 1.6;
/** The field's picture: its pixels a side, drawn smooth over the square. */
const PIXELS = 224;
/** The colour runs from no field to this many times the outside field, and stays there beyond. */
const TOP = 2.5;
/** One hue, dark for no field and light for much: the room's dark, amber, pale. */
const RAMP: readonly [number, [number, number, number]][] = [
  [0, [11, 13, 18]],
  [0.4, [96, 46, 16]],
  [1, [196, 104, 32]],
  [2, [246, 199, 104]],
  [TOP, [255, 243, 214]],
];
const ROOM = "#0b0d12";
const INK = "#c9ced8";
/** While the relaxation is shown: one sweep a frame for the first second, where
 *  the picture changes, then eight a frame to the end, where it no longer
 *  visibly does. */
const SLOW_SWEEPS = 60;
const FAST_SWEEPS_PER_FRAME = 8;
/** The probe moves by this many cage radii a key press. */
const PROBE_KEY_STEP = 0.05;
/** The preview's cage changes every so many seconds: four bars, twelve, sixty, the shell. */
const PREVIEW_HOLD_S = 2.5;
const PREVIEW_BARS = [4, 12, 60, SHELL];
const LINE_POINTS = 129;
const DEFAULT_BARS_INDEX = BARS.indexOf(12);

function ramp(share: number): [number, number, number] {
  const v = Math.min(TOP, Math.max(0, share));
  for (let k = 1; k < RAMP.length; k++) {
    const [b, cb] = RAMP[k];
    const [a, ca] = RAMP[k - 1];
    if (v <= b) {
      const f = (v - a) / (b - a);
      return [ca[0] + f * (cb[0] - ca[0]), ca[1] + f * (cb[1] - ca[1]), ca[2] + f * (cb[2] - ca[2])];
    }
  }
  return RAMP[RAMP.length - 1][1];
}

const css = ([r, g, b]: [number, number, number]) => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;

/** A relaxed cage from a working grid part of the way through its sweeps: what the relaxation shows. */
function partway(bars: number, phi: Float64Array, done: number): Relaxed {
  const { radial, turning } = pointFields(phi);
  return { bars, phi, radial, turning, last_change: 0, settled_after: done };
}

interface Probe {
  /** In cage radii. */
  x: number;
  y: number;
}

/**
 * The Faraday cage (`experiments.cage`): a cage of bars, or a closed shell, in
 * a generator's field, relaxed on a grid in the browser (`simulate/cage.ts`,
 * held to the engine by `simulate.test.ts`). No route.
 */
export function CagePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.cage ?? null;
  return (
    <ExhibitFrame
      exhibit="cage"
      atTheExhibit={
        <>
          <p>{t("experiments.cage.at.cage")}</p>
          <p>{t("experiments.cage.at.sparks")}</p>
          <p>{t("experiments.cage.at.radio")}</p>
        </>
      }
      whatHappens={<CageModel />}
      computed={<CageComputed />}
      sweetSpot={build ? <CageTrick /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CageExhibit build={build} />
      )}
    </ExhibitFrame>
  );
}

/** Four bars, twelve, sixty and the closed shell in turn: the field inside fading to none. */
export function CagePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const build = defaults.data?.cage;
  return build ? <CagePlay build={build} preview paused={paused} /> : <PreviewPending />;
}

/** The page's twin and the line across it, sharing the cage. */
function CageExhibit({ build }: { build: CageRequest }) {
  const [shown, setShown] = useState<{ bars: number; shell: boolean }>({
    bars: build.bars === SHELL ? BARS[DEFAULT_BARS_INDEX] : build.bars,
    shell: build.bars === SHELL,
  });
  return (
    <>
      <CagePlay build={build} shown={shown} onShown={setShown} />
      <CageLine build={build} bars={shown.shell ? SHELL : shown.bars} />
    </>
  );
}

/** The field's picture: a pixel's colour for the field's strength there, as a share of the outside field. */
function FieldPicture({ relaxed, label }: { relaxed: Relaxed; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    const image = ctx.createImageData(PIXELS, PIXELS);
    for (let py = 0; py < PIXELS; py++) {
      const y = VIEW - ((py + 0.5) / PIXELS) * 2 * VIEW;
      for (let px = 0; px < PIXELS; px++) {
        const x = -VIEW + ((px + 0.5) / PIXELS) * 2 * VIEW;
        const [ex, ey] = field(relaxed, x, y);
        const [r, g, b] = ramp(Math.hypot(ex, ey));
        const k = 4 * (py * PIXELS + px);
        image.data[k] = r;
        image.data[k + 1] = g;
        image.data[k + 2] = b;
        image.data[k + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [relaxed]);
  return (
    <canvas
      ref={canvas}
      width={PIXELS}
      height={PIXELS}
      role="img"
      aria-label={label}
      className="absolute inset-0 size-full rounded-lg"
      style={{ background: ROOM }}
    />
  );
}

/** The bars (or the shell), the outside field's direction and the probe, over the picture. */
function CageOverlay({
  bars,
  probe,
  onProbe,
  readout,
}: {
  bars: number;
  probe: Probe;
  onProbe?: (probe: Probe) => void;
  readout: string;
}) {
  const { t } = useTranslation();
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onProbe) return;
    const clamp = (v: number) => Math.min(VIEW, Math.max(-VIEW, v));
    onProbe({ x: clamp(p[0]), y: clamp(-p[1]) });
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 4 * PROBE_KEY_STEP : PROBE_KEY_STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (!move || !onProbe) return;
    e.preventDefault();
    const clamp = (v: number) => Math.round(Math.min(VIEW, Math.max(-VIEW, v)) * 100) / 100;
    onProbe({ x: clamp(probe.x + move[0]), y: clamp(probe.y + move[1]) });
  };
  const angles = bars === SHELL ? [] : Array.from({ length: bars }, (_, k) => (2 * Math.PI * k) / bars);
  return (
    <svg
      viewBox={`${-VIEW} ${-VIEW} ${2 * VIEW} ${2 * VIEW}`}
      className={`absolute inset-0 size-full select-none ${held ? "cursor-grabbing" : onProbe ? "cursor-crosshair" : ""}`}
      aria-hidden={onProbe ? undefined : true}
      onClick={(e: MouseEvent<SVGSVGElement>) => place(e.currentTarget, e.clientX, e.clientY)}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <g fill={INK} fontSize={0.09}>
        <text x={-VIEW + 0.06} y={-VIEW + 0.14}>
          {t("experiments.cage.play.outside_arrow")}
        </text>
        <path
          d={`M ${-VIEW + 0.06} ${-VIEW + 0.24} h 0.32 m -0.07 -0.05 l 0.07 0.05 l -0.07 0.05`}
          stroke={INK}
          strokeWidth={0.015}
          fill="none"
        />
      </g>
      {bars === SHELL ? (
        <circle r={1} fill="none" stroke={INK} strokeWidth={0.03} />
      ) : (
        angles.map((a) => (
          <circle
            key={a}
            cx={Math.cos(a)}
            cy={-Math.sin(a)}
            r={barRadiusShare()}
            fill={INK}
            stroke={INK}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
        ))
      )}
      <g
        transform={`translate(${probe.x} ${-probe.y})`}
        role={onProbe ? "slider" : undefined}
        tabIndex={onProbe ? 0 : undefined}
        aria-label={onProbe ? t("experiments.cage.probe") : undefined}
        aria-valuetext={onProbe ? readout : undefined}
        aria-valuenow={onProbe ? Math.round(Math.hypot(probe.x, probe.y) * 100) : undefined}
        aria-valuemin={onProbe ? 0 : undefined}
        aria-valuemax={onProbe ? Math.round(VIEW * Math.SQRT2 * 100) : undefined}
        className={onProbe && !held ? "cursor-grab outline-none" : "outline-none"}
        ref={onProbe ? holdTouch : undefined}
        onKeyDown={keys}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onProbe || !svg) return;
          e.stopPropagation();
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
      >
        <circle r={0.12} fill="transparent" />
        <circle r={0.055} fill="none" stroke="#ffffff" strokeWidth={0.02} />
        <path
          d="M -0.09 0 h 0.06 M 0.03 0 h 0.06 M 0 -0.09 v 0.06 M 0 0.03 v 0.06"
          stroke="#ffffff"
          strokeWidth={0.015}
        />
      </g>
    </svg>
  );
}

/** The colour's key: no field, the outside field, twice it. */
function ColourKey() {
  const { t } = useTranslation();
  const stops = RAMP.map(([v, c]) => `${css(c)} ${(v / TOP) * 100}%`).join(", ");
  return (
    <div className="space-y-1" aria-hidden>
      <div className="h-2 w-full rounded-full" style={{ background: `linear-gradient(to right, ${stops})` }} />
      <div className="relative h-4 text-caption text-muted">
        <span className="absolute left-0">0</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${100 / TOP}%` }}>
          {t("experiments.cage.play.key_outside")}
        </span>
        <span className="absolute -translate-x-1/2" style={{ left: `${200 / TOP}%` }}>
          {t("experiments.cage.play.key_twice")}
        </span>
      </div>
    </div>
  );
}

function CagePlay({
  build,
  shown,
  onShown,
  preview = false,
  paused = false,
}: {
  build: CageRequest;
  shown?: { bars: number; shell: boolean };
  onShown?: (next: { bars: number; shell: boolean }) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [fieldKv, setFieldKv] = useState(build.field_v_m / 1000);
  const [probe, setProbe] = useState<Probe>({ x: 0, y: 0 });
  const [time, setTime] = useState(0);
  // The relaxation shown sweep by sweep: the working grid, its cage and how
  // far it is, kept here rather than read from the last render, which a frame
  // may come before.
  const work = useRef<{ bars: number; phi: Float64Array; done: number } | null>(null);
  const [sweeping, setSweeping] = useState<{ done: number; relaxed: Relaxed } | null>(null);
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const bars = preview
    ? PREVIEW_BARS[Math.floor(time / PREVIEW_HOLD_S) % PREVIEW_BARS.length]
    : shown?.shell
      ? SHELL
      : (shown?.bars ?? build.bars);
  // A cage changed while it was shown relaxing ends the showing: the working
  // grid is the old cage's.
  const active = sweeping && sweeping.relaxed.bars === bars ? sweeping : null;
  useFrameLoop(sweeping !== null, () => {
    const job = work.current;
    if (!job || job.bars !== bars) {
      work.current = null;
      setSweeping(null);
      return;
    }
    const done = Math.min(SWEEPS, job.done + (job.done < SLOW_SWEEPS ? 1 : FAST_SWEEPS_PER_FRAME));
    for (let k = job.done; k < done; k++) sweep(job.bars, job.phi);
    job.done = done;
    if (done >= SWEEPS) {
      work.current = null;
      setSweeping(null);
    } else {
      setSweeping({ done, relaxed: partway(job.bars, job.phi, done) });
    }
  });
  // A check case's "Set it up": the bars or the shell, the field, the probe.
  useCheckSetting("cage", (setting) => {
    if (preview || !shown) return false;
    const count = settingNumber(setting, "bars", shown.bars);
    onShown?.(count === SHELL ? { bars: shown.bars, shell: true } : { bars: count, shell: false });
    setFieldKv(settingNumber(setting, "field_kv_m", fieldKv));
    setProbe({
      x: settingNumber(setting, "probe_x_m", probe.x * build.radius_m) / build.radius_m,
      y: settingNumber(setting, "probe_y_m", probe.y * build.radius_m) / build.radius_m,
    });
    return true;
  });
  const settled = useMemo(() => relax(bars), [bars]);
  const relaxed = active?.relaxed ?? settled;
  const label = t("experiments.cage.view");
  const picture = (
    <div
      className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle"
      style={{ background: ROOM }}
    >
      <FieldPicture relaxed={relaxed} label={label} />
      <CageOverlay bars={bars} probe={probe} readout="" />
    </div>
  );
  if (preview) return picture;

  const cage = { ...build, bars, field_v_m: fieldKv * 1000 };
  const shownFigures = figures(cage);
  const [px, py] = field(relaxed, probe.x, probe.y);
  const probeShare = Math.hypot(px, py);
  const readout = t("experiments.cage.play.probe_reads", {
    field: formatNumber(probeShare * fieldKv, 1, locale),
    share: formatNumber(probeShare * 100, 1, locale),
  });
  const showRelaxation = () => {
    const phi = start(bars);
    work.current = { bars, phi, done: 0 };
    setSweeping({ done: 0, relaxed: partway(bars, phi, 0) });
  };
  const index = Math.max(0, BARS.indexOf(shown?.bars ?? build.bars));
  return (
    <WidgetCard
      title={t("experiments.cage.play.title")}
      hint={t("experiments.cage.play.hint")}
      actions={
        <Button variant="secondary" size="sm" onClick={showRelaxation} disabled={sweeping !== null}>
          <Waves className="size-4" aria-hidden />
          {t("experiments.cage.play.relax")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <Switch
            label={t("experiments.cage.play.shell")}
            description={t("experiments.cage.play.shell_hint")}
            checked={shown?.shell ?? false}
            onCheckedChange={(shell: boolean) => onShown?.({ bars: shown?.bars ?? build.bars, shell })}
          />
          <Slider
            label={t("experiments.cage.play.bars")}
            hint={t("experiments.cage.play.bars_hint")}
            readout={
              <span className="text-sm tabular-nums text-primary">
                {t("experiments.cage.play.bars_value", { count: BARS[index] })}
              </span>
            }
            value={index}
            min={0}
            max={BARS.length - 1}
            step={1}
            disabled={shown?.shell ?? false}
            formatValue={(v) => t("experiments.cage.play.bars_value", { count: BARS[Math.round(v)] })}
            onChange={(v) => onShown?.({ bars: BARS[Math.round(v)], shell: false })}
            className="space-y-1"
          />
          <SliderField
            label={t("experiments.cage.play.field")}
            unit="kV/m"
            value={fieldKv}
            min={10}
            max={1000}
            step={1}
            digits={0}
            log
            hint={t("experiments.cage.play.field_hint")}
            onChange={setFieldKv}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            <div
              className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle"
              style={{ background: ROOM }}
            >
              <FieldPicture relaxed={relaxed} label={label} />
              <CageOverlay bars={bars} probe={probe} onProbe={setProbe} readout={readout} />
            </div>
            <ColourKey />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cage.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {bars === SHELL
              ? t("experiments.cage.play.status_shell")
              : t("experiments.cage.play.status_bars", {
                  count: bars,
                  share: formatNumber(shownFigures.centre_share * 100, 1, locale),
                })}
          </p>
          <p className="text-sm text-secondary">{readout}</p>
          {active && (
            <p className="text-sm text-secondary">
              {t("experiments.cage.play.sweeping", { done: active.done, sweeps: SWEEPS })}
            </p>
          )}
          <Figures
            tiles={[
              {
                key: "centre",
                label: t("experiments.cage.figures.centre"),
                // A strength, so no sign: the shell's middle is −10⁻¹⁷, rounding.
                value: Math.abs(centreShare(relaxed)) * 100,
                digits: 1,
                unit: "%",
              },
              bars === SHELL
                ? {
                    key: "surface",
                    label: t("experiments.cage.figures.surface"),
                    value: (shownFigures.surface_share ?? 0) * fieldKv,
                    digits: 0,
                    unit: "kV/m",
                  }
                : {
                    key: "spacing",
                    label: t("experiments.cage.figures.spacing"),
                    value: (shownFigures.spacing_m ?? 0) * 100,
                    digits: 1,
                    unit: "cm",
                  },
              {
                key: "bar",
                label: t("experiments.cage.figures.bar"),
                value: shownFigures.bar_radius_m * 200,
                digits: 1,
                unit: "cm",
              },
              {
                key: "settled",
                label: t("experiments.cage.figures.settled"),
                value: shownFigures.settled_after,
                digits: 0,
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The field along a line through the middle and the middle of a gap, for this cage and the closed shell. */
function CageLine({ build, bars }: { build: CageRequest; bars: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const cage = relax(bars);
    const shell = relax(SHELL);
    const angle = bars === SHELL ? 0 : Math.PI / bars;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return Array.from({ length: LINE_POINTS }, (_, k) => {
      const d = VIEW * ((2 * k) / (LINE_POINTS - 1) - 1);
      const [ax, ay] = field(cage, d * c, d * s);
      const [bx, by] = field(shell, d * c, d * s);
      return { m: d * build.radius_m, cage: Math.hypot(ax, ay) * 100, shell: Math.hypot(bx, by) * 100 };
    });
  }, [bars, build.radius_m]);
  return (
    <WidgetCard title={t("experiments.cage.line.title")} hint={t("experiments.cage.line.hint")}>
      <SeriesChart
        rows={rows}
        series={[
          {
            key: "cage",
            label:
              bars === SHELL
                ? t("experiments.cage.line.shell")
                : t("experiments.cage.play.bars_value", { count: bars }),
            color: hue(0),
          },
          ...(bars === SHELL
            ? []
            : [{ key: "shell", label: t("experiments.cage.line.shell"), color: hue(4), dashed: true }]),
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.cage.line.field")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "m",
          title: `${t("experiments.cage.line.along")} (m)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </WidgetCard>
  );
}

function CageModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cage.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.cage.model.intro")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2\varphi}{\partial x^2} + \frac{\partial^2\varphi}{\partial y^2} = 0, \qquad \vec E = -\nabla\varphi`}
        reads={t("experiments.cage.model.laplace")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "V" },
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: String.raw`\vec E`, meaning: s("e"), unit: "V/m" },
        ]}
      />
      <Equation
        tex={String.raw`E(R, \theta) = 2E_0\cos\theta, \qquad E = 0 \ (r < R)`}
        reads={t("experiments.cage.model.shell")}
        symbols={[
          { tex: "E_0", meaning: s("e0"), unit: "V/m" },
          { tex: "R", meaning: s("r_cage"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\delta\varphi \propto e^{-2\pi z/a}`}
        reads={t("experiments.cage.model.ripple")}
        symbols={[
          { tex: String.raw`\delta\varphi`, meaning: s("ripple"), unit: "V" },
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{E_\mathrm{i}}{E_0} \approx \frac{1}{1 + \dfrac{n}{2\ln\left(R/(n\,r_\mathrm{s})\right)}}`}
        reads={t("experiments.cage.model.cage")}
        symbols={[
          { tex: String.raw`E_\mathrm{i}`, meaning: s("e_inside"), unit: "V/m" },
          { tex: "n", meaning: s("n") },
          { tex: String.raw`r_\mathrm{s}`, meaning: s("r_bar"), unit: "m" },
        ]}
      />
    </>
  );
}

/** The field in the middle against the bars: the grid's and Chapman, Hewett and Trefethen's. */
function CageTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      BARS.map((n) => ({
        bars: n,
        grid: centreShare(relax(n)) * 100,
        formula: homogenizedShare(n) * 100,
      })),
    [],
  );
  return (
    <>
      <p>{t("experiments.cage.sweet.holes")}</p>
      <p>{t("experiments.cage.sweet.linear")}</p>
      <p>{t("experiments.cage.sweet.thick")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "grid", label: t("experiments.cage.sweet.grid"), color: hue(0), dot: true },
          { key: "formula", label: t("experiments.cage.sweet.formula"), color: hue(4), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.cage.sweet.middle")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{ key: "bars", title: t("experiments.cage.sweet.bars"), format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}

function CageComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.cage.symbols.${key}`);
  const c = (key: string) => t(`experiments.cage.computed.${key}`);
  return (
    <>
      <p>{c("grid")}</p>
      <Equation
        tex={String.raw`\varphi_{i,j} \leftarrow \varphi_{i,j} + \omega\left(\tfrac14\left(\varphi_{i+1,j} + \varphi_{i-1,j} + \varphi_{i,j+1} + \varphi_{i,j-1}\right) - \varphi_{i,j}\right), \qquad u = \ln\frac{r}{R}`}
        reads={c("step")}
        symbols={[
          { tex: String.raw`\varphi_{i,j}`, meaning: s("phi_ij"), unit: "V" },
          { tex: String.raw`\omega`, meaning: s("omega") },
          { tex: "u", meaning: s("u") },
        ]}
      />
      <p>{c("bars")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
