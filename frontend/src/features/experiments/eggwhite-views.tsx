/**
 * The drawings of the page on egg white: `GlassView` (the foam in a glass with a lump on it or the whisk in it, and its bubbles as under a
 * microscope), `StressChart` (what the foam bears over the time of whisking, with the thesis' readings) and `DropsChart` (how high a lump
 * stands over the drops of yolk). Every number drawn is the port's (`simulate/eggwhite.ts`); the bubbles are drawn all alike and in rows.
 * The page (`eggwhite-page.tsx`) holds the state and the play, `eggwhite-sections.tsx` the text below it.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  JAMMED,
  MEASURED_S,
  WHISK_S,
  WHITE_PA,
  WHOLE_PA,
  YOLK_DROPS,
  type Bowl,
  type FoamFigures,
} from "./simulate/eggwhite";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of the model and the protein, of the measured egg white and of the measured whole egg. */
const HUES = { own: 0, white: 1, whole: 2 } as const;
/** What is drawn in its own colour, by day and by night: egg white, snow, yolk's fat, and the words on the snow. */
const EGG = { liquid: "#e8d98c", snow: "#fffdf6", fat: "#e6a100", words: "#33302a" } as const;

/** The first drawing in its own units: a glass 8 cm wide, 20 units to a centimetre, and the microscope's circle. */
const GLASS = { width: 360, height: 250, left: 14, foot: 232, unit: 20, across_cm: 8, tall_cm: 9.6 } as const;
const LUMP = { wide: 44, least_cm: 0.3 } as const;
const SCOPE = { x: 270, y: 112, r: 76, per_um: 0.65 } as const;
const BAR = { left: 194, right: 346, top: 212, height: 10, words: 238 } as const;
/** How round a bubble's corners still are at the driest, as a share of its half width, and at which share of air. */
const CORNER = { least: 0.35, dry: 0.86 } as const;
/** How fast the whisk swings, radians for a second of whisking, and how far. */
const SWING = { rate: 0.05, reach: 16 } as const;

