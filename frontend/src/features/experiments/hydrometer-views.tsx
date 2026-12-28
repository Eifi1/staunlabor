/**
 * The drawings of the hydrometer page: `SceneView` and `StemsView`.
 *
 * Apart from `hydrometer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hydrometer-sections.tsx` the text below it, and this file the drawings. Every place drawn is the port's
 * (`simulate/hydrometer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BODY_MM, figures, markMm, SCALE_MM, type Dip } from "./simulate/hydrometer";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 1;
const JUICE_HUE = 5;
const MARK_HUE = 7;

/** The scene in its own units: the liquids' surface, the two glasses, the drawing's scale a millimetre (widths twice as large). */
const SCENE = { width: 360, height: 340, surface: 152, foot: 317, rim: 138, water: 40, juice: 128, mm: 0.6 } as const;
const GLASS_HALF = 21.6;
/** The stem above the naught, mm. */
const SPARE_MM = 20;
/** The lens: its window, the stem's middle in it, its scale a millimetre, widths and heights alike. */
const LENS = { x: 214, y: 62, width: 138, height: 180, middle: 256, mm: 3 } as const;

/** The marks from the naught to the last one the stem holds, a mark every `step` degrees. */
const marks = (last: number, step: number) => Array.from({ length: Math.floor(last / step) + 1 }, (_, k) => k * step);

/** The float with its naught at `y0`: stem, body, the weight in its foot, a mark every ten degrees, the naught's in colour. */
function Float({ dip, x, y0, testId }: { dip: Dip; x: number; y0: number; testId: string }) {
  const hue = useChartHue();
  const { body_mm, last_oe } = figures(dip);
  const k = SCENE.mm;
  const half = dip.stem_mm * k;
  const shoulder = y0 + SCALE_MM * k;
  const body = BODY_MM * k;
  return (
    <g data-testid={testId} data-naught={y0.toFixed(2)}>
      <rect
        x={x - body}
        y={shoulder}
        width={2 * body}
        height={body_mm * k}
        rx={9}
        fill="var(--bg-surface-1)"
        fillOpacity={0.75}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <rect
        x={x - body + 4}
        y={shoulder + body_mm * k - 13}
        width={2 * body - 8}
        height={9}
        rx={4}
        fill="currentColor"
      />
      <rect
        x={x - half}
        y={y0 - SPARE_MM * k}
        width={2 * half}
        height={(SPARE_MM + SCALE_MM) * k + 1}
        fill="var(--bg-surface-1)"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      {marks(last_oe, 10).map((degrees) => {
        const y = y0 + markMm(dip.stem_mm, degrees) * k;
        return (
          <line
            key={degrees}
            x1={x - half}
            x2={degrees === 0 ? x + half : x}
            y1={y}
            y2={y}
            stroke={degrees === 0 ? hue(MARK_HUE) : "currentColor"}
            strokeWidth={degrees === 0 ? 2.5 : 1}
          />
        );
      })}
    </g>
  );
}

