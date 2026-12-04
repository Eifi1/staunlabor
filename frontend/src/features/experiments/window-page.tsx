import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  WAVELENGTHS_NM,
  css,
  lamp,
  linearRgb,
  onScreen,
  seen as seenColour,
  tristimulus,
  type Rgb,
} from "./simulate/colour";
import { TO_DEG, TO_RAD } from "./simulate/python";
import {
  BLUE_NM,
  EYE_GAP_M,
  MATERIALS,
  RED_NM,
  figures,
  looking,
  seenDeg,
  through,
  transmitted,
  type Pool,
} from "./simulate/window";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Material = keyof typeof MATERIALS;
const KINDS: readonly Material[] = ["water", "glass", "diamond"];

/** The scene's own colours, both themes alike: air, water, the pool's bottom,
 *  the sky's light, the mirror's lines and the ink on the water. */
const AIR = "#bcdcf2";
const WATER = "#0f3a5c";
const DEEP = "#092a44";
const FLOOR = "#24585e";
const LIGHT = "#fff1a8";
const SUN = "#ffd54a";
const MIRROR = "#7fd3c8";
const INK = "#e6edf5";
const DARK_INK = "#0b2236";
/** The cross-section: its width in the picture's units, half the surface it
 *  shows, the air above it and the ground below the bottom, m. */
const SECTION = { width: 400, half_m: 6.5, air_m: 1.6, below_m: 0.25 } as const;
/** The sky's rays drawn, degrees above the horizon (both sides), and the sun's. */
const SKY_RAYS = [0, 15, 30, 45, 60, 75] as const;
const SUN_DEG = 30;
/** The longest a ray in the air is drawn, m. */
const AIR_RAY_M = 2.5;
/** Where the eye's depth is marked, px from the drawing's left edge. */
const DEPTH_MARK_PX = 14;
/** The view looking up: its size, and the radius of looking level (90° from the vertical), px. */
const UP = { size: 240, c: 120, r: 112 } as const;
/** The rings of the sky drawn in the view, degrees above the horizon. */
const RINGS = [15, 30, 45, 60, 75] as const;
/** The bottom's lines in the mirror, every metre out from below the eye, as far as this: further
 *  out they crowd towards looking level, and forty of them read as one bright band. */
const FLOOR_LINES_M = 12;
/** The rim enlarged: its width and height, px, and how far it reaches inside the blue rim and past the red. */
const STRIP = { width: 240, height: 34, columns: 120, inside_deg: 1.0, past_deg: 0.4 } as const;
/** The sky's light: daylight, a glowing body at this temperature, as white as the screen's white. */
const DAYLIGHT_K = 6500;
const DAYLIGHT = lamp(DAYLIGHT_K);
const DAYLIGHT_WHITE = linearRgb(tristimulus(DAYLIGHT));
/** The sky as bright as the screen's white, and the bottom as the mirror shows it, in the screen's linear light. */
const SKY_LEVEL = 0.95;
const BOTTOM: Rgb = [0.012, 0.06, 0.07];
/** The depth slider's step, m, and the index's ends. */
const DEPTH_STEP_M = 0.05;
const INDEX = { min: 1.1, max: 2.5 } as const;
/** The preview: the eye sinks from 0.5 m to 3.5 m and comes up again in this long, s. */
const PREVIEW_CYCLE_S = 12;
const SEEN_HUE = 0;
const STRAIGHT_HUE = 5;
const LET_IN_HUE = 2;

