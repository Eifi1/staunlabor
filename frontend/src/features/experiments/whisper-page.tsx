import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  LoadingState,
  StaticLegend,
  Switch,
  ToggleGroup,
  holdTouch,
  seriesLegendEntries,
  svgPoint,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { logX } from "@eifi1/ui-kit/chart";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  SOUNDS,
  airDbPerM,
  beam,
  fan,
  farFieldM,
  farX,
  figures,
  focalM,
  gain,
  heardGain,
  lift,
  nearX,
  openDb,
  pointEfficiency,
  radiusM,
  rayleighM,
  reachM,
  realLift,
  rimX,
  sound,
  wavelengthM,
  type Dishes,
  type Mouth,
  type Ray,
  type SoundName,
  type WhisperFigures,
} from "./simulate/whisper";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

const NAMES: readonly SoundName[] = ["whisper", "speech", "hum"];
const FOCUS: Mouth = { forward_m: 0, aside_m: 0 };
/** The drawing: each dish's panel this tall, the shortened stretch between
 *  them this wide, in the view box's units; the panels reach this far above
 *  and below the axis, behind the vertex and in front of the mouth's reach,
 *  in the dish's radius. */
const VIEW = { height: 200, gap: 110, span: 1.15, behind: 0.08, front: 0.3 } as const;
/** The rays drawn from the mouth. */
const RAYS = 15;
/** The beam's half-power width is drawn no wider than this half-angle, rad:
 *  for a wave longer than the dish the formula means "everywhere". */
const WIDEST_RAD = 1.2;
/** The mouth moves by this much a key press, m. */
const KEY_STEP_M = 0.001;
/** The speaker plays a level of this many dB at full volume, a tenth of the
 *  swing for every 20 dB less; nothing below the threshold of hearing. */
const LOUDEST_DB = 70;
/** The meter's scale, dB. */
const METER_DB = 80;
/** The preview's mouth swings this far aside, in the reach, and back in this long, s. */
const PREVIEW = { share: 0.24, cycle_s: 8 } as const;
/** The trick's charts: pitches from 50 Hz to 10 kHz, and offsets across the reach. */
const SWEEP = { low: 50, high: 10000, points: 61 } as const;
/** Fine enough for the whisper's lobes, some 4 cm apart: a step of 3 mm. */
const OFFSETS = 161;
const RAY_HUE = 0;
const BAND_HUE = 3;
const OPEN_HUE = 4;
const IDEAL_HUE = 1;
const SOUND_HUES: Record<SoundName, number> = { whisper: 0, speech: 2, hum: 4 };

/** The engine's bounds, kept as the reader moves one slider: the depth a
 *  sixteenth to a quarter of the width. */
function fitted(next: Dishes): Dishes {
  const d = next.diameter_m;
  return { ...next, depth_m: Math.min(d / 4, Math.max(d / 16, next.depth_m)) };
}

/** The mouth kept within its reach of the focus. */
function kept(d: Dishes, mouth: Mouth): Mouth {
  const reach = reachM(d);
  const clamp = (v: number) => Math.min(reach, Math.max(-reach, v));
  return { forward_m: clamp(mouth.forward_m), aside_m: clamp(mouth.aside_m) };
}

/**
 * The whispering dishes (`experiments.whisper`): two dishes facing each
 * other far apart, the mouth at one focus and the ear at the other; the rays,
 * the aim and the levels from the browser port (`simulate/whisper.ts`, held to
 * the engine by `simulate.test.ts`). No route.
 */
