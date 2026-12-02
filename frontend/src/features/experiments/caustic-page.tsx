import { useDeferredValue, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { holdTouch } from "@/shared/ui/grab";
import { SliderField } from "@/shared/ui/slider-field";
import { svgPoint } from "@/shared/ui/svg-point";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useFrameLoop } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  LAMP_FARTHEST,
  LAMP_NEAREST,
  crossing,
  curve,
  figures,
  light,
  meets,
  toward,
  type Caustic,
  type Vec,
} from "./simulate/caustic";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drawing: its size, the cup's middle and radius in it, and where the
 *  sun's handle stands (and a lamp's, once it is further away), in the cup's radius. */
const VIEW = { size: 300, c: 150, r: 112, handle: 1.2 } as const;
/** The picture's cells a side: the engine's grid, one canvas pixel each. */
const CELLS = 240;
/** The rays the page opens with, and the slider's range: at a thousand some
 *  four rays cross a cell, few enough that a cell's count of them still
 *  flickers by one, which the screen's softening below evens out. */
const RAYS = { start: 1000, min: 10, max: 2000 } as const;
/** The points a dashed curve is drawn with. */
const CURVE_DRAWN = 401;
/** How bright the picture is: a cell as light as the cup's mean is 1 − e^(−1/4). */
const EXPOSURE = 4;
/** The preview's sun goes once round the cup in this long, s. */
const PREVIEW_TURN_S = 24;
const PREVIEW_RAYS = 300;
/** The dark of the room the light exhibits are drawn in, both themes alike. */
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const COFFEE = [52, 31, 18] as const;
const GLOW = [255, 238, 196] as const;
const PORCELAIN = "#e9e4da";
const GLOW_CSS = `rgb(${GLOW.join(",")})`;
const SUN_CSS = "#ffd45a";
const CURVE_HUE = 0;
const SUN_HUE = 4;
const LAMP_HUE = 1;
/** The trick's chart: rays from the middle to this far off it, in the radius. */
const TRICK_OFFSET = 0.7;
const CHART_POINTS = 71;
/** The change card's chart: the lamp from the rim to this far, in the radius. */
const FARTHEST_SHOWN = 10;

/** A point of the cup (radius 1, y up) in the drawing. */
const at = (p: Vec): Vec => [VIEW.c + VIEW.r * p[0], VIEW.c - VIEW.r * p[1]];

/**
 * The heart in the coffee cup (`experiments.caustic`): the light falling into
 * a cup seen from above, its rays reflected once or twice at the wall, the
 * picture they light and the curve they touch, from the browser port
 * (`simulate/caustic.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function CausticPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.caustic;
  const [built, setSetup] = useState<Caustic | null>(null);
  const setup = built ?? data ?? null;
  const held = useHeld();
  const change = (next: Caustic) => {
    setSetup(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="caustic"
      atTheExhibit={
        <>
          <p>{t("experiments.caustic.at.cup")}</p>
          <p>{t("experiments.caustic.at.heart")}</p>
          <p>{t("experiments.caustic.at.lamp")}</p>
        </>
      }
      whatHappens={<CausticModel />}
      computed={<CausticComputed />}
      sweetSpot={<CausticTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CausticPlay setup={setup} onSetup={change} held={held} />
          <CausticBuild setup={setup} onSetup={change} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The sun going round the cup, the heart turning with it. */
export function CausticPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.caustic;
  return data ? <CausticPlay setup={data} preview paused={paused} /> : <PreviewPending />;
}

/**
 * Each cell's light with its neighbours', weighted 1–2–1 across and down: a
 * cell is crossed by a whole number of rays, so evenly spaced rays light
 * neighbouring cells by one ray more or less, and the screen showed that as
 * stripes and a fine lattice over the coffee (a quarter of the light at 400
 * rays). Only what is drawn; the grid stays the engine's.
 */
function softened(grid: Float64Array): Float64Array {
  const pass = (from: Float64Array, across: boolean) => {
    const out = new Float64Array(from.length);
    for (let row = 0; row < CELLS; row++)
      for (let col = 0; col < CELLS; col++) {
        let sum = 2 * from[row * CELLS + col];
        let weight = 2;
        for (const step of [-1, 1]) {
          const r = across ? row : row + step;
          const c = across ? col + step : col;
          if (r < 0 || r >= CELLS || c < 0 || c >= CELLS) continue;
          sum += from[r * CELLS + c];
          weight += 1;
        }
        out[row * CELLS + col] = sum / weight;
      }
    return out;
  };
  return pass(pass(grid, true), false);
}

