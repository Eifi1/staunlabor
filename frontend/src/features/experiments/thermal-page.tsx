import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, Switch, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { lerpHex } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { ThermalSceneRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CUP_NAMES,
  apparentC,
  bandShare,
  exitanceWM2,
  kelvin,
  peakM,
  spectralRadiance,
  type CupName,
} from "./simulate/thermal";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Scene = ThermalSceneRequest;
/** What a tap reads: one of the cups, or the hand. */
type Target = CupName | "hand";
const TARGETS: readonly Target[] = [...CUP_NAMES, "hand"];

/** The sliders' ranges, °C: water from ice-cold to nearly boiling, a room from
 *  cool to hot. The engine allows 0–100 and 0–40. */
const WATER = { min: 0, max: 95 } as const;
const ROOM = { min: 10, max: 35 } as const;

/**
 * The false colours: matplotlib's "inferno", eleven stops of it, straight
 * between them. Its lightness climbs evenly from dark to bright, so the order
 * of the temperatures reads in grey too, and so for a reader who tells red
 * from green poorly; its hues run black, purple, red, orange, yellow, close to
 * the "iron" scale many heat cameras show. The picture brings its own ground
 * (the room's colour), so it reads the same on a light page and a dark one.
 */
const INFERNO = [
  "#000004",
  "#160b39",
  "#420a68",
  "#6a176e",
  "#932667",
  "#bc3754",
  "#dd513a",
  "#f37819",
  "#fca50a",
  "#f6d746",
  "#fcffa4",
] as const;
/** The scale starts a little above its black, so the coldest thing in the
 *  picture still has a colour of its own. */
const SCALE_FROM = 0.06;

function inferno(u: number): string {
  const at = Math.min(1, Math.max(0, u)) * (INFERNO.length - 1);
  const k = Math.min(INFERNO.length - 2, Math.floor(at));
  return lerpHex(INFERNO[k], INFERNO[k + 1], at - k);
}

/** The picture's range, °C, as a camera picks it: from the coldest to the
 *  warmest thing in it, out to whole steps of 5 °C, and 10 °C at the least. */
interface Range {
  lo: number;
  hi: number;
}

function heat(c: number, range: Range): string {
  return inferno(SCALE_FROM + ((1 - SCALE_FROM) * (c - range.lo)) / (range.hi - range.lo));
}

/** Everything on the table as the camera shows it, °C. */
interface Seen {
  cups: Record<CupName, { apparent: number; mirror: number; emissivity: number }>;
  surface: number;
  hand: number;
  room: number;
}

function look(scene: Scene): Seen {
  const cups = Object.fromEntries(
    CUP_NAMES.map((name) => {
      const e = scene.cups[name].emissivity;
      return [
        name,
        {
          emissivity: e,
          apparent: apparentC(scene, e, scene.water_c),
          mirror: apparentC(scene, e, scene.water_c, "hand"),
        },
      ];
    }),
  ) as Seen["cups"];
  return {
    cups,
    surface: apparentC(scene, scene.water, scene.water_c),
    hand: apparentC(scene, scene.skin, scene.hand_c),
    room: scene.room_c,
  };
}

function rangeOf(seen: Seen): Range {
  const all = [
    seen.room,
    seen.hand,
    seen.surface,
    ...CUP_NAMES.flatMap((n) => [seen.cups[n].apparent, seen.cups[n].mirror]),
  ];
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.max(lo + 10, Math.ceil(Math.max(...all) / 5) * 5);
  return { lo, hi };
}

/** The scale's ticks: every 5, 10 or 20 °C, as the range is wide. */
function ticksOf(range: Range): number[] {
  const span = range.hi - range.lo;
  const step = span <= 30 ? 5 : span <= 60 ? 10 : 20;
  const out: number[] = [];
  for (let v = Math.ceil(range.lo / step) * step; v <= range.hi + 1e-9; v += step) out.push(v);
  return out;
}