export function WhisperPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.whisper as Dishes | undefined) ?? null;
  const [built, setBuilt] = useState<Dishes | null>(null);
  const dishes = built ?? start;
  const build = (next: Dishes) => setBuilt(fitted(next));
  return (
    <ExhibitFrame
      exhibit="whisper"
      atTheExhibit={
        <>
          <p>{t("experiments.whisper.at.dishes")}</p>
          <p>{t("experiments.whisper.at.whisper")}</p>
        </>
      }
      whatHappens={<WhisperModel />}
      computed={<WhisperComputed />}
      sweetSpot={
        dishes ? <WhisperTrick dishes={dishes} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !dishes ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <WhisperPlay dishes={dishes} onDishes={build} />
          <WhisperBuild dishes={dishes} onDishes={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The mouth swaying across the focus, a whisper: its rays gather at the far
 *  focus and swing off the far dish. */
export function WhisperPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const dishes = defaults.data?.whisper as Dishes | undefined;
  return dishes ? <WhisperPlay dishes={dishes} preview paused={paused} /> : <PreviewPending />;
}

/** Where the drawing puts a point: each dish's panel at true scale, the
 *  stretch between them shortened to `VIEW.gap`. */
function layoutOf(d: Dishes) {
  const f = focalM(d);
  const r = radiusM(d);
  const x0 = -f - VIEW.behind * r;
  const x1 = Math.max(rimX(d), reachM(d)) + VIEW.front * r;
  const scale = VIEW.height / (2 * VIEW.span * r);
  const panel = (x1 - x0) * scale;
  const far0 = d.distance_m - x1;
  const px = (x: number) =>
    x <= x1
      ? (x - x0) * scale
      : x >= far0
        ? panel + VIEW.gap + (x - far0) * scale
        : panel + ((x - x1) / (far0 - x1)) * VIEW.gap;
  const py = (y: number) => (VIEW.span * r - y) * scale;
  /** A path in metres as drawn: broken where it enters or leaves the shortened stretch. */
  const path = (points: [number, number][]) => {
    const out: [number, number][] = [];
    points.forEach(([x, y], i) => {
      if (i > 0) {
        const [ax, ay] = points[i - 1];
        for (const edge of ax < x ? [x1, far0] : [far0, x1]) {
          if ((ax - edge) * (x - edge) < 0) out.push([edge, ay + ((y - ay) * (edge - ax)) / (x - ax)]);
        }
      }
      out.push([x, y]);
    });
    return out.map(([x, y]) => `${px(x)},${py(y)}`).join(" ");
  };
  return { f, r, x0, x1, far0, scale, panel, width: 2 * panel + VIEW.gap, px, py, path };
}

/** The two dishes in section through their axis: the near one with the mouth,
 *  the far one with the ear, the rays between them and the beam's width. */
function DishesView({
  dishes: d,
  mouth,
  name,
  rays,
  standing,
  readout,
  onMouth,
}: {
  dishes: Dishes;
  mouth: Mouth;
  name: SoundName;
  rays: Ray[];
  standing: boolean;
  readout: string;
  onMouth?: (next: Mouth) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const holding = useRef(false);
  const [held, setHeld] = useState(false);
  const L = layoutOf(d);
  const { r, px, py, path } = L;
  const height = VIEW.height;
  const reach = reachM(d);
  const steps = 40;
  const dish = (x: (y: number) => number) =>
    path(Array.from({ length: steps + 1 }, (_, i) => [x(-r + (2 * r * i) / steps), -r + (2 * r * i) / steps]));
  const ear = d.distance_m;
  const shown = useMemo(() => beam(rays, d), [rays, d]);
  const band = (() => {
    if (!shown) return null;
    const near = rimX(d);
    const far = d.distance_m - near;
    const run = far - near;
    const spread = Math.tan(Math.min(wavelengthM(SOUNDS[name][0]) / (2 * d.diameter_m), WIDEST_RAD));
    const end = shown.y_m + Math.tan(shown.tilt_rad) * run;
    const upper = path([
      [near, shown.y_m + r],
      [far, end + r + run * spread],
    ]);
    const lower = path([
      [far, end - r - run * spread],
      [near, shown.y_m - r],
    ]);
    return `${upper} ${lower}`;
  })();
  const rayPath = (ray: Ray): [number, number][] => {
    const points = ray.xs.map((x, i): [number, number] => [x, ray.ys[i]]);
    if (ray.end === "ear") {
      const [hx, hy] = points[points.length - 1];
      const [ux, uy] = ray.out;
      const toward = L.far0 + 0.02 * r;
      const t = ux < 0 ? (toward - hx) / ux : r;
      points.push([hx + t * ux, hy + t * uy]);
    }
    return points;
  };
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onMouth) return;
    onMouth({ forward_m: L.x0 + p[0] / L.scale, aside_m: VIEW.span * r - p[1] / L.scale });
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 5 * KEY_STEP_M : KEY_STEP_M;
    const along = e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0;
    const across = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
    if ((!along && !across) || !onMouth) return;
    e.preventDefault();
    const round = (v: number) => Math.round(v * 1e4) / 1e4;
    onMouth({ forward_m: round(mouth.forward_m + along), aside_m: round(mouth.aside_m + across) });
  };
  const mx = px(mouth.forward_m);
  const my = py(mouth.aside_m);
  const gapMiddle = L.panel + VIEW.gap / 2;
  return (
    <svg
      viewBox={`0 0 ${L.width} ${height}`}
      // A group while the mouth in it is a slider: an image's parts are hidden from a screen reader.
      role={onMouth ? "group" : "img"}
      aria-label={t("experiments.whisper.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${held ? "cursor-grabbing" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="whisper-field">
          <rect width={L.width} height={height} />
        </clipPath>
      </defs>
      <g clipPath="url(#whisper-field)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* The shortened stretch between the dishes. */}
        <rect x={L.panel} y={0} width={VIEW.gap} height={height} className="fill-current" fillOpacity={0.06} />
        <polyline
          points={path([
            [L.x0, 0],
            [d.distance_m - L.x0, 0],
          ])}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="4 4"
        />
        {standing && band && <polygon points={band} fill={hue(BAND_HUE)} fillOpacity={0.14} stroke="none" />}
        {standing &&
          rays.map((ray) => (
            <polyline
              key={ray.angle_rad}
              points={path(rayPath(ray))}
              stroke={ray.end === "ear" ? hue(RAY_HUE) : "currentColor"}
              strokeOpacity={ray.end === "ear" ? 0.75 : 0.35}
              strokeWidth={1}
            />
          ))}
        {!standing && (
          <polyline
            points={path([
              [mouth.forward_m, mouth.aside_m],
              [ear, 0],
            ])}
            stroke={hue(OPEN_HUE)}
            strokeDasharray="3 3"
          />
        )}
        <polyline
          points={dish((y) => nearX(d, y))}
          stroke="currentColor"
          strokeWidth={3}
          strokeOpacity={standing ? 1 : 0.25}
          strokeDasharray={standing ? undefined : "4 3"}
        />
        <polyline
          points={dish((y) => farX(d, y))}
          stroke="currentColor"
          strokeWidth={3}
          strokeOpacity={standing ? 1 : 0.25}
          strokeDasharray={standing ? undefined : "4 3"}
        />
        {/* The rings at the foci. */}
        <circle cx={px(0)} cy={py(0)} r={8} stroke="currentColor" strokeDasharray="2 2" />
        <circle cx={px(ear)} cy={py(0)} r={8} stroke="currentColor" strokeDasharray="2 2" />
        <circle cx={px(ear)} cy={py(0)} r={3.5} className="fill-current" />
        <text x={px(ear)} y={py(0) - 13} fontSize={9} textAnchor="middle" className="fill-current">
          {t("experiments.whisper.play.ear_label")}
        </text>
        <text x={gapMiddle} y={py(0) - 8} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(d.distance_m, 0, locale)} m`}
        </text>
        <text x={gapMiddle} y={height - 8} fontSize={8} textAnchor="middle" className="fill-current">
          {t("experiments.whisper.play.shortened")}
        </text>
      </g>
      {/* The mouth, the handle the hand drags. */}
      <g
        role={onMouth ? "slider" : undefined}
        tabIndex={onMouth ? 0 : undefined}
        aria-label={onMouth ? t("experiments.whisper.mouth") : undefined}
        aria-valuetext={onMouth ? readout : undefined}
        aria-valuenow={onMouth ? Math.round(mouth.aside_m * 1000) : undefined}
        aria-valuemin={onMouth ? Math.round(-reach * 1000) : undefined}
        aria-valuemax={onMouth ? Math.round(reach * 1000) : undefined}
        className={onMouth && !held ? "cursor-grab outline-none" : "outline-none"}
        ref={onMouth ? holdTouch : undefined}
        onKeyDown={keys}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onMouth || !svg) return;
          e.stopPropagation();
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
      >
        <circle cx={mx} cy={my} r={16} fill="transparent" />
        <circle cx={mx} cy={my} r={5} fill={hue(RAY_HUE)} stroke="currentColor" strokeWidth={1} />
        <text x={mx} y={my - 10} fontSize={9} textAnchor="middle" className="fill-current">
          {t("experiments.whisper.play.mouth_label")}
        </text>
      </g>
    </svg>
  );
}

/** The levels at the far ear, realistically and ideally, with the dishes and
 *  without, as bars on a scale from the threshold of hearing up. */
function LevelMeter({ shown, standing }: { shown: WhisperFigures; standing: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = 340;
  const left = 132;
  const span = width - left - 40;
  const at = (db: number) => left + (Math.min(METER_DB, Math.max(0, db)) / METER_DB) * span;
  const db = (v: number) => `${formatNumber(v, 1, locale)} dB`;
  const m = (key: string) => t(`experiments.whisper.meter.${key}`);
  const rows = [
    { key: "real_with", value: shown.real_with_db, colour: hue(RAY_HUE), dim: !standing },
    { key: "real_open", value: shown.real_open_db, colour: hue(OPEN_HUE), dim: false },
    { key: "ideal_with", value: shown.with_db, colour: hue(RAY_HUE), dim: true },
    { key: "ideal_open", value: shown.open_db, colour: hue(OPEN_HUE), dim: true },
  ];
  const bottom = 8 + 24 * rows.length;
  return (
    <svg
      viewBox={`0 0 ${width} ${bottom + 18}`}
      role="img"
      aria-label={t("experiments.whisper.meter.view", {
        real_with: db(shown.real_with_db),
        real_open: db(shown.real_open_db),
        ideal_with: db(shown.with_db),
        ideal_open: db(shown.open_db),
      })}
      className="mx-auto w-full max-w-sm text-muted"
    >
      {[0, 20, 40, 60, 80].map((v) => (
        <g key={v}>
          <line x1={at(v)} y1={4} x2={at(v)} y2={bottom} stroke="currentColor" strokeOpacity={0.25} />
          <text x={at(v)} y={bottom + 12} fontSize={9} textAnchor="middle" className="fill-current">
            {v}
          </text>
        </g>
      ))}
      {rows.map((row, i) => (
        <g key={row.key}>
          <text x={0} y={20 + 24 * i} fontSize={10} className="fill-current">
            {m(row.key)}
          </text>
          <rect
            x={left}
            y={8 + 24 * i}
            width={Math.max(0, at(row.value) - left)}
            height={16}
            fill={row.colour}
            fillOpacity={row.dim ? 0.35 : 0.85}
          />
          <text x={at(row.value) + 4} y={20 + 24 * i} fontSize={10} className="fill-current">
            {formatNumber(row.value, 1, locale)}
          </text>
        </g>
      ))}
      <text x={width} y={bottom + 12} fontSize={9} textAnchor="end" className="fill-current">
        dB
      </text>
    </svg>
  );
}

function WhisperPlay({
  dishes: d,
  onDishes,
  preview = false,
  paused = false,
}: {
  dishes: Dishes;
  onDishes?: (next: Dishes) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [name, setName] = useState<SoundName>("whisper");
  const [standing, setStanding] = useState(true);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [time, setTime] = useState(0);
  const held = useHeld();
  // The page opens on the whisper, the dishes standing: heard already.
  const heard = useRef(new Set<SoundName>(["whisper"]));

  // The mouth's place is the play card's own, so a drag redraws the card and
  // not the page's equations and charts; kept within the reach of the dishes
  // as they are built.
  const [placed, setPlaced] = useState<Mouth>(FOCUS);
  const onMouth = (next: Mouth) => setPlaced(kept(d, next));
  // Only a preview runs a clock; on the page the reader moves the mouth.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => (s + dt) % PREVIEW.cycle_s));
  const mouth: Mouth = useMemo(
    () =>
      preview
        ? { forward_m: 0, aside_m: PREVIEW.share * reachM(d) * Math.sin((2 * Math.PI * time) / PREVIEW.cycle_s) }
        : kept(d, placed),
    [preview, placed, d, time],
  );

  /** Notes a sound heard with the dishes standing: once the whisper and the
   *  hum have both been heard, the answer is out. */
  const hear = (next: SoundName, up: boolean) => {
    if (!up) return;
    heard.current.add(next);
    if (heard.current.has("whisper") && heard.current.has("hum")) held.show();
  };

  // A check case's "Set it up": the dishes, the distance, the sound, the mouth.
  useCheckSetting("whisper", (setting) => {
    if (preview) return false;
    onDishes?.({
      diameter_m: settingNumber(setting, "diameter_m", d.diameter_m),
      depth_m: settingNumber(setting, "depth_m", d.depth_m),
      efficiency: settingNumber(setting, "efficiency", d.efficiency),
      distance_m: settingNumber(setting, "distance_m", d.distance_m),
    });
    const next = typeof setting.sound === "string" && setting.sound in SOUNDS ? (setting.sound as SoundName) : name;
    setName(next);
    setStanding(true);
    setPlaced({
      forward_m: settingNumber(setting, "forward_m", 0),
      aside_m: settingNumber(setting, "aside_m", 0),
    });
    return true;
  });

  const shown = useMemo(() => figures(d, name, mouth), [d, name, mouth]);
  // The answer: both sounds from the focus, at the distance set.
  const verdict = useMemo(() => ({ whisper: figures(d, "whisper", FOCUS), hum: figures(d, "hum", FOCUS) }), [d]);
  const drawn = useMemo(() => fan(d, mouth, RAYS), [d, mouth]);
  // The speaker plays the realistic estimate.
  const level = standing ? shown.real_with_db : shown.real_open_db;
  const tones = useGlidingTones(
    soundOn && !preview,
    [{ hz: SOUNDS[name][0], level: level > 0 ? Math.min(1, 10 ** ((level - LOUDEST_DB) / 20)) : 0 }],
    volume / 100,
  );
  const cm = (metres: number) => formatNumber(metres * 100, 1, locale);
  const readout = t("experiments.whisper.mouth_at", { aside: cm(mouth.aside_m), forward: cm(mouth.forward_m) });
  const view = (
    <DishesView
      dishes={d}
      mouth={mouth}
      name={name}
      rays={drawn}
      standing={standing}
      readout={readout}
      onMouth={preview ? undefined : onMouth}
    />
  );
  if (preview) return view;

  const db = (v: number) => formatNumber(v, 1, locale);
  const reach = reachM(d);
  const [hz, atMouth] = SOUNDS[name];
  const { whisper, hum } = verdict;
  return (
    <WidgetCard title={t("experiments.whisper.play.title")} hint={t("experiments.whisper.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={t("experiments.whisper.play.sound")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={name}
            onChange={(v: SoundName) => {
              setName(v);
              hear(v, standing);
            }}
            options={NAMES.map((n) => ({ value: n, label: t(`experiments.whisper.play.sounds.${n}`) }))}
          />
          <p className="text-sm text-secondary">
            {t("experiments.whisper.play.sound_is", {
              hz: formatNumber(hz, 0, locale),
              level: formatNumber(atMouth, 0, locale),
              wave: cm(wavelengthM(hz)),
            })}
          </p>
          <SliderField
            label={t("experiments.whisper.play.distance")}
            unit="m"
            value={d.distance_m}
            min={5}
            max={100}
            step={1}
            digits={0}
            hint={t("experiments.whisper.play.distance_hint")}
            onChange={(v) => onDishes?.({ ...d, distance_m: Math.min(100, Math.max(5, v)) })}
          />
          <Switch
            label={t("experiments.whisper.play.dishes")}
            description={t("experiments.whisper.play.dishes_hint")}
            checked={standing}
            onCheckedChange={(on) => {
              setStanding(on);
              hear(name, on);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.whisper.play.caption")}
            </figcaption>
          </figure>
          <LevelMeter shown={shown} standing={standing} />
          <p className="text-sm font-medium text-primary" role="status">
            {standing
              ? t("experiments.whisper.play.status_on", {
                  real: db(shown.real_with_db),
                  ideal: db(shown.with_db),
                  real_open: db(shown.real_open_db),
                })
              : t("experiments.whisper.play.status_off", {
                  real_open: db(shown.real_open_db),
                  ideal_open: db(shown.open_db),
                })}
            {shown.real_open_db < 0 ? ` ${t("experiments.whisper.play.below")}` : ""}
            {standing && shown.caught === 0 ? ` ${t("experiments.whisper.play.missed")}` : ""}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.whisper.play.aside")}
            unit="cm"
            value={mouth.aside_m * 100}
            min={-reach * 100}
            max={reach * 100}
            step={0.1}
            digits={1}
            hint={t("experiments.whisper.play.aside_hint")}
            onChange={(v) => onMouth({ ...mouth, aside_m: v / 100 })}
          />
          <SliderField
            label={t("experiments.whisper.play.forward")}
            unit="cm"
            value={mouth.forward_m * 100}
            min={-reach * 100}
            max={reach * 100}
            step={0.1}
            digits={1}
            hint={t("experiments.whisper.play.forward_hint")}
            onChange={(v) => onMouth({ ...mouth, forward_m: v / 100 })}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.whisper.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.whisper.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              {
                key: "real_with",
                label: t("experiments.whisper.figures.real_with"),
                value: shown.real_with_db,
                digits: 1,
                unit: "dB",
              },
              {
                key: "with",
                label: t("experiments.whisper.figures.with"),
                value: shown.with_db,
                digits: 1,
                unit: "dB",
              },
              {
                key: "real_open",
                label: t("experiments.whisper.figures.real_open"),
                value: shown.real_open_db,
                digits: 1,
                unit: "dB",
              },
              {
                key: "open",
                label: t("experiments.whisper.figures.open"),
                value: shown.open_db,
                digits: 1,
                unit: "dB",
              },
              { key: "aim", label: t("experiments.whisper.figures.aim"), value: shown.aim_db, digits: 1, unit: "dB" },
              {
                key: "caught",
                label: t("experiments.whisper.figures.caught"),
                value: shown.caught * 100,
                digits: 0,
                unit: "%",
              },
            ]}
          />
          <Figures
            title={t("experiments.whisper.figures.losses")}
            tiles={[
              {
                key: "point",
                label: t("experiments.whisper.figures.loss_point", {
                  point: formatNumber(shown.point_efficiency, 2, locale),
                  ideal: formatNumber(d.efficiency, 2, locale),
                }),
                value: 20 * Math.log10(shown.point_efficiency / d.efficiency),
                digits: 1,
                unit: "dB",
              },
              {
                key: "ear",
                label: t("experiments.whisper.figures.loss_ear"),
                value: shown.ear_db,
                digits: 1,
                unit: "dB",
              },
              {
                key: "air",
                label: t("experiments.whisper.figures.loss_air"),
                value: -shown.air_db,
                digits: 1,
                unit: "dB",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">
          {t("experiments.whisper.play.verdict", {
            whisper: db(whisper.real_with_db),
            whisper_ideal: db(whisper.with_db),
            hum: db(hum.real_with_db),
            hum_ideal: db(hum.with_db),
            quieter: formatNumber(SOUNDS.hum[1] - SOUNDS.whisper[1], 0, locale),
            gain_whisper: db(whisper.gain_db),
            gain_hum: db(hum.gain_db),
          })}
        </p>
      </HeldAnswer>
    </WidgetCard>
  );
}

function WhisperBuild({ dishes: d, onDishes }: { dishes: Dishes; onDishes: (next: Dishes) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.whisper.change.${key}`);
  const [hz] = sound("whisper");
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("diameter")}
          unit="m"
          value={d.diameter_m}
          min={0.3}
          max={4}
          step={0.05}
          digits={2}
          hint={c("diameter_hint")}
          onChange={(v) => onDishes({ ...d, diameter_m: Math.min(4, Math.max(0.3, v)) })}
        />
        <SliderField
          label={c("depth")}
          unit="cm"
          value={d.depth_m * 100}
          min={(d.diameter_m / 16) * 100}
          max={(d.diameter_m / 4) * 100}
          step={0.5}
          digits={1}
          hint={c("depth_hint")}
          onChange={(v) => onDishes({ ...d, depth_m: v / 100 })}
        />
        <SliderField
          label={c("efficiency")}
          unit=""
          value={d.efficiency}
          min={0.1}
          max={1}
          step={0.01}
          digits={2}
          marks={[0.55, 0.7]}
          hint={c("efficiency_hint")}
          onChange={(v) => onDishes({ ...d, efficiency: Math.min(1, Math.max(0.1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "focal", label: c("focal"), value: focalM(d) * 100, digits: 1, unit: "cm" },
          { key: "gain", label: c("gain"), value: 10 * Math.log10(gain(d, hz)), digits: 1, unit: "dB" },
          { key: "point", label: c("point"), value: pointEfficiency(d), digits: 2 },
          {
            key: "real_gain",
            label: c("real_gain"),
            value: 10 * Math.log10(Math.max(1, heardGain(d, hz))),
            digits: 1,
            unit: "dB",
          },
          { key: "rayleigh", label: c("rayleigh"), value: rayleighM(d, hz), digits: 1, unit: "m" },
          { key: "far", label: c("far"), value: farFieldM(d, hz), digits: 1, unit: "m" },
        ]}
      />
    </WidgetCard>
  );
}

function WhisperModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.whisper.model.${key}`);
  const s = (key: string) => t(`experiments.whisper.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`x = \frac{y^2}{4f}, \qquad f = \frac{D^2}{16\,s}`}
        reads={m("focus")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "D", meaning: s("d_dish"), unit: "m" },
          { tex: "s", meaning: s("s"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\vec u\,' = \vec u - 2\,(\vec u\cdot\vec n)\,\vec n`}
        reads={m("reflection")}
        symbols={[
          { tex: String.raw`\vec u`, meaning: s("u"), unit: "1" },
          { tex: String.raw`\vec u\,'`, meaning: s("u_out"), unit: "1" },
          { tex: String.raw`\vec n`, meaning: s("n"), unit: "1" },
        ]}
      />
      <p>{m("waves")}</p>
      <Equation
        tex={String.raw`G = e\left(\frac{\pi D}{\lambda}\right)^2, \qquad \lambda = \frac{c}{\nu}`}
        reads={m("gain")}
        symbols={[
          { tex: "G", meaning: s("g"), unit: "1" },
          { tex: "e", meaning: s("e"), unit: "1" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\nu`, meaning: s("nu"), unit: "Hz" },
        ]}
      />
      <p>{m("gain_numbers")}</p>
      <Equation
        tex={String.raw`\frac{P_r}{P_t} = G_t\,G_r\left(\frac{\lambda}{4\pi d}\right)^2, \qquad \Delta L = 10\,\log_{10}\left(G_t\,G_r\right)`}
        reads={m("friis")}
        symbols={[
          { tex: String.raw`P_r/P_t`, meaning: s("share"), unit: "1" },
          { tex: "G_t, G_r", meaning: s("g_tr"), unit: "1" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: String.raw`\Delta L`, meaning: s("delta_l"), unit: "dB" },
        ]}
      />
      <p>{m("level_numbers")}</p>
      <Equation
        tex={String.raw`\Delta L \le 20\,\log_{10}\frac{e\,4\pi d}{\lambda} \quad \text{for} \quad d < \frac{A}{\lambda} = \frac{\pi D^2}{4\,\lambda}`}
        reads={m("near")}
        symbols={[
          { tex: "A", meaning: s("a"), unit: "m²" },
          { tex: String.raw`A/\lambda`, meaning: s("rayleigh"), unit: "m" },
        ]}
      />
      <p>{m("near_numbers")}</p>
      <Equation
        tex={String.raw`L(d) = L_1 - 20\,\log_{10}\frac{d}{1\ \text{m}}`}
        reads={m("open")}
        symbols={[
          { tex: "L(d)", meaning: s("l_d"), unit: "dB" },
          { tex: "L_1", meaning: s("l_1"), unit: "dB" },
        ]}
      />
      <p>{m("real")}</p>
      <Equation
        tex={String.raw`e_P = \frac{\ln^2(1 + U)}{U}, \qquad U = \left(\frac{D}{4f}\right)^2`}
        reads={m("point")}
        symbols={[
          { tex: "e_P", meaning: s("e_p"), unit: "1" },
          { tex: "U", meaning: s("u_ratio"), unit: "1" },
        ]}
      />
      <Equation
        tex={String.raw`L_{\text{real}} = L(d) - \alpha\,d + 10\,\log_{10}\Big[\max\big(1,\ \eta\,e_P\,G_0\big)\cdot\max\big(1,\ \eta_O\,e_P\,G_0\big)\Big], \qquad G_0 = \left(\frac{\pi D}{\lambda}\right)^2`}
        reads={m("real_level")}
        symbols={[
          { tex: String.raw`L_{\text{real}}`, meaning: s("l_real"), unit: "dB" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "dB/m" },
          { tex: String.raw`\eta`, meaning: s("eta_mouth"), unit: "1" },
          { tex: String.raw`\eta_O`, meaning: s("eta_ear"), unit: "1" },
          { tex: "G_0", meaning: s("g0"), unit: "1" },
        ]}
      />
      <p>{m("real_numbers")}</p>
      <p>{m("practice")}</p>
    </>
  );
}

function WhisperComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.whisper.computed.${key}`);
  const s = (key: string) => t(`experiments.whisper.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("rays")}</p>
      <p>{c("aim")}</p>
      <Equation
        tex={String.raw`\eta = \frac{\left|\sum_Q w_Q\,e^{\,i k \Delta_Q}\right|^2}{\left(\sum_Q w_Q\right)^2}, \qquad \Delta_Q = |MQ| - x_Q - 2f, \qquad k = \frac{2\pi}{\lambda}`}
        reads={c("aim_reads")}
        symbols={[
          { tex: String.raw`\eta`, meaning: s("eta"), unit: "1" },
          { tex: "Q", meaning: s("q") },
          { tex: "w_Q", meaning: s("w"), unit: "m" },
          { tex: String.raw`\Delta_Q`, meaning: s("delta"), unit: "m" },
          { tex: "|MQ|", meaning: s("mq"), unit: "m" },
          { tex: "x_Q", meaning: s("x_q"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
        ]}
      />
      <p>{c("spot")}</p>
      <p>{c("drawing")}</p>
      <p>{c("sound")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The dishes' lift over the open air by pitch, at the distance set; and the
 *  level at the far ear as the mouth moves aside, for each sound. */
function WhisperTrick({ dishes: d }: { dishes: Dishes }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { diameter_m: diameter, depth_m: depth, efficiency, distance_m: distance } = d;
  const pitches = useMemo(() => {
    const dishes = { diameter_m: diameter, depth_m: depth, efficiency, distance_m: distance };
    const step = Math.log10(SWEEP.high / SWEEP.low) / (SWEEP.points - 1);
    return Array.from({ length: SWEEP.points }, (_, k) => {
      const hz = SWEEP.low * 10 ** (k * step);
      const g = Math.max(1, gain(dishes, hz));
      return {
        x: Math.log10(hz),
        real: 10 * Math.log10(realLift(dishes, hz, FOCUS)),
        lift: 10 * Math.log10(lift(dishes, hz, FOCUS)),
        friis: 10 * Math.log10(g * g),
      };
    });
  }, [diameter, depth, efficiency, distance]);
  const offsets = useMemo(() => {
    const dishes = { diameter_m: diameter, depth_m: depth, efficiency, distance_m: distance };
    const reach = reachM(dishes);
    return Array.from({ length: OFFSETS }, (_, k) => {
      const aside = -reach + (2 * reach * k) / (OFFSETS - 1);
      const row: Record<string, number> = { aside: aside * 100 };
      const mouth = { forward_m: 0, aside_m: aside };
      for (const n of NAMES) {
        const [hz, level] = SOUNDS[n];
        row[n] = openDb(level, distance) - airDbPerM(hz) * distance + 10 * Math.log10(realLift(dishes, hz, mouth));
      }
      const [hz, level] = SOUNDS.whisper;
      row.whisper_ideal = openDb(level, distance) + 10 * Math.log10(lift(dishes, hz, mouth));
      return row;
    });
  }, [diameter, depth, efficiency, distance]);
  const markers = NAMES.map((n) => {
    const hz = SOUNDS[n][0];
    return {
      x: Math.log10(hz),
      y: 10 * Math.log10(realLift(d, hz, FOCUS)),
      label: t(`experiments.whisper.play.sounds.${n}`),
    };
  });
  const liftSeries = [
    { key: "real", label: t("experiments.whisper.chart.real"), color: hue(RAY_HUE) },
    { key: "lift", label: t("experiments.whisper.chart.ideal"), color: hue(IDEAL_HUE) },
    { key: "friis", label: t("experiments.whisper.chart.friis"), color: hue(BAND_HUE), dashed: true },
  ];
  const soundSeries = [
    ...NAMES.map((n) => ({
      key: n,
      label: t(`experiments.whisper.play.sounds.${n}`),
      color: hue(SOUND_HUES[n]),
    })),
    {
      key: "whisper_ideal",
      label: t("experiments.whisper.chart.whisper_ideal"),
      color: hue(SOUND_HUES.whisper),
      dashed: true,
    },
  ];
  return (
    <>
      <p>{t("experiments.whisper.sweet.trick")}</p>
      <p>{t("experiments.whisper.sweet.numbers")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={pitches}
          series={liftSeries}
          axes={[
            {
              id: "y",
              title: `${t("experiments.whisper.chart.lift")} (dB)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={logX({ key: "x", title: `${t("experiments.whisper.chart.pitch")} (Hz)`, locale })}
          markers={markers}
        />
        <StaticLegend entries={seriesLegendEntries(liftSeries)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.whisper.chart.caption", { distance: formatNumber(distance, 0, locale) })}
        </figcaption>
      </figure>
      <p>{t("experiments.whisper.sweet.spot")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={offsets}
          series={soundSeries}
          axes={[
            {
              id: "y",
              title: `${t("experiments.whisper.chart.level")} (dB)`,
              format: (v) => formatNumber(v, 0, locale),
            },
          ]}
          x={{
            key: "aside",
            title: `${t("experiments.whisper.chart.aside")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
        />
        <StaticLegend entries={seriesLegendEntries(soundSeries)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.whisper.chart.aside_caption")}
        </figcaption>
      </figure>
    </>
  );
}