/** The light on the coffee: each cell's light from the engine's grid, softened
 *  for the screen, as a glow over the coffee's brown, exposed by the mean
 *  light in the cup. */
function LightPicture({ setup, rays }: { setup: Caustic; rays: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    // Made here, where it is drawn: no canvas (a test's page) asks for no picture.
    const grid = softened(light(setup, rays, CELLS));
    const size = 2 / CELLS;
    const inside = (row: number, col: number) => Math.hypot(-1 + (col + 0.5) * size, 1 - (row + 0.5) * size) < 1;
    let sum = 0;
    let count = 0;
    for (let row = 0; row < CELLS; row++)
      for (let col = 0; col < CELLS; col++)
        if (inside(row, col)) {
          sum += grid[row * CELLS + col];
          count += 1;
        }
    const scale = EXPOSURE * (sum / Math.max(1, count) || 1);
    const image = ctx.createImageData(CELLS, CELLS);
    for (let row = 0; row < CELLS; row++)
      for (let col = 0; col < CELLS; col++) {
        const k = 4 * (row * CELLS + col);
        if (!inside(row, col)) continue;
        const b = 1 - Math.exp(-grid[row * CELLS + col] / scale);
        for (let ch = 0; ch < 3; ch++) image.data[k + ch] = Math.round(COFFEE[ch] * (1 - b) + GLOW[ch] * b);
        image.data[k + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
  }, [setup, rays]);
  const edge = ((VIEW.c - VIEW.r) / VIEW.size) * 100;
  const width = ((2 * VIEW.r) / VIEW.size) * 100;
  return (
    <canvas
      ref={canvas}
      width={CELLS}
      height={CELLS}
      aria-hidden
      className="absolute"
      style={{ left: `${edge}%`, top: `${edge}%`, width: `${width}%`, height: `${width}%` }}
    />
  );
}

/** The cup's rim, the light's way in, the sun or the lamp to drag, the
 *  dashed curves and where the middle rays meet, over the picture. */
function CupOverlay({
  setup,
  showCurve,
  onTurn,
}: {
  setup: Caustic;
  showCurve: boolean;
  onTurn?: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const u = toward(setup);
  const lamp = setup.light === "lamp";
  const reach = lamp ? Math.min(setup.distance, VIEW.handle) : VIEW.handle;
  const [hx, hy] = at([reach * u[0], reach * u[1]]);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!holding.current || !p) return;
    const deg = (Math.atan2(VIEW.c - p[1], p[0] - VIEW.c) * 180) / Math.PI;
    onTurn?.((Math.round(deg) + 360) % 360);
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const curves = useMemo(
    () =>
      showCurve
        ? Array.from({ length: setup.reflections }, (_, k) =>
            curve(setup, k + 1, CURVE_DRAWN)
              .map((p) => at(p).join(","))
              .join(" "),
          )
        : [],
    [setup, showCurve],
  );
  const points = showCurve ? meets(setup).map((m) => at([-m * u[0], -m * u[1]])) : [];
  // The light's way in outside the cup: the sun's as parallel lines, a lamp's
  // as the two rays that graze the rim.
  const side: Vec = [-u[1], u[0]];
  const ways: [Vec, Vec][] = lamp
    ? setup.distance > 1
      ? [-1, 1].map((s) => {
          // Where a ray from the lamp grazes the rim: T·S = 1, |T| = 1.
          const d = setup.distance;
          const across = s * Math.sqrt(1 - 1 / (d * d));
          const touch: Vec = [u[0] / d + across * side[0], u[1] / d + across * side[1]];
          return [[d * u[0], d * u[1]], touch] as [Vec, Vec];
        })
      : []
    : [-0.75, -0.25, 0.25, 0.75].map((b) => {
        const half = Math.sqrt(1 - b * b);
        return [
          [b * side[0] + 1.6 * u[0], b * side[1] + 1.6 * u[1]],
          [b * side[0] + half * u[0], b * side[1] + half * u[1]],
        ] as [Vec, Vec];
      });
  const label = lamp ? t("experiments.caustic.play.lamp") : t("experiments.caustic.play.sun");
  const far = lamp && setup.distance > VIEW.handle;
  return (
    <svg
      viewBox={`0 0 ${VIEW.size} ${VIEW.size}`}
      role="img"
      aria-label={t("experiments.caustic.cup_view")}
      className={`absolute inset-0 size-full select-none ${held ? "cursor-grabbing" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="caustic-view">
          <rect width={VIEW.size} height={VIEW.size} />
        </clipPath>
      </defs>
      <g clipPath="url(#caustic-view)" fill="none">
        {ways.map(([from, to], k) => (
          <line
            key={k}
            x1={at(from)[0]}
            y1={at(from)[1]}
            x2={at(to)[0]}
            y2={at(to)[1]}
            stroke={GLOW_CSS}
            strokeOpacity={0.35}
            strokeWidth={1}
          />
        ))}
      </g>
      {/* The cup's wall, seen from above: a porcelain ring round the coffee. */}
      <circle cx={VIEW.c} cy={VIEW.c} r={VIEW.r + 4} fill="none" stroke={PORCELAIN} strokeWidth={8} />
      <circle cx={VIEW.c} cy={VIEW.c} r={VIEW.r} fill="none" stroke={INK} strokeOpacity={0.6} strokeWidth={1} />
      {curves.map((points, k) => (
        <polyline
          key={k}
          points={points}
          fill="none"
          stroke={hue(CURVE_HUE)}
          strokeWidth={1.4}
          strokeDasharray={k === 0 ? "5 4" : "2 3"}
        />
      ))}
      {points.map(([x, y], k) => (
        <circle key={k} cx={x} cy={y} r={3.5} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={1.5} />
      ))}
      <g
        ref={onTurn ? holdTouch : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = (e.currentTarget as SVGGElement).ownerSVGElement;
          if (!onTurn || !svg) return;
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
        className={onTurn ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
      >
        <circle cx={hx} cy={hy} r={20} fill="transparent" />
        {lamp ? (
          <>
            <circle cx={hx} cy={hy} r={12} fill={GLOW_CSS} fillOpacity={0.25} />
            <circle cx={hx} cy={hy} r={6} fill={GLOW_CSS} stroke={ROOM} strokeWidth={1} />
          </>
        ) : (
          <>
            {Array.from({ length: 8 }, (_, k) => {
              const a = (k * Math.PI) / 4;
              return (
                <line
                  key={k}
                  x1={hx + 11 * Math.cos(a)}
                  y1={hy + 11 * Math.sin(a)}
                  x2={hx + 15 * Math.cos(a)}
                  y2={hy + 15 * Math.sin(a)}
                  stroke={SUN_CSS}
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx={hx} cy={hy} r={8} fill={SUN_CSS} />
          </>
        )}
      </g>
      {/* What the light is, in the corner: beside the handle the words would
          lie over the cup's rim wherever it stands. */}
      <text x={8} y={16} fontSize={12} fill={INK}>
        {far
          ? `${label}, ${t("experiments.caustic.play.far", { distance: formatNumber(setup.distance, 1, locale) })}`
          : label}
      </text>
    </svg>
  );
}

function CausticPlay({
  setup,
  onSetup,
  held,
  preview = false,
  paused = false,
}: { setup: Caustic; onSetup?: (next: Caustic) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const [rays, setRays] = useState<number>(RAYS.start);
  const [showCurve, setShowCurve] = useState(false);
  const [time, setTime] = useState(0);
  // A check case's "Set it up" takes the whole light: the sun or the lamp,
  // where it comes from, the lamp's distance and the reflections.
  useCheckSetting("caustic", (setting) => {
    if (preview) return false;
    onSetup?.({
      light: setting.light === "lamp" ? "lamp" : "sun",
      from_deg: settingNumber(setting, "from_deg", setup.from_deg),
      distance: settingNumber(setting, "distance", setup.distance),
      reflections: settingNumber(setting, "reflections", setup.reflections),
    });
    return true;
  });
  // Only a preview runs a clock: its sun goes round the cup.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shown: Caustic = useMemo(
    () => (preview ? { ...setup, from_deg: (setup.from_deg + (360 * time) / PREVIEW_TURN_S) % 360 } : setup),
    [preview, setup, time],
  );
  // The picture is made from up to some thousands of rays: a moment's work,
  // so a drag never waits for it.
  const pictured = useDeferredValue(shown);
  const pictureRays = useDeferredValue(preview ? PREVIEW_RAYS : rays);
  const shownFigures = useMemo(() => figures(setup), [setup]);
  const view = (
    <div
      className="relative aspect-square w-full overflow-hidden rounded-lg border border-subtle"
      style={{ background: ROOM }}
    >
      <LightPicture setup={pictured} rays={pictureRays} />
      <CupOverlay
        setup={shown}
        showCurve={showCurve && !preview}
        onTurn={preview ? undefined : (deg) => onSetup?.({ ...setup, from_deg: deg })}
      />
    </div>
  );
  if (preview) return view;

  const [meet, second] = shownFigures.meet;
  return (
    <WidgetCard title={t("experiments.caustic.play.title")} hint={t("experiments.caustic.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={t("experiments.caustic.play.light")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.light}
            onChange={(v: string) => onSetup?.({ ...setup, light: v === "lamp" ? "lamp" : "sun" })}
            options={(["sun", "lamp"] as const).map((k) => ({
              value: k,
              label: t(`experiments.caustic.play.lights.${k}`),
            }))}
          />
          <ToggleGroup
            label={t("experiments.caustic.play.reflections")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(setup.reflections)}
            onChange={(v: string) => onSetup?.({ ...setup, reflections: v === "2" ? 2 : 1 })}
            options={["1", "2"].map((k) => ({ value: k, label: t(`experiments.caustic.play.reflections_value.${k}`) }))}
          />
          <SliderField
            label={t("experiments.caustic.play.rays")}
            unit=""
            value={rays}
            min={RAYS.min}
            max={RAYS.max}
            step={10}
            digits={0}
            hint={t("experiments.caustic.play.rays_hint")}
            onChange={(v) => {
              setRays(Math.round(Math.min(RAYS.max, Math.max(RAYS.min, v))));
              held?.show();
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.caustic.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.caustic.play.direction")}
            unit="°"
            value={((setup.from_deg % 360) + 360) % 360}
            min={0}
            max={359}
            step={1}
            digits={0}
            hint={t("experiments.caustic.play.direction_hint")}
            onChange={(v) => onSetup?.({ ...setup, from_deg: Math.min(359, Math.max(0, v)) })}
          />
          <Switch
            label={t("experiments.caustic.play.curve")}
            description={t("experiments.caustic.play.curve_hint")}
            checked={showCurve}
            onCheckedChange={setShowCurve}
          />
          {held ? (
            <HeldAnswer held={held}>
              <CausticStatus meet={meet} second={second} />
            </HeldAnswer>
          ) : null}
          <Figures
            tiles={[
              {
                key: "meet",
                label: t("experiments.caustic.figures.meet"),
                value: meet,
                digits: 2,
                unit: "R",
                held: !(held?.shown ?? true),
              },
              {
                key: "length",
                label: t("experiments.caustic.figures.length"),
                value: shownFigures.length[0],
                digits: 2,
                unit: "R",
              },
              ...(second === undefined
                ? []
                : [
                    {
                      key: "meet_second",
                      label: t("experiments.caustic.figures.meet_second"),
                      value: Math.abs(second),
                      digits: 2,
                      unit: "R",
                      held: !(held?.shown ?? true),
                    },
                    {
                      key: "length_second",
                      label: t("experiments.caustic.figures.length_second"),
                      value: shownFigures.length[1],
                      digits: 2,
                      unit: "R",
                    },
                  ]),
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Where the middle rays meet, in words: the heart's point, and after a second reflection the second. */
function CausticStatus({ meet, second }: { meet: number; second?: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <div className="space-y-1" role="status">
      <p className="text-sm font-medium text-primary">
        {t("experiments.caustic.play.status", { meet: formatNumber(meet, 2, locale) })}
      </p>
      {second !== undefined && (
        <p className="text-sm text-secondary">
          {t("experiments.caustic.play.status_second", { meet: formatNumber(Math.abs(second), 2, locale) })}
        </p>
      )}
    </div>
  );
}

function CausticBuild({ setup, onSetup }: { setup: Caustic; onSetup: (next: Caustic) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const sun = meets({ ...setup, light: "sun", reflections: 1 })[0];
  const rows = useMemo(
    () =>
      Array.from({ length: (FARTHEST_SHOWN - 1) * 10 + 1 }, (_, k) => {
        const distance = 1 + k / 10;
        return { distance, lamp: meets({ light: "lamp", from_deg: 0, distance, reflections: 1 })[0], sun };
      }),
    [sun],
  );
  return (
    <WidgetCard title={t("experiments.caustic.change.title")} hint={t("experiments.caustic.change.hint")}>
      <SliderField
        label={t("experiments.caustic.change.distance")}
        unit="R"
        value={setup.distance}
        min={LAMP_NEAREST}
        max={FARTHEST_SHOWN}
        step={0.05}
        digits={2}
        hint={t("experiments.caustic.change.distance_hint")}
        onChange={(v) =>
          onSetup({ ...setup, light: "lamp", distance: Math.min(LAMP_FARTHEST, Math.max(LAMP_NEAREST, v)) })
        }
      />
      <p className="text-sm text-secondary">{t("experiments.caustic.change.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "lamp", label: t("experiments.caustic.change.chart.lamp"), color: hue(LAMP_HUE) },
          { key: "sun", label: t("experiments.caustic.change.chart.sun"), color: hue(SUN_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.caustic.change.chart.meet")} (R)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "distance",
          title: `${t("experiments.caustic.change.chart.distance")} (R)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </WidgetCard>
  );
}

function CausticModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.caustic.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.caustic.model.intro")}</p>
      <Equation
        tex={String.raw`\vec r = \vec d - 2\,(\vec d\cdot\vec n)\,\vec n`}
        reads={t("experiments.caustic.model.reflect")}
        symbols={[
          { tex: String.raw`\vec d`, meaning: s("d"), unit: "1" },
          { tex: String.raw`\vec r`, meaning: s("r_out"), unit: "1" },
          { tex: String.raw`\vec n`, meaning: s("n"), unit: "1" },
        ]}
      />
      <p>{t("experiments.caustic.model.cross")}</p>
      <Equation
        tex={String.raw`\frac{1}{s} + \frac{1}{s'} = \frac{2}{R\cos\theta}`}
        reads={t("experiments.caustic.model.touch")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: "s'", meaning: s("s_touch"), unit: "m" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s' = \frac{R}{2}\,\cos\theta`}
        reads={t("experiments.caustic.model.sun")}
        symbols={[{ tex: "s'", meaning: s("s_touch"), unit: "m" }]}
      />
      <Equation
        tex={String.raw`x = \frac{R}{4}\,(3\cos\varphi - \cos 3\varphi), \qquad y = \frac{R}{4}\,(3\sin\varphi - \sin 3\varphi)`}
        reads={t("experiments.caustic.model.nephroid")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s' = \frac{2R}{3}\,\cos\theta, \qquad r = \frac{2R}{3}\,(1 + \cos\psi)`}
        reads={t("experiments.caustic.model.lamp")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
        ]}
      />
      <p>{t("experiments.caustic.model.twice")}</p>
    </>
  );
}

function CausticTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const sun: Caustic = { light: "sun", from_deg: 180, distance: 1, reflections: 1 };
    const lamp: Caustic = { ...sun, light: "lamp" };
    return Array.from({ length: CHART_POINTS }, (_, k) => {
      const b = (TRICK_OFFSET * k) / (CHART_POINTS - 1);
      return { b: b * 100, sun: crossing(sun, Math.asin(b)), lamp: crossing(lamp, Math.asin(b)) };
    });
  }, []);
  return (
    <>
      <p>{t("experiments.caustic.sweet.near")}</p>
      <p>{t("experiments.caustic.sweet.arcs")}</p>
      <p>{t("experiments.caustic.sweet.lamp")}</p>
      <p className="text-sm text-secondary">{t("experiments.caustic.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "sun", label: t("experiments.caustic.sweet.chart.sun"), color: hue(SUN_HUE) },
          { key: "lamp", label: t("experiments.caustic.sweet.chart.lamp"), color: hue(LAMP_HUE) },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.caustic.sweet.chart.crossing")} (R)`,
            format: (v) => formatNumber(v, 2, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "b",
          title: `${t("experiments.caustic.sweet.chart.offset")} (%)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

function CausticComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.caustic.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("curve")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