/**
 * The heat picture (`experiments.thermal`): four cups of the same hot water
 * and a hand, as the eye sees them and as a heat camera does, from the
 * browser port (`simulate/thermal.ts`, held to the engine by
 * `simulate.test.ts`). No route: the scene and its cups come with the defaults.
 */
export function ThermalPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.thermal;
  const [built, setBuilt] = useState<Scene | null>(null);
  const scene = built ?? data ?? null;
  const [target, setTarget] = useState<Target>("metal");
  return (
    <ExhibitFrame
      exhibit="thermal"
      atTheExhibit={
        <>
          <p>{t("experiments.thermal.at.table")}</p>
          <p>{t("experiments.thermal.at.screen")}</p>
        </>
      }
      whatHappens={<ThermalModel />}
      computed={<ThermalComputed />}
      sweetSpot={scene ? <ThermalTrick scene={scene} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !scene ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ThermalPlay scene={scene} onScene={setBuilt} target={target} onTarget={setTarget} />
          <ThermalCurves scene={scene} target={target} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The preview: the camera's picture, the hand moving from cup to cup. */
export function ThermalPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.thermal;
  return data ? <ThermalPlay scene={data} target="metal" preview paused={paused} /> : <PreviewPending />;
}

/** The table, in the pictures' units: four cups standing on it, the hand
 *  held up beside the one being read. */
const VIEW = { w: 500, h: 260, table: 200 } as const;
const CUP_X: Record<CupName, number> = { black: 70, metal: 180, white: 290, glass: 400 };
const MUG = { w: 64, h: 84 } as const;
const GLASS_SHAPE = { top: 62, bottom: 50, h: 92 } as const;
/** The hand stands this far right of the cup it is held beside. */
const HAND_OFFSET = 56;
/** Where in a cup the hand's picture is mirrored: right of its middle, at the hand's height. */
const MIRROR = { dx: 15, y: 152, rx: 6, ry: 14 } as const;
/** Where the hand's fingertips end, at the top. */
const HAND_TOP = 124;
/** The preview's hand moves on to the next cup after this long, s. */
const PREVIEW_STAY_S = 1.6;

/** The eye's colours, the same in both themes: what the things look like. */
const BLACK_MUG = "#2a2a2c";
const WHITE_MUG = "#f3f2ee";
const WATER_TOP = "#5d8fb3";
const GLASS_FILL = "#cfe8f3";
const GLASS_WATER = "#8cc3e3";
const SKIN = "#e8b796";
const SKIN_LINE = "#9c6a52";
/** The heat picture's ink: white lines and labels, each with a dark edge. */
const EDGE = "#ffffff";
const HALO = "#000000";

function cupTop(name: CupName): number {
  return VIEW.table - (name === "glass" ? GLASS_SHAPE.h : MUG.h);
}

/** A cup's outline: a mug's straight sides, the glass's tapering ones. */
function cupPath(name: CupName): string {
  const x = CUP_X[name];
  const top = cupTop(name);
  if (name === "glass") {
    const [t2, b2] = [GLASS_SHAPE.top / 2, GLASS_SHAPE.bottom / 2];
    return `M ${x - t2} ${top} L ${x - b2} ${VIEW.table} L ${x + b2} ${VIEW.table} L ${x + t2} ${top} Z`;
  }
  const h = MUG.w / 2;
  return `M ${x - h} ${top} L ${x - h} ${VIEW.table - 6} Q ${x - h} ${VIEW.table} ${x - h + 6} ${VIEW.table} L ${x + h - 6} ${VIEW.table} Q ${x + h} ${VIEW.table} ${x + h} ${VIEW.table - 6} L ${x + h} ${top} Z`;
}

/** A mug's handle, on its left: the hand stands on its right. */
function handlePath(name: CupName): string {
  const x = CUP_X[name] - MUG.w / 2;
  const top = cupTop(name) + 16;
  return `M ${x} ${top} C ${x - 24} ${top} ${x - 24} ${top + 44} ${x} ${top + 44} L ${x} ${top + 34} C ${x - 12} ${top + 34} ${x - 12} ${top + 10} ${x} ${top + 10} Z`;
}

/** The hand, held up with its palm to the cups, and its forearm from below the picture. */
function HandShape({
  x,
  fill,
  stroke,
  strokeOpacity = 1,
}: {
  x: number;
  fill: string;
  stroke: string;
  strokeOpacity?: number;
}) {
  const line = { stroke, strokeOpacity, strokeWidth: 1.2 };
  return (
    <g>
      <rect x={x - 10} y={176} width={20} height={VIEW.h - 176 + 4} fill={fill} {...line} />
      {[-11, -5, 1, 7].map((dx, i) => (
        <rect
          key={dx}
          x={x + dx}
          y={HAND_TOP + (i === 0 || i === 3 ? 6 : 0)}
          width={5.5}
          height={32}
          rx={2.75}
          fill={fill}
          {...line}
        />
      ))}
      <rect x={x - 14} y={146} width={28} height={36} rx={9} fill={fill} {...line} />
      <rect
        x={x - 25}
        y={152}
        width={7}
        height={22}
        rx={3.5}
        fill={fill}
        transform={`rotate(-30 ${x - 21} ${163})`}
        {...line}
      />
    </g>
  );
}

function EyeView({
  scene,
  handAt,
  target,
  onTarget,
}: {
  scene: Scene;
  handAt: CupName;
  target: Target;
  onTarget?: (next: Target) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const metal = `${id}-metal`;
  const hx = CUP_X[handAt] + HAND_OFFSET;
  const pick = (name: Target) => (onTarget ? () => onTarget(name) : undefined);
  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      role="img"
      aria-label={t("experiments.thermal.play.eye_view", { water: formatNumber(scene.water_c, 0, locale) })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <linearGradient id={metal} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7d868e" />
          <stop offset="0.35" stopColor="#e6eaed" />
          <stop offset="0.6" stopColor="#a8b0b7" />
          <stop offset="1" stopColor="#6f7880" />
        </linearGradient>
      </defs>
      <rect x={0} y={VIEW.table} width={VIEW.w} height={VIEW.h - VIEW.table} fill="currentColor" opacity={0.15} />
      {CUP_NAMES.map((name) => {
        const x = CUP_X[name];
        const top = cupTop(name);
        const fill =
          name === "black"
            ? BLACK_MUG
            : name === "white"
              ? WHITE_MUG
              : name === "metal"
                ? `url(#${metal})`
                : GLASS_FILL;
        return (
          <g key={name} className={onTarget ? "cursor-pointer" : undefined} onClick={pick(name)}>
            {name !== "glass" && <path d={handlePath(name)} fill={fill} stroke="currentColor" strokeWidth={1.2} />}
            {name === "glass" && (
              <path
                d={`M ${x - 28.4} ${top + 16} L ${x - GLASS_SHAPE.bottom / 2} ${VIEW.table} L ${x + GLASS_SHAPE.bottom / 2} ${VIEW.table} L ${x + 28.4} ${top + 16} Z`}
                fill={GLASS_WATER}
                fillOpacity={0.7}
              />
            )}
            <path
              d={cupPath(name)}
              fill={fill}
              fillOpacity={name === "glass" ? 0.35 : 1}
              stroke="currentColor"
              strokeWidth={name === target ? 2.4 : 1.2}
            />
            <ellipse
              cx={x}
              cy={top + (name === "glass" ? 16 : 7)}
              rx={(name === "glass" ? 28.4 : MUG.w / 2) - 3}
              ry={4}
              fill={WATER_TOP}
              fillOpacity={name === "glass" ? 0.8 : 1}
            />
            <ellipse
              cx={x}
              cy={top}
              rx={(name === "glass" ? GLASS_SHAPE.top : MUG.w) / 2}
              ry={5}
              fill="none"
              stroke="currentColor"
            />
            {/* Polished steel is a mirror for the eye too. */}
            {name === "metal" && handAt === "metal" && (
              <ellipse cx={x + MIRROR.dx} cy={MIRROR.y} rx={MIRROR.rx} ry={MIRROR.ry} fill={SKIN} fillOpacity={0.6} />
            )}
          </g>
        );
      })}
      <g className={onTarget ? "cursor-pointer" : undefined} onClick={pick("hand")}>
        <HandShape x={hx} fill={SKIN} stroke={target === "hand" ? "currentColor" : SKIN_LINE} />
      </g>
    </svg>
  );
}

function HeatView({
  seen,
  range,
  handAt,
  target,
  on,
  onTarget,
  onCamera,
}: {
  seen: Seen;
  range: Range;
  handAt: CupName;
  target: Target;
  on: boolean;
  onTarget?: (next: Target) => void;
  onCamera?: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const scale = `${id}-scale`;
  const c = (v: number) => formatNumber(v, 1, locale);
  if (!on) {
    return (
      <svg
        viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={t("experiments.thermal.play.off_view")}
        className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onCamera ? "cursor-pointer" : ""}`}
        onClick={onCamera}
      >
        <rect width={VIEW.w} height={VIEW.h} fill="#111114" />
        <text x={VIEW.w / 2} y={VIEW.h / 2} textAnchor="middle" fontSize={18} fill="#d8d8de">
          {t("experiments.thermal.play.off")}
        </text>
      </svg>
    );
  }
  const hx = CUP_X[handAt] + HAND_OFFSET;
  const pick = (name: Target) => (onTarget ? () => onTarget(name) : undefined);
  const edge = { stroke: EDGE, strokeOpacity: 0.4, strokeWidth: 1 };
  const label = {
    fill: EDGE,
    stroke: HALO,
    strokeWidth: 3,
    paintOrder: "stroke" as const,
    strokeLinejoin: "round" as const,
  };
  const reading = target === "hand" ? seen.hand : seen.cups[target].apparent;
  // The spot meter on the left of a cup, away from the hand's patch; its
  // reading above the cup or the hand, where nothing else is drawn.
  const spot: [number, number] = target === "hand" ? [hx, 165] : [CUP_X[target] - 10, VIEW.table - 30];
  const readAt: [number, number] = target === "hand" ? [hx, HAND_TOP - 10] : [CUP_X[target], cupTop(target) - 12];
  // The scale along the picture's top: the hand's arm comes up from its foot.
  const bar = { x: 70, y: 14, w: 360, h: 9 };
  const at = (v: number) => bar.x + (bar.w * (v - range.lo)) / (range.hi - range.lo);
  return (
    <svg
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      role="img"
      aria-label={t("experiments.thermal.play.heat_view", {
        black: c(seen.cups.black.apparent),
        metal: c(seen.cups.metal.apparent),
        white: c(seen.cups.white.apparent),
        glass: c(seen.cups.glass.apparent),
        hand: c(seen.hand),
        room: c(seen.room),
      })}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      <defs>
        <linearGradient id={scale} x1="0" x2="1" y1="0" y2="0">
          {Array.from({ length: 21 }, (_, k) => (
            <stop key={k} offset={k / 20} stopColor={heat(range.lo + ((range.hi - range.lo) * k) / 20, range)} />
          ))}
        </linearGradient>
      </defs>
      {/* The room, and the table in it: all at the room's temperature, one colour. */}
      <rect width={VIEW.w} height={VIEW.h} fill={heat(seen.room, range)} />
      <line x1={0} x2={VIEW.w} y1={VIEW.table} y2={VIEW.table} {...edge} />
      {CUP_NAMES.map((name) => {
        const x = CUP_X[name];
        const top = cupTop(name);
        const cup = seen.cups[name];
        return (
          <g key={name} className={onTarget ? "cursor-pointer" : undefined} onClick={pick(name)}>
            {name !== "glass" && <path d={handlePath(name)} fill={heat(cup.apparent, range)} {...edge} />}
            <path d={cupPath(name)} fill={heat(cup.apparent, range)} {...edge} />
            {/* The water's surface in the cup's mouth, which the camera sees from a little above. */}
            <ellipse
              cx={x}
              cy={top + (name === "glass" ? 4 : 5)}
              rx={(name === "glass" ? GLASS_SHAPE.top : MUG.w) / 2 - 3}
              ry={4}
              fill={heat(seen.surface, range)}
            />
            {handAt === name && (
              <ellipse cx={x + MIRROR.dx} cy={MIRROR.y} rx={MIRROR.rx} ry={MIRROR.ry} fill={heat(cup.mirror, range)} />
            )}
          </g>
        );
      })}
      <g className={onTarget ? "cursor-pointer" : undefined} onClick={pick("hand")}>
        <HandShape x={hx} fill={heat(seen.hand, range)} stroke={EDGE} strokeOpacity={0.4} />
      </g>
      {/* The spot meter, as a camera marks where it reads. */}
      <g stroke={EDGE} strokeWidth={1.5} pointerEvents="none">
        <circle cx={spot[0]} cy={spot[1]} r={5} fill="none" />
        <line x1={spot[0] - 10} x2={spot[0] - 6} y1={spot[1]} y2={spot[1]} />
        <line x1={spot[0] + 6} x2={spot[0] + 10} y1={spot[1]} y2={spot[1]} />
        <line x1={spot[0]} x2={spot[0]} y1={spot[1] - 10} y2={spot[1] - 6} />
        <line x1={spot[0]} x2={spot[0]} y1={spot[1] + 6} y2={spot[1] + 10} />
      </g>
      <text
        x={Math.min(VIEW.w - 40, Math.max(40, readAt[0]))}
        y={readAt[1]}
        fontSize={16}
        fontWeight={600}
        textAnchor="middle"
        pointerEvents="none"
        {...label}
      >
        {`${c(reading)} °C`}
      </text>
      {/* The scale, as a camera shows it along its picture. */}
      <rect
        x={bar.x}
        y={bar.y}
        width={bar.w}
        height={bar.h}
        fill={`url(#${scale})`}
        stroke={EDGE}
        strokeOpacity={0.6}
      />
      {ticksOf(range).map((v) => (
        <g key={v} pointerEvents="none">
          <line x1={at(v)} x2={at(v)} y1={bar.y + bar.h} y2={bar.y + bar.h + 4} stroke={EDGE} />
          <text x={at(v)} y={bar.y + bar.h + 17} fontSize={14} textAnchor="middle" {...label}>
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <text x={bar.x + bar.w + 10} y={bar.y + bar.h + 2} fontSize={14} {...label}>
        °C
      </text>
    </svg>
  );
}

function ThermalPlay({
  scene,
  onScene,
  target,
  onTarget,
  preview = false,
  paused = false,
}: {
  scene: Scene;
  onScene?: (next: Scene) => void;
  target: Target;
  onTarget?: (next: Target) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [camera, setCamera] = useState(false);
  const [handAt, setHandAt] = useState<CupName>(target === "hand" ? "metal" : target);
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && !paused, (dt) => setClock((s) => s + dt));
  const seen = useMemo(() => look(scene), [scene]);
  const range = rangeOf(seen);
  const choose = (next: Target) => {
    if (next !== "hand") setHandAt(next);
    onTarget?.(next);
  };
  // A check case's "Set it up": the cup, the water and the room, the camera on;
  // the cases about a body as warm as skin read the hand.
  useCheckSetting("thermal", (setting) => {
    if (preview) return false;
    const cup = setting.cup;
    if (typeof cup === "string" && (CUP_NAMES as readonly string[]).includes(cup)) choose(cup as CupName);
    else if ("hand_c" in setting) choose("hand");
    onScene?.({
      ...scene,
      water_c: settingNumber(setting, "water_c", scene.water_c),
      room_c: settingNumber(setting, "room_c", scene.room_c),
    });
    setCamera(true);
    return true;
  });
  if (preview) {
    const at = CUP_NAMES[Math.floor(clock / PREVIEW_STAY_S) % CUP_NAMES.length];
    return <HeatView seen={seen} range={range} handAt={at} target={at} on />;
  }

  const c = (v: number) => formatNumber(v, 1, locale);
  const cup = target === "hand" ? null : seen.cups[target];
  const status = !camera
    ? t("experiments.thermal.play.guess")
    : cup
      ? t("experiments.thermal.play.status_cup", {
          cup: t(`experiments.thermal.in_text.${target}`),
          true: formatNumber(scene.water_c, 0, locale),
          seen: c(cup.apparent),
          mirror: c(cup.mirror),
        })
      : t("experiments.thermal.play.status_hand", { true: formatNumber(scene.hand_c, 0, locale), seen: c(seen.hand) });
  const tiles: Tile[] = [
    {
      key: "emissivity",
      label: t("experiments.thermal.figures.emissivity"),
      value: cup ? cup.emissivity : scene.skin,
      // Polished steel's 0.075 needs its third digit; paint's 0.90 does not.
      digits: (cup ? cup.emissivity : scene.skin) < 0.1 ? 3 : 2,
    },
    {
      key: "true",
      label: t("experiments.thermal.figures.true"),
      value: cup ? scene.water_c : scene.hand_c,
      digits: 0,
      unit: "°C",
    },
    {
      key: "seen",
      label: t("experiments.thermal.figures.seen"),
      value: cup ? cup.apparent : seen.hand,
      digits: 1,
      unit: "°C",
      held: !camera,
    },
    ...(cup
      ? [
          {
            key: "mirror",
            label: t("experiments.thermal.figures.mirror"),
            value: cup.mirror,
            digits: 1,
            unit: "°C",
            held: !camera,
          },
        ]
      : []),
  ];
  return (
    <WidgetCard title={t("experiments.thermal.play.title")} hint={t("experiments.thermal.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
            <figure className="space-y-1">
              <HeatView
                seen={seen}
                range={range}
                handAt={handAt}
                target={target}
                on={camera}
                onTarget={choose}
                onCamera={() => setCamera(true)}
              />
              <figcaption className="text-center text-caption text-muted">
                {t(camera ? "experiments.thermal.play.caption_heat" : "experiments.thermal.play.caption_off", {
                  room: formatNumber(scene.room_c, 0, locale),
                })}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <EyeView scene={scene} handAt={handAt} target={target} onTarget={choose} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.thermal.play.caption_eye")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Switch
            label={t("experiments.thermal.play.camera")}
            description={t("experiments.thermal.play.camera_hint")}
            checked={camera}
            onCheckedChange={setCamera}
          />
          <ToggleGroup
            label={t("experiments.thermal.play.target")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={target}
            onChange={(v: string) => choose(v as Target)}
            options={TARGETS.map((n) => ({ value: n, label: t(`experiments.thermal.objects.${n}`) }))}
          />
          <SliderField
            label={t("experiments.thermal.play.water")}
            unit="°C"
            value={scene.water_c}
            min={WATER.min}
            max={WATER.max}
            step={1}
            digits={0}
            hint={t("experiments.thermal.play.water_hint")}
            onChange={(v) => onScene?.({ ...scene, water_c: Math.min(WATER.max, Math.max(WATER.min, v)) })}
          />
          <SliderField
            label={t("experiments.thermal.play.room")}
            unit="°C"
            value={scene.room_c}
            min={ROOM.min}
            max={ROOM.max}
            step={1}
            digits={0}
            hint={t("experiments.thermal.play.room_hint")}
            onChange={(v) => onScene?.({ ...scene, room_c: Math.min(ROOM.max, Math.max(ROOM.min, v)) })}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Planck's curves: from 2 to 30 µm, every tenth of a micrometre. */
const CURVE = { from: 2, to: 30, step: 0.1 } as const;
const WATER_HUE = 4;
const ROOM_HUE = 0;
const SENT_HUE = 2;
const BAND_HUE = 6;

/** Planck's law per micrometre of wavelength, W/(m²·sr·µm). */
const perUm = (wavelengthUm: number, tK: number) => spectralRadiance(wavelengthUm * 1e-6, tK) * 1e-6;

function ThermalCurves({ scene, target }: { scene: Scene; target: Target }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = [scene.band.low_m * 1e6, scene.band.high_m * 1e6];
  const e = target === "hand" ? scene.skin : scene.cups[target].emissivity;
  const own = kelvin(target === "hand" ? scene.hand_c : scene.water_c);
  const water = kelvin(scene.water_c);
  const room = kelvin(scene.room_c);
  const hand = kelvin(scene.hand_c);
  const rows = useMemo(
    () =>
      Array.from({ length: Math.round((CURVE.to - CURVE.from) / CURVE.step) + 1 }, (_, k) => {
        const um = CURVE.from + k * CURVE.step;
        const inBand = um >= low - 1e-9 && um <= high + 1e-9;
        return {
          um,
          water: perUm(um, water),
          room: perUm(um, room),
          sent: e * perUm(um, own) + (1 - e) * perUm(um, room),
          ...(inBand ? { band: perUm(um, water) } : {}),
        };
      }),
    [low, high, water, room, own, e],
  );
  const series = [
    {
      key: "water",
      label: t("experiments.thermal.curves.black_body", { t: formatNumber(scene.water_c, 0, locale) }),
      color: hue(WATER_HUE),
    },
    { key: "sent", label: t(`experiments.thermal.curves.sent.${target}`), color: hue(SENT_HUE), dash: 1 },
    {
      key: "room",
      label: t("experiments.thermal.curves.black_body", { t: formatNumber(scene.room_c, 0, locale) }),
      color: hue(ROOM_HUE),
    },
    { key: "band", label: t("experiments.thermal.curves.band"), color: hue(BAND_HUE), type: "area" as const },
  ];
  const tiles: Tile[] = [
    {
      key: "water_peak",
      label: t("experiments.thermal.figures.water_peak"),
      value: peakM(water) * 1e6,
      digits: 1,
      unit: "µm",
    },
    {
      key: "hand_peak",
      label: t("experiments.thermal.figures.hand_peak"),
      value: peakM(hand) * 1e6,
      digits: 2,
      unit: "µm",
    },
    {
      key: "room_peak",
      label: t("experiments.thermal.figures.room_peak"),
      value: peakM(room) * 1e6,
      digits: 1,
      unit: "µm",
    },
    {
      key: "share",
      label: t("experiments.thermal.figures.hand_share"),
      value: 100 * bandShare(hand, scene.band),
      digits: 0,
      unit: "%",
    },
    {
      key: "black",
      label: t("experiments.thermal.figures.black_exitance"),
      value: exitanceWM2(hand),
      digits: 0,
      unit: "W/m²",
    },
    {
      key: "skin",
      label: t("experiments.thermal.figures.skin_exitance"),
      value: exitanceWM2(hand, scene.skin),
      digits: 0,
      unit: "W/m²",
    },
  ];
  return (
    <WidgetCard title={t("experiments.thermal.curves.title")} hint={t("experiments.thermal.curves.hint")}>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.thermal.curves.radiance")} (W/(m²·sr·µm))`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "um",
          title: `${t("experiments.thermal.curves.wavelength")} (µm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[
          { axis: "x", value: low, label: `${formatNumber(low, 0, locale)} µm` },
          { axis: "x", value: high, label: `${formatNumber(high, 0, locale)} µm` },
        ]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

function ThermalModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.thermal.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.thermal.model.intro")}</p>
      <Equation
        tex={String.raw`B_\lambda(T) = \frac{2\,h\,c^2}{\lambda^5}\,\frac{1}{e^{h c/(\lambda k T)} - 1}`}
        reads={t("experiments.thermal.model.planck")}
        symbols={[
          { tex: String.raw`B_\lambda`, meaning: s("b_lambda"), unit: "W/(m²·sr·m)" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "m" },
          { tex: "T", meaning: s("t"), unit: "K" },
          { tex: "h", meaning: s("h"), unit: "J·s" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "k", meaning: s("k"), unit: "J/K" },
        ]}
      />
      <Equation
        tex={String.raw`M = \varepsilon\,\sigma\,T^4, \qquad \sigma = \frac{2\pi^5 k^4}{15\,c^2 h^3}`}
        reads={t("experiments.thermal.model.stefan")}
        symbols={[
          { tex: "M", meaning: s("m"), unit: "W/m²" },
          { tex: String.raw`\varepsilon`, meaning: s("epsilon") },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "W/(m²·K⁴)" },
        ]}
      />
      <Equation
        tex={String.raw`\lambda_\text{max} = \frac{b}{T}, \qquad b = 2898\ \mu\text{m·K}`}
        reads={t("experiments.thermal.model.wien")}
        symbols={[
          { tex: String.raw`\lambda_\text{max}`, meaning: s("lambda_max"), unit: "µm" },
          { tex: "b", meaning: s("b"), unit: "µm·K" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} L = \varepsilon\,L_B(T) + (1 - \varepsilon)\,L_U \\ L_B(T) = \int_{8\,\mu\text{m}}^{14\,\mu\text{m}} B_\lambda(T)\,d\lambda \end{gathered}`}
        reads={t("experiments.thermal.model.camera")}
        symbols={[
          { tex: "L", meaning: s("l"), unit: "W/(m²·sr)" },
          { tex: "L_B", meaning: s("l_b"), unit: "W/(m²·sr)" },
          { tex: "L_U", meaning: s("l_u"), unit: "W/(m²·sr)" },
        ]}
      />
      <Equation
        tex={String.raw`L_B(T_S) = L`}
        reads={t("experiments.thermal.model.apparent")}
        symbols={[{ tex: "T_S", meaning: s("t_s"), unit: "°C" }]}
      />
    </>
  );
}

/** The trick's chart: what the camera shows of a cup of the page's water against its emissivity. */
const TRICK_STEPS = 50;

function ThermalTrick({ scene }: { scene: Scene }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: TRICK_STEPS + 1 }, (_, k) => {
        const e = k / TRICK_STEPS;
        return { e, room: apparentC(scene, e, scene.water_c), hand: apparentC(scene, e, scene.water_c, "hand") };
      }),
    [scene],
  );
  const series = [
    { key: "room", label: t("experiments.thermal.trick.room"), color: hue(ROOM_HUE) },
    { key: "hand", label: t("experiments.thermal.trick.hand"), color: hue(WATER_HUE), dash: 1 },
  ];
  const mark = (name: CupName, key: string) => {
    const e = scene.cups[name].emissivity;
    return { x: e, y: apparentC(scene, e, scene.water_c), label: t(`experiments.thermal.trick.${key}`) };
  };
  return (
    <>
      <p>{t("experiments.thermal.sweet.light")}</p>
      <p>{t("experiments.thermal.sweet.room")}</p>
      <p className="text-sm text-secondary">
        {t("experiments.thermal.sweet.chart_hint", {
          water: formatNumber(scene.water_c, 0, locale),
          room: formatNumber(scene.room_c, 0, locale),
        })}
      </p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.thermal.trick.seen")} (°C)`,
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "e",
          title: t("experiments.thermal.trick.emissivity"),
          format: (v) => formatNumber(v, 1, locale),
        }}
        markers={[mark("metal", "mark_metal"), mark("black", "mark_paint")]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

function ThermalComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.thermal.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("data")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
