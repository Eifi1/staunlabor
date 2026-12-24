/**
 * The drawings of the page of the hob that stays cold: `SceneView`, `CurrentChart`, `TrickView`.
 *
 * Apart from `inductionhob-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `inductionhob-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/inductionhob.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOIL_C,
  currentShare,
  panOhm,
  type InductionhobFigures,
  type Metal,
  type Setup,
} from "./simulate/inductionhob";
import { STAGE, VIEW_FRAME } from "./stage";

const FIELD_HUE = 0;
const STEEL_HUE = 1;
const HEAT_HUE = 4;
const WATER_HUE = 0;

/** The scene in its own units: its middle, the glass, the coil's height, units to a millimetre across and upwards. */
const SCENE = { width: 560, height: 300, cx: 280, glass: 210, coil: 238, across: 2.2, up: 1.4 };
/** The pan: half its width, its wall and its bottom as drawn (the bottom's thickness is not to scale), its water. */
const PAN = { half: 200, wall: 82, bottom: 9, water: 55 };
/** The coil's cut: every third of its 25 turns, mm from the middle. */
const TURNS_MM = Array.from({ length: 9 }, (_, i) => 25 + (50 * i) / 8);
/** The gap at which the pan stands on the glass, mm. */
const STANDING_MM = 5;
/** The heat that is drawn at full strength, W. */
const FULL_W = 1800;

/** How strongly heat is drawn: by the root of the power, so that the coil's part is seen beside the pan's. */
const glow = (watts: number) => Math.min(1, Math.sqrt(watts / FULL_W));