type Point = readonly [number, number];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The light reaching the eye looking `seen` degrees from the vertical, in the
 *  screen's linear light: the sky's daylight, colour by colour as much as the
 *  surface lets in (none beyond that colour's rim), and the bottom as much as
 *  the surface reflects of it. */
function lightAt(pool: Pool, seen: number): Rgb {
  const factors = WAVELENGTHS_NM.map((nm) => through(pool, nm, seen));
  const sky = seenColour(DAYLIGHT, factors, DAYLIGHT_WHITE);
  const reflected = 1 - factors.reduce((sum, f) => sum + f, 0) / factors.length;
  return [0, 1, 2].map((k) => SKY_LEVEL * sky[k] + BOTTOM[k] * reflected) as Rgb;
}

const colourAt = (pool: Pool, seen: number) => css(onScreen(lightAt(pool, seen)));

/** The angles the view's gradient is coloured at: coarse in the middle, fine across the rim. */
function gradientAngles(pool: Pool): number[] {
  const f = figures(pool);
  const from = Math.max(0, f.blue_rim_deg - 3);
  const to = Math.min(89.9, f.red_rim_deg + 0.6);
  const out: number[] = [];
  for (let a = 0; a < from; a += 3) out.push(a);
  for (let k = 0; k <= 72; k++) out.push(from + ((to - from) * k) / 72);
  out.push(89.9);
  return out;
}

/**
 * The window to the sky (`experiments.window`): a diver's eye under calm
 * water, the sky's rays bent in and the mirror's rays beyond, and the view
 * looking up, from the browser port (`simulate/window.ts`, held to the engine
 * by `simulate.test.ts`). No route: the pool comes with the defaults.
 */
export function WindowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setPool] = useState<Pool | null>(null);
  const pool = built ?? defaults.data?.window ?? null;
  const held = useHeld();
  const change = (next: Pool) => {
    setPool(next);
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="window"
      atTheExhibit={
        <>
          <p>{t("experiments.window.at.dive")}</p>
          <p>{t("experiments.window.at.mirror")}</p>
          <p>{t("experiments.window.at.name")}</p>
        </>
      }
      whatHappens={<WindowModel />}
      computed={<WindowComputed />}
      sweetSpot={pool ? <WindowTrick pool={pool} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !pool ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WindowPlay pool={pool} onPool={change} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The eye sinking and rising: the window on the surface grows and shrinks, its angle the same. */
export function WindowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.window;
  return data ? <WindowPlay pool={data} preview paused={paused} /> : <PreviewPending />;
}

/**
 * The pool in section: the air above, the water, the bottom; the sky's rays
 * bent at the surface towards the eye (as bright as the light they let in),
 * the sun's among them, and the eye's lines beyond the rim reflected down to
 * the bottom. The window on the surface bright, the mirror round it. Given
 * `onPool`, the eye is taken by mouse or finger and moved up and down.
 */
function SectionView({ pool, onPool }: { pool: Pool; onPool?: (next: Pool) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [held, setHeld] = useState(false);
  const grabbing = useRef(false);
  const scale = SECTION.width / (2 * SECTION.half_m);
  const height = scale * (SECTION.air_m + pool.bottom_m + SECTION.below_m);
  const at = (x: number, y: number): Point => [SECTION.width / 2 + scale * x, scale * (SECTION.air_m - y)];
  const f = figures(pool);
  const eye = at(0, -pool.eye_m);
  const rim = f.critical_deg;
  const [wl] = at(-f.radius_m, 0);
  const [wr, surface] = at(f.radius_m, 0);
  const rays = SKY_RAYS.flatMap((elevation) =>
    [1, -1].map((side) => {
      const seen = seenDeg(pool.index, elevation);
      const x = side * pool.eye_m * Math.tan(seen * TO_RAD);
      const length = elevation > 0 ? Math.min(AIR_RAY_M, SECTION.air_m / Math.sin(elevation * TO_RAD)) : AIR_RAY_M;
      const from = at(x + side * length * Math.cos(elevation * TO_RAD), length * Math.sin(elevation * TO_RAD));
      return {
        key: `${elevation}${side}`,
        from,
        hit: at(x, 0),
        light: transmitted(pool.index, elevation),
        sun: elevation === SUN_DEG && side === 1,
      };
    }),
  );
  // The sun stands where its ray in the air starts.
  const sunFrom = rays.filter((r) => r.sun).map((r) => r.from)[0];
  const mirrors = [1, 2, 3].flatMap((k) =>
    [1, -1].map((side) => {
      const sight = looking(pool, rim + ((90 - rim) * k) / 4);
      return {
        key: `${k}${side}`,
        hit: at(side * sight.surface_m, 0),
        floor: at(side * (sight.bottom_m ?? 0), -pool.bottom_m),
      };
    }),
  );
  const ticks = Array.from({ length: 2 * Math.floor(SECTION.half_m) + 1 }, (_, i) => i - Math.floor(SECTION.half_m));
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !grabbing.current || !onPool) return;
    const depth = Math.round((p[1] / scale - SECTION.air_m) / DEPTH_STEP_M) * DEPTH_STEP_M;
    onPool({ ...pool, eye_m: clamp(depth, EYE_GAP_M, pool.bottom_m - EYE_GAP_M) });
  };
  const release = () => {
    grabbing.current = false;
    setHeld(false);
  };
  const start = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.ownerSVGElement;
    if (!onPool || !svg) return;
    svg.setPointerCapture?.(e.pointerId);
    grabbing.current = true;
    setHeld(true);
    follow(svg, e.clientX, e.clientY);
  };
  const [, floorY] = at(0, -pool.bottom_m);
  return (
    <svg
      viewBox={`0 0 ${SECTION.width} ${height.toFixed(1)}`}
      role="img"
      aria-label={t("experiments.window.section_view")}
      className={`w-full rounded-lg border border-subtle ${onPool ? "select-none" : ""}`}
      style={{ background: AIR }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => follow(e.currentTarget, e.clientX, e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="window-section-room">
          <rect width={SECTION.width} height={height} />
        </clipPath>
        <linearGradient id="window-section-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={WATER} />
          <stop offset="100%" stopColor={DEEP} />
        </linearGradient>
      </defs>
      <g clipPath="url(#window-section-room)">
        {/* The water and the bottom, its metres marked. */}
        <rect x={0} y={surface} width={SECTION.width} height={floorY - surface} fill="url(#window-section-water)" />
        <rect x={0} y={floorY} width={SECTION.width} height={height - floorY} fill={FLOOR} />
        {ticks.map((m) => {
          const [x] = at(m, 0);
          return <line key={m} x1={x} y1={floorY} x2={x} y2={floorY + 5} stroke={INK} strokeOpacity={0.6} />;
        })}
        {/* The eye's lines beyond the rim: reflected wholly, down to the bottom. */}
        {mirrors.map((m) => (
          <polyline
            key={m.key}
            points={`${eye.join(",")} ${m.hit.join(",")} ${m.floor.join(",")}`}
            fill="none"
            stroke={MIRROR}
            strokeOpacity={0.7}
            strokeWidth={1.2}
            strokeDasharray="5 3"
            strokeLinejoin="round"
          />
        ))}
        {/* The sky's rays, bent at the surface towards the eye, as bright as the light they let in. */}
        {rays.map((r) => (
          <g key={r.key} fill="none" stroke={r.sun ? SUN : LIGHT} strokeWidth={r.sun ? 2 : 1.3}>
            <line
              x1={r.from[0]}
              y1={r.from[1]}
              x2={r.hit[0]}
              y2={r.hit[1]}
              stroke={r.sun ? SUN : DARK_INK}
              strokeOpacity={r.sun ? 1 : 0.45}
            />
            <line
              x1={r.hit[0]}
              y1={r.hit[1]}
              x2={eye[0]}
              y2={eye[1]}
              strokeOpacity={0.2 + 0.8 * r.light}
              strokeDasharray={r.light === 0 ? "3 3" : undefined}
            />
          </g>
        ))}
        <circle cx={sunFrom[0]} cy={sunFrom[1]} r={9} fill={SUN} />
        {/* The surface: the window bright, the mirror round it. */}
        <line x1={0} y1={surface} x2={wl} y2={surface} stroke={MIRROR} strokeWidth={3} />
        <line x1={wr} y1={surface} x2={SECTION.width} y2={surface} stroke={MIRROR} strokeWidth={3} />
        <line x1={wl} y1={surface} x2={wr} y2={surface} stroke={LIGHT} strokeWidth={4} />
        {/* The eye, and its depth at the drawing's left edge, clear of the rays. */}
        <line x1={DEPTH_MARK_PX} y1={surface} x2={DEPTH_MARK_PX} y2={eye[1]} stroke={INK} strokeOpacity={0.7} />
        <line
          x1={DEPTH_MARK_PX}
          y1={eye[1]}
          x2={eye[0] - 14}
          y2={eye[1]}
          stroke={INK}
          strokeOpacity={0.4}
          strokeDasharray="2 3"
        />
        <text
          x={DEPTH_MARK_PX + 5}
          y={(surface + eye[1]) / 2 + 4}
          fontSize={11}
          fill={INK}
          stroke={WATER}
          strokeWidth={3}
          paintOrder="stroke"
        >
          {`${formatNumber(pool.eye_m, 2, locale)} m`}
        </text>
        <g
          ref={onPool ? holdTouch : undefined}
          className={onPool ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={start}
        >
          <circle cx={eye[0]} cy={eye[1]} r={18} fill="transparent" />
          <ellipse cx={eye[0]} cy={eye[1]} rx={10} ry={6} fill={INK} stroke={DARK_INK} />
          <circle cx={eye[0]} cy={eye[1] - 1.5} r={3} fill={DARK_INK} />
        </g>
      </g>
    </svg>
  );
}

/**
 * Looking straight up, the eye's whole half of the world drawn so that equal
 * angles from the vertical are equal distances from the middle: the window of
 * sky in the middle with rings every 15° of the sky's elevation, squeezing
 * towards the rim, the sun, and the mirror round it with the bottom's lines.
 */
function UpView({ pool }: { pool: Pool }) {
  const { t } = useTranslation();
  const f = figures(pool);
  const px = (deg: number) => (deg / 90) * UP.r;
  const stops = useMemo(
    () => gradientAngles(pool).map((angle) => ({ offset: angle / 90, colour: colourAt(pool, angle) })),
    [pool],
  );
  const lines = Array.from({ length: FLOOR_LINES_M }, (_, i) => i + 1)
    .map((m) => Math.atan(m / (pool.eye_m + pool.bottom_m)) * TO_DEG)
    .filter((deg) => deg > f.critical_deg && deg < 89);
  const sun = px(seenDeg(pool.index, SUN_DEG));
  return (
    <svg
      viewBox={`0 0 ${UP.size} ${UP.size}`}
      role="img"
      aria-label={t("experiments.window.up_view")}
      className="mx-auto w-full max-w-xs"
    >
      <defs>
        <radialGradient id="window-up-light" gradientUnits="userSpaceOnUse" cx={UP.c} cy={UP.c} r={UP.r}>
          {stops.map((s, i) => (
            <stop key={i} offset={s.offset} stopColor={s.colour} />
          ))}
        </radialGradient>
      </defs>
      <circle cx={UP.c} cy={UP.c} r={UP.r} fill="url(#window-up-light)" stroke={DARK_INK} strokeOpacity={0.5} />
      {lines.map((deg) => (
        <circle
          key={deg}
          cx={UP.c}
          cy={UP.c}
          r={px(deg)}
          fill="none"
          stroke={MIRROR}
          strokeOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
      {RINGS.map((elevation) => (
        <g key={elevation}>
          <circle
            cx={UP.c}
            cy={UP.c}
            r={px(seenDeg(pool.index, elevation))}
            fill="none"
            stroke={DARK_INK}
            strokeOpacity={0.3}
            strokeDasharray="2 3"
          />
          {elevation % 30 === 0 && (
            <text
              x={UP.c - px(seenDeg(pool.index, elevation)) + 3}
              y={UP.c + 4}
              fontSize={9}
              fill={DARK_INK}
              fillOpacity={0.7}
            >
              {`${elevation}°`}
            </text>
          )}
        </g>
      ))}
      <circle cx={UP.c + sun} cy={UP.c} r={6} fill={SUN} />
      <circle cx={UP.c} cy={UP.c} r={px(f.critical_deg)} fill="none" stroke={DARK_INK} strokeOpacity={0.6} />
    </svg>
  );
}

/** The rim enlarged: from inside blue's rim to past red's, coloured as the eye
 *  sees it, the two rims marked in their colours. */
function RimStrip({ pool }: { pool: Pool }) {
  const { t } = useTranslation();
  const f = figures(pool);
  const from = f.blue_rim_deg - STRIP.inside_deg;
  const to = f.red_rim_deg + STRIP.past_deg;
  const x = (deg: number) => ((deg - from) / (to - from)) * STRIP.width;
  const columns = useMemo(() => {
    const span = to - from;
    return Array.from({ length: STRIP.columns }, (_, i) => colourAt(pool, from + (span * (i + 0.5)) / STRIP.columns));
  }, [pool, from, to]);
  const w = STRIP.width / STRIP.columns;
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${STRIP.height}`}
      role="img"
      aria-label={t("experiments.window.strip_view")}
      className="mx-auto w-full max-w-xs rounded border border-subtle"
    >
      {columns.map((colour, i) => (
        <rect key={i} x={i * w} y={0} width={w} height={STRIP.height} fill={colour} shapeRendering="crispEdges" />
      ))}
      {[
        { deg: f.blue_rim_deg, colour: "#4f7dff" },
        { deg: f.red_rim_deg, colour: "#ff4d4d" },
      ].map((m) => (
        <line key={m.colour} x1={x(m.deg)} y1={0} x2={x(m.deg)} y2={8} stroke={m.colour} strokeWidth={2} />
      ))}
    </svg>
  );
}

function WindowPlay({
  pool,
  onPool,
  held,
  preview = false,
  paused = false,
}: { pool: Pool; onPool?: (next: Pool) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [time, setTime] = useState(0);
  // A check case's "Set it up": the case's pool, the eye where the case has it.
  useCheckSetting("window", (setting) => {
    if (preview) return false;
    const bottom = settingNumber(setting, "bottom_m", pool.bottom_m);
    onPool?.({
      eye_m: clamp(settingNumber(setting, "eye_m", pool.eye_m), EYE_GAP_M, bottom - EYE_GAP_M),
      bottom_m: bottom,
      index: settingNumber(setting, "index", pool.index),
      dispersion_nm2: settingNumber(setting, "dispersion_nm2", pool.dispersion_nm2),
    });
    return true;
  });
  // Only a preview runs a clock: the eye sinks and rises.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shown: Pool = preview ? { ...pool, eye_m: 2 - 1.5 * Math.cos((2 * Math.PI * time) / PREVIEW_CYCLE_S) } : pool;
  const views = (
    <div className="view-group grid grid-cols-1 items-start gap-4 md:grid-cols-[3fr_2fr]">
      <figure className="space-y-1">
        <SectionView pool={shown} onPool={preview ? undefined : onPool} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.window.play.section_caption")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <UpView pool={shown} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.window.play.up_caption")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview) return views;

  const f = figures(shown);
  const kind = KINDS.find((k) => MATERIALS[k].dispersion_nm2 === shown.dispersion_nm2) ?? null;
  const answer = !(held?.shown ?? true);
  const status = t("experiments.window.play.status", {
    depth: formatNumber(shown.eye_m, 2, locale),
    diameter: formatNumber(f.diameter_m, 2, locale),
    across: formatNumber(f.across_deg, 1, locale),
  });
  return (
    <WidgetCard title={t("experiments.window.play.title")} hint={t("experiments.window.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.window.play.depth")}
            unit="m"
            value={shown.eye_m}
            min={EYE_GAP_M}
            max={shown.bottom_m - EYE_GAP_M}
            step={DEPTH_STEP_M}
            digits={2}
            hint={t("experiments.window.play.depth_hint")}
            onChange={(v) => onPool?.({ ...pool, eye_m: clamp(v, EYE_GAP_M, pool.bottom_m - EYE_GAP_M) })}
          />
          <ToggleGroup
            label={t("experiments.window.play.material")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kind ?? ""}
            onChange={(v: string) => onPool?.({ ...pool, ...MATERIALS[v as Material] })}
            options={KINDS.map((k) => ({ value: k, label: t(`experiments.window.play.materials.${k}`) }))}
          />
          <SliderField
            label={t("experiments.window.play.index")}
            unit=""
            value={shown.index}
            min={INDEX.min}
            max={INDEX.max}
            step={0.001}
            digits={3}
            hint={t("experiments.window.play.index_hint")}
            onChange={(v) => onPool?.({ ...pool, index: clamp(v, INDEX.min, INDEX.max) })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          {views}
          <figure className="space-y-1">
            <RimStrip pool={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.window.play.strip_caption", {
                blue: formatNumber(BLUE_NM, 0, locale),
                red: formatNumber(RED_NM, 0, locale),
              })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {held ? (
            <HeldAnswer held={held}>
              <div className="space-y-1" role="status">
                <p className="text-sm font-medium text-primary">{status}</p>
                <p className="text-sm text-secondary">
                  {t("experiments.window.play.mirror_line", { from: formatNumber(f.mirror_from_m, 1, locale) })}
                </p>
              </div>
            </HeldAnswer>
          ) : null}
          <Figures
            tiles={[
              {
                key: "diameter",
                label: t("experiments.window.figures.diameter"),
                value: f.diameter_m,
                digits: 2,
                unit: "m",
                held: answer,
              },
              {
                key: "across",
                label: t("experiments.window.figures.across"),
                value: f.across_deg,
                digits: 1,
                unit: "°",
                held: answer,
              },
              {
                key: "critical",
                label: t("experiments.window.figures.critical"),
                value: f.critical_deg,
                digits: 1,
                unit: "°",
              },
              {
                key: "low_sky",
                label: t("experiments.window.figures.low_sky"),
                value: f.low_sky_deg,
                digits: 2,
                unit: "°",
              },
              {
                key: "straight_up",
                label: t("experiments.window.figures.straight_up"),
                value: f.straight_up * 100,
                digits: 1,
                unit: "%",
              },
              {
                key: "fringe",
                label: t("experiments.window.figures.fringe"),
                value: f.fringe_deg,
                digits: 2,
                unit: "°",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function WindowModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.window.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.window.model.intro")}</p>
      <Equation
        tex={String.raw`\sin\alpha = n\,\sin\theta, \qquad \alpha = 90^\circ - \varepsilon`}
        reads={t("experiments.window.model.snell")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "n", meaning: s("n"), unit: "1" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\theta_c = \frac{1}{n}`}
        reads={t("experiments.window.model.critical")}
        symbols={[{ tex: String.raw`\theta_c`, meaning: s("theta_c"), unit: "°" }]}
      />
      <Equation
        tex={String.raw`r = d\,\tan\theta_c`}
        reads={t("experiments.window.model.radius")}
        symbols={[
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <p>{t("experiments.window.model.squeeze")}</p>
      <Equation
        tex={String.raw`T = 1 - \tfrac12\,(R_s + R_p), \quad R_s = \left(\frac{\cos\alpha - n\cos\theta}{\cos\alpha + n\cos\theta}\right)^2, \quad R_p = \left(\frac{\cos\theta - n\cos\alpha}{\cos\theta + n\cos\alpha}\right)^2`}
        reads={t("experiments.window.model.fresnel")}
        symbols={[
          { tex: "T", meaning: s("t"), unit: "1" },
          { tex: "R_s, R_p", meaning: s("r_sp"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`R_0 = \left(\frac{n - 1}{n + 1}\right)^2`}
        reads={t("experiments.window.model.normal")}
        symbols={[{ tex: "R_0", meaning: s("r0"), unit: "1" }]}
      />
      <Equation
        tex={String.raw`x = (d + H)\,\tan\theta, \qquad \theta > \theta_c`}
        reads={t("experiments.window.model.mirror")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "H", meaning: s("h"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`n(\lambda) = n_D + B\left(\frac{1}{\lambda^2} - \frac{1}{\lambda_D^2}\right)`}
        reads={t("experiments.window.model.cauchy")}
        symbols={[
          { tex: String.raw`n(\lambda)`, meaning: s("n_lambda"), unit: "1" },
          { tex: "n_D", meaning: s("n_d"), unit: "1" },
          { tex: "B", meaning: s("b"), unit: "nm²" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
          { tex: String.raw`\lambda_D`, meaning: s("lambda_d"), unit: "nm" },
        ]}
      />
      <p>{t("experiments.window.model.colours")}</p>
    </>
  );
}

/** Where the sky is seen under water over its elevation, against where it
 *  stands without the water, and the light the surface lets in. */
function WindowTrick({ pool }: { pool: Pool }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 91 }, (_, e) => ({
        e,
        seen: seenDeg(pool.index, e),
        straight: 90 - e,
        light: 100 * transmitted(pool.index, e),
      })),
    [pool.index],
  );
  return (
    <>
      <p>{t("experiments.window.sweet.trick")}</p>
      <p>{t("experiments.window.sweet.rim")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.window.chart.hint", { index: formatNumber(pool.index, 3, locale) })}
      </p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "seen", label: t("experiments.window.chart.seen"), color: hue(SEEN_HUE), axis: "angle" },
          {
            key: "straight",
            label: t("experiments.window.chart.straight"),
            color: hue(STRAIGHT_HUE),
            axis: "angle",
            dashed: true,
          },
          { key: "light", label: t("experiments.window.chart.light"), color: hue(LET_IN_HUE), axis: "light" },
        ]}
        axes={[
          {
            id: "angle",
            title: `${t("experiments.window.chart.angle")} (°)`,
            orientation: "left",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
          {
            id: "light",
            title: `${t("experiments.window.chart.light")} (%)`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "e",
          title: `${t("experiments.window.chart.elevation")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
    </>
  );
}

function WindowComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.window.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("colour")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
