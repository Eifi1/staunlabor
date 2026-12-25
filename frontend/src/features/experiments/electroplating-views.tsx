/**
 * The drawings of the breath of silver: `BathView` (the plate, the spoon and the ions between them), `LayerView` (the coat's
 * thickness on a logarithmic scale, with what it is called) and `EdgeView` (how unevenly a flat disc gets its coat).
 *
 * Apart from `electroplating-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `electroplating-sections.tsx` the text below it. Every number drawn is the port's (`simulate/electroplating.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import {
  CUTLERY_UM,
  HEAVY_UM,
  METALS,
  PLATE_UM,
  ringLayer,
  type Bath,
  type ElectroplatingFigures,
  type Metal,
} from "./simulate/electroplating";
import { STAGE, VIEW_FRAME } from "./stage";

/** The metals' own looks, the same by day and night, and the bare spoon's. */
const LOOKS: Record<Metal, string> = { silver: "#d6d9dc", copper: "#c77b4a", gold1: "#e2b33c", gold3: "#e2b33c" };
const BARE = "#7d848b";
const INK = "#222022";
/** The ions as they are written. */
export const IONS: Record<Metal, string> = { silver: "Ag⁺", copper: "Cu²⁺", gold1: "Au⁺", gold3: "Au³⁺" };

/** The scene in its own units: the tank, the liquid's surface, the wire's height, and where plate and spoon hang. */
const SCENE = { width: 420, height: 304 };
const TANK = { left: 30, right: 390, rim: 106, surface: 130, floor: 276 };
const WIRE_Y = 34;
const PLATE = { x: 90, top: 96, bottom: 258, wide: 28, wastes: 12 };
const SPOON = { x: 304, top: 78, y: 214, rx: 26, ry: 46 };
/** The coat as drawn: at most so thick, reached at the thickest layer the sliders give. */
const COAT = { most: 11, um: 384 };
const ION_R = 16;
const LANES = [180, 214, 248] as const;
const DOTS = [0, 1, 2, 3, 4, 5] as const;
/** So many coulombs carry a dot through the wire once: two minutes a second at 2 A are less than a way a second. */
const COULOMBS_A_WAY = 300;

/** An electron on the wire, `part` of its way done: from the plate up, across and down to the spoon. */
function electronAt(part: number): readonly [number, number] {
  const up = PLATE.top - WIRE_Y;
  const across = SPOON.x - PLATE.x;
  const way = part * (up + across + SPOON.top - WIRE_Y);
  if (way < up) return [PLATE.x, PLATE.top - way];
  if (way < up + across) return [PLATE.x + way - up, WIRE_Y];
  return [SPOON.x, WIRE_Y + way - up - across];
}

/** The spoon, hanging by its handle; drawn once as the coat, wider by its thickness, and once bare on top. */
function Spoon({ grown, fill }: { grown: number; fill: string }) {
  return (
    <g fill={fill}>
      <rect
        x={SPOON.x - 4 - grown}
        y={grown > 0 ? TANK.surface : SPOON.top}
        width={8 + 2 * grown}
        height={SPOON.y - (grown > 0 ? TANK.surface : SPOON.top)}
      />
      <ellipse cx={SPOON.x} cy={SPOON.y} rx={SPOON.rx + grown} ry={SPOON.ry + grown} />
    </g>
  );
}