/** Words on a drawing with a rim of the ground's colour, so that a line behind them does not cross them. */
function Label({
  x,
  y,
  size = 13,
  anchor = "start",
  children,
}: {
  x: number;
  y: number;
  size?: number;
  anchor?: "start" | "middle" | "end";
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={size / 3}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The coil's field: rings round both sides of the cut coil, as strong as its current, cut off at the pan's bottom. */
function Field({ floor, amps, colour }: { floor: number; amps: number; colour: string }) {
  return (
    <g aria-hidden>
      <clipPath id="inductionhob-below">
        <rect x={0} y={floor} width={SCENE.width} height={SCENE.height - floor} />
      </clipPath>
      <g clipPath="url(#inductionhob-below)" fill="none" stroke={colour} strokeWidth={1.6} strokeOpacity={amps / 30}>
        {[-1, 1].flatMap((side) =>
          [0, 1, 2].map((ring) => (
            <ellipse
              key={`${side}${ring}`}
              cx={SCENE.cx + side * 50 * SCENE.across}
              cy={SCENE.coil}
              rx={64 + 12 * ring}
              ry={14 + 16 * ring}
            />
          )),
        )}
      </g>
    </g>
  );
}

/** The pan cut open: its bottom glowing with its heat, its wall, the litre of water, bubbles once it boils. */
function Pan({
  floor,
  watts,
  celsius,
  clock,
  hue,
}: {
  floor: number;
  watts: number;
  celsius: number;
  clock: number;
  hue: (i: number) => string;
}) {
  const [left, right] = [SCENE.cx - PAN.half, SCENE.cx + PAN.half];
  const surface = floor - PAN.bottom - PAN.water;
  return (
    <g aria-hidden>
      <rect x={left} y={surface} width={2 * PAN.half} height={PAN.water} fill={hue(WATER_HUE)} fillOpacity={0.22} />
      {celsius >= BOIL_C &&
        Array.from({ length: 14 }, (_, k) => {
          const risen = (k * 0.37 + clock * 0.9) % 1;
          return (
            <circle
              key={k}
              cx={left + 24 + ((k * 137) % (2 * PAN.half - 48))}
              cy={floor - PAN.bottom - 4 - risen * (PAN.water - 8)}
              r={2 + 2 * risen}
              fill="var(--bg-surface-2)"
              stroke={hue(WATER_HUE)}
            />
          );
        })}
      <path
        d={`M${left},${floor - PAN.wall} V${floor} H${right} V${floor - PAN.wall}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      <rect x={left} y={floor - PAN.bottom} width={2 * PAN.half} height={PAN.bottom} fill="var(--bg-surface-2)" />
      <rect
        x={left}
        y={floor - PAN.bottom}
        width={2 * PAN.half}
        height={PAN.bottom}
        fill={hue(HEAT_HUE)}
        fillOpacity={glow(watts)}
        stroke="currentColor"
      />
    </g>
  );
}

/**
 * The hob cut open: the coil under the glass, its field, and the pan above with a litre of water;
 * where heat arises, the drawing glows, the stronger the more. The glass has none of its own.
 */
export function SceneView({
  setup,
  shown,
  celsius,
  seconds,
  clock,
}: {
  setup: Setup;
  shown: InductionhobFigures;
  celsius: number;
  seconds: number;
  clock: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, glass, coil } = SCENE;
  const floor = glass - Math.max(0, setup.gap_mm - STANDING_MM) * SCENE.up;
  const watts = (w: number) => formatNumber(w, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.inductionhob.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Field floor={floor} amps={shown.coil_a} colour={hue(FIELD_HUE)} />
      <rect x={24} y={glass} width={512} height={12} fill="currentColor" fillOpacity={0.18} stroke="currentColor" />
      <g aria-hidden>
        {TURNS_MM.flatMap((mm) =>
          [-1, 1].map((side) => (
            <g key={`${side}${mm}`}>
              <circle cx={cx + side * mm * SCENE.across} cy={coil} r={5.5} fill="var(--bg-surface-2)" />
              <circle
                cx={cx + side * mm * SCENE.across}
                cy={coil}
                r={5.5}
                fill={hue(HEAT_HUE)}
                fillOpacity={glow(shown.coil_w)}
                stroke="currentColor"
              />
            </g>
          )),
        )}
      </g>
      <Pan floor={floor} watts={shown.pan_w} celsius={celsius} clock={clock} hue={hue} />
      <Label x={cx} y={floor - PAN.bottom - PAN.water / 2 + 6} size={17} anchor="middle">
        {`${formatNumber(celsius, 0, locale)} °C`}
      </Label>
      <Label x={8} y={20}>
        {t("experiments.inductionhob.scene.pan", { w: watts(shown.pan_w) })}
      </Label>
      <Label x={552} y={20} anchor="end">
        {t("experiments.inductionhob.scene.time", { min: formatNumber(seconds / 60, 1, locale) })}
      </Label>
      <Label x={8} y={290}>
        {t("experiments.inductionhob.scene.coil", { w: watts(shown.coil_w) })}
      </Label>
      <Label x={552} y={290} anchor="end">
        {t("experiments.inductionhob.scene.glass")}
      </Label>
    </svg>
  );
}

/** The chart of the current in the bottom, in its own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 142, top: 26 };
const POINTS = 120;

/** A thickness in mm with as many digits as it takes. */
const thickDigits = (mm: number) => (mm < 0.1 ? 3 : mm < 1 ? 2 : 1);

/**
 * How strong the current is through the pan's bottom, from its lower face to its upper, over that at the
 * lower face, with what is left of it at the upper; dashed where it has fallen to 1/e in a bottom much thicker than that.
 */
export function CurrentChart({ setup, shown }: { setup: Setup; shown: InductionhobFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const x = (share: number) => left + share * (right - left);
  const y = (strength: number) => base - strength * (base - top);
  // Crowded towards the lower face, where a thin skin falls off.
  const curve = Array.from({ length: POINTS + 1 }, (_, i) => (i / POINTS) ** 3)
    .map((share) => `${x(share).toFixed(1)},${y(currentShare(setup, share)).toFixed(1)}`)
    .join(" ");
  const skin = shown.skin_mm / setup.thickness_mm;
  const inside = skin < 1;
  const mm = (v: number) => formatNumber(v, thickDigits(v), locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.inductionhob.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={`${left},${base} ${curve} ${right},${base}`} fill={hue(HEAT_HUE)} fillOpacity={0.3} />
      <polyline points={curve} fill="none" stroke={hue(HEAT_HUE)} strokeWidth={2} />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {inside && (
        <line
          x1={x(skin)}
          y1={top}
          x2={x(skin)}
          y2={base}
          stroke="currentColor"
          strokeDasharray="4 3"
          strokeWidth={1.2}
        />
      )}
      <Label
        x={inside && skin < 0.5 ? x(skin) + 5 : inside ? x(skin) - 5 : right}
        y={inside ? top + 10 : base - 8}
        size={9}
        anchor={inside && skin < 0.5 ? "start" : "end"}
      >
        {t(`experiments.inductionhob.chart.${inside ? "skin" : "beyond"}`, { mm: mm(shown.skin_mm) })}
      </Label>
      <circle cx={right} cy={y(shown.far_share)} r={2.5} fill={hue(HEAT_HUE)} />
      <Label x={right - 4} y={y(shown.far_share) + (shown.far_share > 0.5 ? 13 : -5)} size={9} anchor="end">
        {`${formatNumber(100 * shown.far_share, 0, locale)} %`}
      </Label>
      {[0, 1].map((strength) => (
        <Label key={strength} x={left - 4} y={y(strength) + 3} size={9} anchor="end">
          {`${formatNumber(100 * strength, 0, locale)} %`}
        </Label>
      ))}
      <Label x={left} y={base + 12} size={9} anchor="middle">
        {formatNumber(0, 0, locale)}
      </Label>
      <Label x={right} y={base + 12} size={9} anchor="end">
        {mm(setup.thickness_mm)}
      </Label>
      <Label x={4} y={11} size={9}>
        {t("experiments.inductionhob.chart.up")}
      </Label>
      <Label x={(left + right) / 2} y={CHART.height - 6} size={9} anchor="middle">
        {t("experiments.inductionhob.chart.along")}
      </Label>
    </svg>
  );
}

/** The trick's chart: four powers of ten of thickness, up to 3.4 Ω. */
const TRICK = { width: 320, height: 200, left: 30, right: 308, base: 166, top: 24, thin: 0.001, decades: 4, most: 3.4 };
const FOIL_MM = 0.016;
const CURVES: readonly { metal: Metal; hue: number }[] = [
  { metal: "steel", hue: STEEL_HUE },
  { metal: "aluminium", hue: HEAT_HUE },
];

/**
 * What a bottom adds to the coil's resistance, over its thickness: steel and aluminium at the page's
 * start, dots for the two pans and for household foil, dashed the coil's own resistance.
 */
export function TrickView({ setup, coilOhm }: { setup: Setup; coilOhm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, thin, decades, most } = TRICK;
  const x = (mm: number) => left + (Math.log10(mm / thin) / decades) * (right - left);
  const y = (ohm: number) => base - (ohm / most) * (base - top);
  const ohm = useMemo(() => {
    const of = (metal: Metal, thickness_mm: number) => panOhm({ ...setup, metal, thickness_mm });
    const places = Array.from({ length: 81 }, (_, i) => TRICK.thin * 10 ** ((TRICK.decades * i) / 80));
    return {
      curves: CURVES.map(({ metal }) => places.map((mm) => [mm, of(metal, mm)] as const)),
      dots: [
        [setup.thickness_mm, of("steel", setup.thickness_mm)],
        [setup.thickness_mm, of("aluminium", setup.thickness_mm)],
        [FOIL_MM, of("aluminium", FOIL_MM)],
      ] as const,
    };
  }, [setup]);
  const word = (key: string, o?: Record<string, string>) => t(`experiments.inductionhob.trick.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.inductionhob.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(coilOhm)} x2={right} y2={y(coilOhm)} stroke="currentColor" strokeDasharray="4 3" />
      {CURVES.map(({ metal, hue: colour }, c) => (
        <polyline
          key={metal}
          points={ohm.curves[c].map(([mm, r]) => `${x(mm).toFixed(1)},${y(r).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(colour)}
          strokeWidth={2}
        />
      ))}
      {ohm.dots.map(([mm, r], k) => (
        <circle key={k} cx={x(mm)} cy={y(r)} r={4} fill={hue(k === 0 ? STEEL_HUE : HEAT_HUE)} stroke="currentColor" />
      ))}
      <Label x={right} y={y(2.28) - 8} size={9} anchor="end">
        {word("steel")}
      </Label>
      <Label x={x(0.1) + 8} y={y(0.85)} size={9}>
        {word("aluminium")}
      </Label>
      <Label x={x(FOIL_MM)} y={y(3.07) - 6} size={9} anchor="middle">
        {word("foil", { mm: formatNumber(FOIL_MM, 3, locale) })}
      </Label>
      <Label x={right} y={y(coilOhm) - 8} size={9} anchor="end">
        {word("coil", { ohm: formatNumber(coilOhm, 2, locale) })}
      </Label>
      {[0, 1, 2, 3].map((r) => (
        <Label key={r} x={left - 4} y={y(r) + 3} size={9} anchor="end">
          {formatNumber(r, 0, locale)}
        </Label>
      ))}
      {[0.001, 0.01, 0.1, 1, 10].map((mm) => (
        <Label key={mm} x={x(mm)} y={base + 12} size={9} anchor="middle">
          {formatNumber(mm, Math.max(0, Math.round(-Math.log10(mm))), locale)}
        </Label>
      ))}
      <Label x={4} y={11} size={9}>
        {word("up")}
      </Label>
      <Label x={(left + right) / 2} y={TRICK.height - 6} size={9} anchor="middle">
        {word("along")}
      </Label>
    </svg>
  );
}