function Glass({ x, hue, name }: { x: number; hue: string; name: string }) {
  const { surface, foot, rim } = SCENE;
  return (
    <g>
      <rect
        x={x - GLASS_HALF}
        y={surface}
        width={2 * GLASS_HALF}
        height={foot - surface}
        fill={hue}
        fillOpacity={0.35}
      />
      <path
        d={`M${x - GLASS_HALF},${rim} V${foot} H${x + GLASS_HALF} V${rim}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={x} y={SCENE.height - 7} fontSize={12} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** The scale where the juice's surface cuts it, five times as large as in the glass: a mark a degree, or every five on a thick stem. */
function Lens({ dip }: { dip: Dip }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { risen_mm, last_oe, degree_mm, on_scale, reads, body_mm } = figures(dip);
  const { x, y, width, height, middle, mm } = LENS;
  const { surface } = SCENE;
  const half = (dip.stem_mm * mm) / 2;
  const naught = surface - risen_mm * mm;
  const fine = degree_mm * mm >= 2.4 ? 1 : 5;
  const named = degree_mm * mm * 10 >= 14 ? 10 : 20;
  const at = (degrees: number) => naught + markMm(dip.stem_mm, degrees) * mm;
  const seen = marks(last_oe, fine).filter((degrees) => at(degrees) > y && at(degrees) < y + height);
  const long = (degrees: number) => (degrees % 10 === 0 ? 1 : degrees % 5 === 0 ? 0.65 : 0.4);
  return (
    <g>
      <clipPath id="hydrometer-lens">
        <rect x={x} y={y} width={width} height={height} rx={10} />
      </clipPath>
      <g clipPath="url(#hydrometer-lens)">
        <rect x={x} y={y} width={width} height={height} fill="var(--bg-surface-1)" />
        <rect x={x} y={surface} width={width} height={height} fill={hue(JUICE_HUE)} fillOpacity={0.35} />
        <rect
          x={middle - (BODY_MM * mm) / 2}
          y={naught + SCALE_MM * mm}
          width={BODY_MM * mm}
          height={body_mm * mm}
          rx={14}
          fill="var(--bg-surface-1)"
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <rect
          x={middle - half}
          y={naught - SPARE_MM * mm}
          width={2 * half}
          height={(SPARE_MM + SCALE_MM) * mm + 1}
          fill="var(--bg-surface-1)"
          stroke="currentColor"
          strokeWidth={1.5}
        />
        {seen.map((degrees) => (
          <line
            key={degrees}
            data-testid="mark"
            x1={middle - half}
            x2={middle - half + 2 * half * long(degrees)}
            y1={at(degrees)}
            y2={at(degrees)}
            stroke="currentColor"
            strokeWidth={degrees % 10 === 0 ? 1.6 : 1}
          />
        ))}
        {seen
          .filter((degrees) => degrees % named === 0)
          .map((degrees) => (
            <text key={degrees} x={middle + half + 7} y={at(degrees) + 4} fontSize={13} fill="var(--text-primary)">
              {formatNumber(degrees, 0, locale)}
            </text>
          ))}
        <line x1={x} x2={middle + half} y1={surface} y2={surface} stroke={hue(MARK_HUE)} strokeWidth={2} />
      </g>
      <rect x={x} y={y} width={width} height={height} rx={10} fill="none" stroke="currentColor" strokeWidth={2} />
      <text
        x={x + width / 2}
        y={y - 14}
        fontSize={on_scale ? 18 : 13}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
      >
        {on_scale ? `${formatNumber(reads, 1, locale)}${NBSP}°Oe` : t("experiments.hydrometer.scene.off")}
      </text>
      <text x={x + width / 2} y={y + height + 18} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.hydrometer.scene.lens")}
      </text>
    </g>
  );
}

/** The same float in water and in juice, how much higher the naught stands in the juice, and the scale at the surface through a lens. */
export function SceneView({ dip }: { dip: Dip }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.hydrometer.scene.${key}`);
  const { risen_mm, water_mm } = figures(dip);
  const { surface, water, juice, mm } = SCENE;
  const naught = surface - risen_mm * mm;
  const beside = juice + 19;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hydrometer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glass x={water} hue={hue(WATER_HUE)} name={s("water")} />
      <Glass x={juice} hue={hue(JUICE_HUE)} name={s("juice")} />
      <Float dip={dip} x={water} y0={surface - water_mm * mm} testId="in-water" />
      <Float dip={dip} x={juice} y0={naught} testId="in-juice" />
      <path
        d={`M${beside - 4},${naught} H${beside + 4} M${beside},${naught} V${surface}`}
        stroke={hue(MARK_HUE)}
        strokeWidth={1.5}
        fill="none"
      />
      <text x={beside + 5} y={(naught + surface) / 2 + 4} fontSize={12} fill="var(--text-primary)">
        {`${formatNumber(risen_mm, 0, locale)}${NBSP}mm`}
      </text>
      <line
        x1={juice + GLASS_HALF}
        x2={LENS.x}
        y1={surface}
        y2={surface}
        stroke={hue(MARK_HUE)}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
      <Lens dip={dip} />
    </svg>
  );
}

/** Three stems side by side: their middles, the naught's height, the scale a millimetre (widths twice as large). */
const STEMS = { width: 360, height: 274, naught: 40, apart: 120, first: 60, widths: [4, 6, 8] } as const;

/** The trick: the same float with three stems. The thinner one's degrees are wider, and fewer of them fit. */
export function StemsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.hydrometer.stems.${key}`, values);
  const { naught } = STEMS;
  const end = naught + SCALE_MM;
  return (
    <svg
      viewBox={`0 0 ${STEMS.width} ${STEMS.height}`}
      role="img"
      aria-label={t("experiments.hydrometer.view_stems")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {STEMS.widths.map((stem, column) => {
        const x = STEMS.first + column * STEMS.apart;
        const { last_oe } = figures({ sugar_g_l: 180, stem_mm: stem, celsius: 20 });
        const named = markMm(stem, last_oe) - markMm(stem, last_oe - 10) >= 13 ? 10 : 20;
        return (
          <g key={stem} textAnchor="middle" fontSize={12} className="fill-current">
            <text x={x} y={18} fontWeight={600} fill="var(--text-primary)">
              {s("name", { mm: formatNumber(stem, 0, locale) })}
            </text>
            <rect x={x - 24} y={end} width={48} height={16} rx={6} fillOpacity={0.35} />
            <rect
              x={x - stem}
              y={naught - 10}
              width={2 * stem}
              height={SCALE_MM + 10}
              fill="var(--bg-surface-1)"
              stroke="currentColor"
              strokeWidth={1.2}
            />
            {marks(last_oe, 10).map((degrees) => {
              const y = naught + markMm(stem, degrees);
              return (
                <g key={degrees}>
                  <line x1={x - stem} x2={x + stem} y1={y} y2={y} stroke="currentColor" strokeWidth={1.2} />
                  {degrees % named === 0 && (
                    <text x={x + stem + 6} y={y + 4} textAnchor="start">
                      {formatNumber(degrees, 0, locale)}
                    </text>
                  )}
                </g>
              );
            })}
            <text x={x} y={end + 34}>
              {s("ten", { mm: formatNumber(markMm(stem, 10), 1, locale) })}
            </text>
            <text x={x} y={end + 52}>
              {s("last", { last: formatNumber(Math.floor(last_oe), 0, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