/** The current's source, the wire and the electrons on it. */
function Wire({ current, way }: { current: string; way: number }) {
  return (
    <g>
      <path
        d={`M${PLATE.x},${PLATE.top} V${WIRE_Y} H${SPOON.x} V${SPOON.top}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      {DOTS.map((i) => {
        const [cx, cy] = electronAt((way + i / DOTS.length) % 1);
        return <circle key={i} cx={cx} cy={cy} r={4.5} className="fill-current" />;
      })}
      <rect
        x={164}
        y={16}
        width={66}
        height={36}
        rx={4}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={14} textAnchor="middle" className="fill-current">
        <text x={197} y={39}>
          {current}
        </text>
        <text x={150} y={24}>
          +
        </text>
        <text x={244} y={24}>
          −
        </text>
        <text x={70} y={70}>
          e⁻
        </text>
      </g>
    </g>
  );
}

/**
 * The bath: the plate gives up its metal as ions, they drift to the spoon and take their electrons there. The dots on the
 * wire and the ions keep the count: where an ion lacks three electrons, three dots arrive for each ion.
 */
export function BathView({ bath, shown, minutes }: { bath: Bath; shown: ElectroplatingFigures; minutes: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const look = LOOKS[bath.metal];
  const [lacks] = METALS[bath.metal];
  const way = (bath.current_a * minutes * 60) / COULOMBS_A_WAY;
  // By the root, so that a thin coat is seen to grow as well.
  const share = Math.sqrt(Math.min(1, shown.layer_um / COAT.um));
  const grown = COAT.most * share;
  const plate = PLATE.wide - PLATE.wastes * share;
  const from = PLATE.x + PLATE.wide / 2 + ION_R;
  const foot = `${formatNumber(minutes, 1, locale)} min · ${formatNumber(shown.mass_mg, 0, locale)} mg`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.electroplating.view_bath")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={TANK.left}
        y={TANK.surface}
        width={TANK.right - TANK.left}
        height={TANK.floor - TANK.surface}
        className="fill-current"
        fillOpacity={0.12}
      />
      <path
        d={`M${TANK.left},${TANK.rim} V${TANK.floor} H${TANK.right} V${TANK.rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <Wire current={`${formatNumber(bath.current_a, 2, locale)} A`} way={way} />
      <rect
        x={PLATE.x - plate / 2}
        y={PLATE.top}
        width={plate}
        height={PLATE.bottom - PLATE.top}
        fill={look}
        stroke="currentColor"
      />
      {shown.layer_um > 0 && <Spoon grown={Math.max(1, grown)} fill={look} />}
      <Spoon grown={0} fill={BARE} />
      {DOTS.map((i) => {
        const y = LANES[i % LANES.length];
        const bowl = SPOON.rx * Math.sqrt(1 - ((y - SPOON.y) / SPOON.ry) ** 2);
        const to = SPOON.x - bowl - grown - ION_R;
        const x = from + (to - from) * ((way / lacks + i / DOTS.length) % 1);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={ION_R} fill={look} stroke={INK} />
            <text x={x} y={y + 4} fontSize={12} textAnchor="middle" fill={INK}>
              {IONS[bath.metal]}
            </text>
          </g>
        );
      })}
      <text x={SCENE.width / 2} y={296} fontSize={14} textAnchor="middle" className="fill-current">
        {foot}
      </text>
    </svg>
  );
}

/** The scale in its own units: five powers of ten, from a hundredth of a micrometre to a millimetre. */
const SCALE = { width: 360, height: 128, left: 16, right: 344, axis: 46, least: 0.01, decades: 5 };
const TICKS = [0.01, 0.1, 1, 10, 100, 1000] as const;

/** The thicknesses with a name, by metal: copper has none. */
const NAMED: Record<Metal, readonly { key: string; um: number }[]> = {
  silver: [{ key: "cutlery", um: (CUTLERY_UM[0] + CUTLERY_UM[1]) / 2 }],
  copper: [],
  gold1: [
    { key: "plate", um: PLATE_UM },
    { key: "heavy", um: HEAVY_UM },
  ],
  gold3: [
    { key: "plate", um: PLATE_UM },
    { key: "heavy", um: HEAVY_UM },
  ],
};

/** How thick the coat is, each mark ten times the one before; below, the layers that have a name. */
export function LayerView({ metal, layerUm }: { metal: Metal; layerUm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, axis, least, decades } = SCALE;
  const x = (um: number) => left + (Math.log10(um / least) / decades) * (right - left);
  const here = x(Math.max(least, layerUm));
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.electroplating.view_layer")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {NAMED[metal].map(({ key, um }, row) => (
        <g key={key}>
          <line
            x1={x(um)}
            x2={x(um)}
            y1={axis}
            y2={78 + 20 * row}
            stroke="currentColor"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text x={x(um)} y={91 + 20 * row} fontSize={12} textAnchor="middle" className="fill-current">
            {t(`experiments.electroplating.named.${key}`)}
          </text>
        </g>
      ))}
      <line x1={left} x2={right} y1={axis} y2={axis} stroke="currentColor" strokeWidth={2} />
      <g fontSize={12} className="fill-current">
        {TICKS.map((um, i) => (
          <g key={um}>
            <line x1={x(um)} x2={x(um)} y1={axis} y2={axis + 6} stroke="currentColor" />
            <text x={x(um)} y={axis + 20} textAnchor={i === 0 ? "start" : i === TICKS.length - 1 ? "end" : "middle"}>
              {formatSig(um, locale)}
            </text>
          </g>
        ))}
      </g>
      {layerUm >= least && (
        <g>
          <circle cx={here} cy={axis} r={7} fill={LOOKS[metal]} stroke={INK} strokeWidth={1.5} />
          <text
            x={Math.min(right - 36, Math.max(left + 36, here))}
            y={axis - 16}
            fontSize={14}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {`${formatSig(layerUm, locale, 3)} µm`}
          </text>
        </g>
      )}
    </svg>
  );
}

/** The disc cut through its middle: ten rings from the middle to the rim, on both sides; the average's height. */
const DISC = { width: 360, height: 176, left: 20, right: 340, base: 142, unit: 50, rings: 10 };

/** The coat on a flat disc in the least even case, ring by ring, against the average. */
export function EdgeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base, unit, rings } = DISC;
  const middle = (left + right) / 2;
  const wide = (right - left) / 2 / rings;
  const words = (key: string) => t(`experiments.electroplating.edge.${key}`);
  const heights = Array.from({ length: rings }, (_, i) => ringLayer(i / rings, (i + 1) / rings));
  const times = (value: number) => `${formatNumber(value, 1, locale)} ×`;
  return (
    <svg
      viewBox={`0 0 ${DISC.width} ${DISC.height}`}
      role="img"
      aria-label={t("experiments.electroplating.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {heights.map((height, i) => (
        <g key={i} fill={LOOKS.silver} stroke={INK} strokeWidth={0.5}>
          <rect x={middle + i * wide} y={base - height * unit} width={wide} height={height * unit} />
          <rect x={middle - (i + 1) * wide} y={base - height * unit} width={wide} height={height * unit} />
        </g>
      ))}
      <rect x={left} y={base} width={right - left} height={8} fill={BARE} />
      <line
        x1={left + wide}
        x2={right - wide}
        y1={base - unit}
        y2={base - unit}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={middle} y={base - unit - 8}>
          {words("average")}
        </text>
        <text x={middle} y={base - heights[0] * unit - 6}>
          {times(heights[0])}
        </text>
        <text x={right - wide - 6} y={base - heights[rings - 1] * unit + 10} textAnchor="end">
          {times(heights[rings - 1])}
        </text>
        <text x={left} y={base + 25} textAnchor="start">
          {words("rim")}
        </text>
        <text x={middle} y={base + 25}>
          {words("middle")}
        </text>
        <text x={right} y={base + 25} textAnchor="end">
          {words("rim")}
        </text>
      </g>
    </svg>
  );
}