/** A number between 0 and 1 that is always the same for one place of the rows. */
const chance = (row: number, column: number, salt: number) => {
  const v = Math.sin(row * 127.1 + column * 311.7 + salt * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** The places of the rows inside the circle, `apart` from each other. */
function places(apart: number): { x: number; y: number; row: number; column: number }[] {
  const reach = SCOPE.r + apart;
  const down = apart * Math.sqrt(0.75);
  const rows = Math.ceil(reach / down);
  const columns = Math.ceil(reach / apart) + 1;
  const all = [];
  for (let row = -rows; row <= rows; row++) {
    for (let column = -columns; column <= columns; column++) {
      const x = (column + (row % 2 === 0 ? 0 : 0.5)) * apart;
      const y = row * down;
      if (Math.hypot(x, y) < reach) all.push({ x, y, row, column });
    }
  }
  return all;
}

const hexagon = (across: number) =>
  Array.from({ length: 6 }, (_, k) => {
    const turn = ((k + 0.5) * Math.PI) / 3;
    const out = across / Math.cos(Math.PI / 6);
    return `${(out * Math.cos(turn)).toFixed(2)},${(out * Math.sin(turn)).toFixed(2)}`;
  }).join(" ");

/** One bubble with its skin: a circle while there is room, a hexagon with round corners once its neighbours press on it. */
function Bubble({ half, corner, skin }: { half: number; corner: number; skin: string }) {
  if (corner >= half) return <circle r={half - 0.8} fill={EGG.snow} stroke={skin} strokeWidth={1.6} />;
  const points = hexagon(half - corner);
  return (
    <g strokeLinejoin="round">
      <polygon points={points} fill={skin} stroke={skin} strokeWidth={2 * corner} />
      <polygon points={points} fill={EGG.snow} stroke={EGG.snow} strokeWidth={2 * (corner - 1.6)} />
    </g>
  );
}

/** The bubbles that stay, as crowded as the foam's share of air says, and between them the fat. */
function Bubbles({ shown, skin }: { shown: FoamFigures; skin: string }) {
  const air = shown.air_share;
  const radius = Math.max(4, shown.radius_um * SCOPE.per_um);
  const none = air < 1e-9;
  // Rows of circles touch when bubbles do, at an air share of 0.64; beyond it they lose their roundness, not their size.
  const apart = none ? 30 : 2 * radius * (JAMMED / air) ** (air < JAMMED ? 1 / 2 : 1 / 3);
  const half = Math.min(radius, apart / 2 - 0.4);
  const pressed = Math.min(1, Math.max(0, (air - JAMMED) / (CORNER.dry - JAMMED)));
  const corner = half * (1 - pressed * (1 - CORNER.least));
  const all = places(apart);
  return (
    <>
      {!none &&
        all.map(({ x, y, row, column }) => {
          const room = 0.8 * (apart / 2 - half);
          const dx = x + room * (2 * chance(row, column, 1) - 1);
          const dy = y + room * (2 * chance(row, column, 2) - 1);
          return (
            <g key={`${row} ${column}`} transform={`translate(${dx.toFixed(1)},${dy.toFixed(1)})`}>
              <Bubble half={half} corner={corner} skin={skin} />
            </g>
          );
        })}
      {all
        .filter(({ row, column }) => chance(row, column, 3) < shown.lost)
        .map(({ x, y, row, column }) => (
          <circle
            key={`${row} ${column}`}
            cx={(x + apart / 2).toFixed(1)}
            cy={(y + apart * Math.sqrt(1 / 12)).toFixed(1)}
            r={2.6}
            fill={EGG.fat}
          />
        ))}
    </>
  );
}

/** Whose the skins are: the protein's from the left, what the fat could take from the right. */
function SkinBar({ shown, skin }: { shown: FoamFigures; skin: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  if (shown.skin_m2 === 0) return null;
  const wide = BAR.right - BAR.left;
  return (
    <g fontSize={12} className="fill-current">
      <rect x={BAR.left} y={BAR.top} width={wide * (1 - shown.lost)} height={BAR.height} fill={skin} />
      <rect
        x={BAR.right - wide * shown.lost}
        y={BAR.top}
        width={wide * shown.lost}
        height={BAR.height}
        fill={EGG.fat}
      />
      {shown.lost < 1 && (
        <text x={BAR.left} y={BAR.words}>
          {t("experiments.eggwhite.glass.protein")}
        </text>
      )}
      {shown.lost > 0 && (
        <text x={BAR.right} y={BAR.words} textAnchor="end">
          {`${t("experiments.eggwhite.glass.fat")} ${formatNumber(100 * shown.lost, 0, locale)}${NBSP}%`}
        </text>
      )}
    </g>
  );
}

/** The whisk in the foam: its wires and its handle. */
function Whisk({ x, foot }: { x: number; foot: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth={2}>
      {[22, 13, 4].map((wide) => (
        <ellipse key={wide} cx={x} cy={foot - 42} rx={wide} ry={36} />
      ))}
      <line x1={x} x2={x} y1={foot - 78} y2={34} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
}

/** The foam in the glass, true to scale, with the highest lump that stands on it, and its bubbles enlarged. */
export function GlassView({ bowl, whisking = false }: { bowl: Bowl; whisking?: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const shown = figures(bowl);
  const skin = hue(HUES.own);
  const name = (key: string) => t(`experiments.eggwhite.glass.${key}`);
  const { left, foot, unit, across_cm: across, tall_cm: tall } = GLASS;
  const wide = across * unit;
  const middle = left + wide / 2;
  const level = foot - (shown.volume_ml / (Math.PI * (across / 2) ** 2)) * unit;
  const lump = shown.lump_cm * unit;
  const snow = Math.min(100, Math.round((100 * shown.air_share) / JAMMED));
  const fill = `color-mix(in srgb, ${EGG.snow} ${snow}%, ${EGG.liquid})`;
  return (
    <svg
      viewBox={`0 0 ${GLASS.width} ${GLASS.height}`}
      role="img"
      aria-label={t("experiments.eggwhite.view_glass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={level} width={wide} height={foot - level} fill={fill} />
      {!whisking && shown.lump_cm > 0 && (
        <rect
          x={middle - LUMP.wide / 2}
          y={level - lump}
          width={LUMP.wide}
          height={lump + 1}
          rx={Math.min(8, lump / 2)}
          fill={fill}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      )}
      <line x1={left} x2={left + wide} y1={level} y2={level} stroke="currentColor" strokeOpacity={0.5} />
      {whisking && <Whisk x={middle + SWING.reach * Math.sin(bowl.whisk_s * SWING.rate)} foot={foot} />}
      <path
        d={`M${left},${foot - tall * unit} V${foot} H${left + wide} V${foot - tall * unit}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={12} className="fill-current">
        <text x={left} y={22}>
          {name("title")}
        </text>
        <text x={SCOPE.x} y={22} textAnchor="middle">
          {name("scope")}
        </text>
        {!whisking && shown.lump_cm >= LUMP.least_cm && (
          <text x={middle + LUMP.wide / 2 + 6} y={level - lump / 2 + 4}>
            {`${formatNumber(shown.lump_cm, 1, locale)}${NBSP}cm`}
          </text>
        )}
      </g>
      {!whisking && (
        <text x={middle} y={foot - 6} textAnchor="middle" fontSize={12} fontWeight={600} fill={EGG.words}>
          {`${formatNumber(shown.volume_ml, 0, locale)}${NBSP}mL`}
        </text>
      )}
      <clipPath id={clip}>
        <circle cx={SCOPE.x} cy={SCOPE.y} r={SCOPE.r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <circle cx={SCOPE.x} cy={SCOPE.y} r={SCOPE.r} fill={EGG.liquid} />
        <g transform={`translate(${SCOPE.x},${SCOPE.y})`}>
          <Bubbles shown={shown} skin={skin} />
        </g>
      </g>
      <circle cx={SCOPE.x} cy={SCOPE.y} r={SCOPE.r} fill="none" stroke="currentColor" />
      <line x1={232} x2={232 + 50 * SCOPE.per_um} y1={199} y2={199} stroke="currentColor" strokeWidth={2} />
      <text x={271} y={203} fontSize={12} className="fill-current">{`50${NBSP}µm`}</text>
      <SkinBar shown={shown} skin={skin} />
    </svg>
  );
}

/** Both charts in their own units. */
const CHART = { width: 360, height: 236, left: 36, right: 346, top: 28, base: 194 } as const;
/** The charts' ends: what the foams bore, Pa, and a lump's height, cm; and how many pieces a curve has. */
const MOST = { stress: 100, lump: 4 } as const;
const PIECES = 71;

const across = (value: number, most: number) => CHART.left + (value / most) * (CHART.right - CHART.left);
const upTo = (value: number, most: number) => CHART.base - (value / most) * (CHART.base - CHART.top);
/** A curve's corners, `of` taken at even steps from naught to `end`. */
const curve = (end: number, most: number, of: (at: number) => number) =>
  Array.from({ length: PIECES + 1 }, (_, k) => {
    const at = (k * end) / PIECES;
    return `${across(at, end).toFixed(1)},${upTo(of(at), most).toFixed(1)}`;
  }).join(" ");

function Axes({
  xs,
  ys,
  end,
  most,
  title,
  below,
}: {
  xs: number[];
  ys: number[];
  end: number;
  most: number;
  title: string;
  below: string;
}) {
  const locale = useLocale();
  return (
    <g fontSize={11} className="fill-current">
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <text x={8} y={16}>
        {title}
      </text>
      <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
        {below}
      </text>
      {xs.map((x) => (
        <text key={x} x={across(x, end)} y={CHART.base + 16} textAnchor="middle">
          {formatNumber(x, 0, locale)}
        </text>
      ))}
      {ys.map((y) => (
        <text key={y} x={CHART.left - 6} y={upTo(y, most) + 4} textAnchor="end">
          {formatNumber(y, 0, locale)}
        </text>
      ))}
    </g>
  );
}

/** What the foam bears before it flows, over the time of whisking: the model's curve, and the readings for egg white and whole egg. */
export function StressChart({ bowl }: { bowl: Bowl }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.eggwhite.chart.${key}`);
  const end = WHISK_S[1];
  const drops = bowl.yolk_drops;
  const own = useMemo(
    () => curve(end, MOST.stress, (at) => figures({ whisk_s: at, yolk_drops: drops }).stiff_pa),
    [end, drops],
  );
  const now = figures(bowl).stiff_pa;
  const square = (x: number, y: number) => (
    <rect x={x - 4} y={y - 4} width={8} height={8} fill={hue(HUES.whole)} stroke="var(--bg-surface-2)" />
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eggwhite.view_stress")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={[0, 300, 600, 900]}
        ys={[0, 25, 50, 75, 100]}
        end={end}
        most={MOST.stress}
        title={name("stress")}
        below={name("time")}
      />
      <polyline points={own} fill="none" stroke={hue(HUES.own)} strokeWidth={2.5} strokeLinejoin="round" />
      {MEASURED_S.map((at, k) => (
        <g key={at}>
          <circle
            cx={across(at, end)}
            cy={upTo(WHITE_PA[k], MOST.stress)}
            r={5}
            fill={hue(HUES.white)}
            stroke="var(--bg-surface-2)"
          />
          {square(across(at, end), upTo(WHOLE_PA[k], MOST.stress))}
        </g>
      ))}
      <circle
        cx={across(bowl.whisk_s, end)}
        cy={upTo(now, MOST.stress)}
        r={6}
        fill={hue(HUES.own)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g fontSize={11} className="fill-current">
        <circle cx={54} cy={38} r={5} fill={hue(HUES.white)} />
        <text x={64} y={42}>
          {name("white")}
        </text>
        {square(54, 56)}
        <text x={64} y={60}>
          {name("whole")}
        </text>
        <line x1={47} x2={61} y1={74} y2={74} stroke={hue(HUES.own)} strokeWidth={2.5} />
        <text x={66} y={78}>
          {name("model")}
        </text>
      </g>
    </svg>
  );
}

/** How high a lump stands after the whole time under the whisk, over the drops of yolk. */
export function DropsChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const name = (key: string) => t(`experiments.eggwhite.chart.${key}`);
  const end = YOLK_DROPS[1];
  const lumps = useMemo(
    () => curve(end, MOST.lump, (at) => figures({ whisk_s: WHISK_S[1], yolk_drops: at }).lump_cm),
    [end],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.eggwhite.view_drops")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        xs={[0, 1, 2, 3, 4]}
        ys={[0, 1, 2, 3, 4]}
        end={end}
        most={MOST.lump}
        title={name("lump")}
        below={name("drops")}
      />
      <polyline points={lumps} fill="none" stroke={hue(HUES.own)} strokeWidth={2.5} strokeLinejoin="round" />
      <text
        x={across(3.15, end)}
        y={upTo(0, MOST.lump) - 14}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {name("flows")}
      </text>
    </svg>
  );
}
