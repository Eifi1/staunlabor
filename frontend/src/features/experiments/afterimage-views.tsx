/**
 * The drawings of the afterimage's page: `FieldView`, `PairView`, `ConesChart`, `HueChart`, `TimeChart`.
 *
 * Apart from `afterimage-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `afterimage-sections.tsx`
 * the text below it, and this file the drawings. The field and the crosses are
 * drawn in the engine's own colours, the same in light and dark: a field tinted
 * with the page's theme would no longer be the grey the model reckons with.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIELD_RGB,
  MEASURED_DEG,
  MEASURED_STEP_DEG,
  modelledDeg,
  offOpposite,
  screenOf,
  strength,
  type AfterimageFigures,
} from "./simulate/afterimage";
import { css, type Rgb } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

const FIELD = { width: 320, height: 210, cross: 138 } as const;
const PAIR = { width: 320, height: 172, cross: 96, y: 70, label: 146 } as const;
/** Dark enough on the field's grey for words and the dot, in light and dark alike. */
const INK = "#111111";

/** A cross with arms a third of its width, its middle at `cx`, `cy`. */
function CrossShape({ cx, cy, size, rgb }: { cx: number; cy: number; size: number; rgb: Rgb }) {
  const a = size / 6;
  const far = size / 2;
  return (
    <path
      d={`M${cx - a},${cy - far}H${cx + a}V${cy - a}H${cx + far}V${cy + a}H${cx + a}V${cy + far}H${cx - a}V${cy + a}H${cx - far}V${cy - a}H${cx - a}Z`}
      fill={css(rgb)}
    />
  );
}

/** The grey field with the dot to look at, and the cross while there is one. */
export function FieldView({ cross }: { cross: Rgb | null }) {
  const { t } = useTranslation();
  const cx = FIELD.width / 2;
  const cy = FIELD.height / 2;
  return (
    <svg
      viewBox={`0 0 ${FIELD.width} ${FIELD.height}`}
      role="img"
      aria-label={t(cross ? "experiments.afterimage.view_cross" : "experiments.afterimage.view_blank")}
      className={`w-full rounded-lg border border-subtle ${STAGE.wide}`}
      style={{ background: css(FIELD_RGB) }}
    >
      {cross && <CrossShape cx={cx} cy={cy} size={FIELD.cross} rgb={cross} />}
      <circle cx={cx} cy={cy} r={4} fill="#ffffff" />
      <circle cx={cx} cy={cy} r={2.2} fill={INK} />
    </svg>
  );
}

/** Two crosses side by side on the field's grey, a word under each. */
export function PairView({
  left,
  right,
  labels,
  name,
}: {
  left: Rgb;
  right: Rgb;
  labels: [string, string];
  name: string;
}) {
  const places = [PAIR.width / 4, (3 * PAIR.width) / 4];
  return (
    <svg
      viewBox={`0 0 ${PAIR.width} ${PAIR.height}`}
      role="img"
      aria-label={name}
      className={`w-full rounded-lg border border-subtle ${STAGE.wide}`}
      style={{ background: css(FIELD_RGB) }}
    >
      {[left, right].map((rgb, k) => (
        <g key={k}>
          <CrossShape cx={places[k]} cy={PAIR.y} size={PAIR.cross} rgb={rgb} />
          <text x={places[k]} y={PAIR.label} fontSize={13} textAnchor="middle" fill={INK}>
            {labels[k]}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The cones' chart: its frame, the height of the grey's share, the groups' middles and their bars. */
const CONES = { width: 360, height: 216, left: 46, right: 352, base: 166, unit: 58, bar: 34, gap: 8 } as const;
const GROUPS = [
  { key: "long", x: 98 },
  { key: "middle", x: 199 },
  { key: "short", x: 300 },
] as const;

/** What the cross gives each kind of cone (pale) and how each answers the grey afterwards (full), the
 *  resting cones' share the dashed line. */
export function ConesChart({ shown }: { shown: AfterimageFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const colour = hue(0);
  const percent = (v: number) => `${formatNumber(100 * v, 0, locale)} %`;
  const line = CONES.base - CONES.unit;
  return (
    <svg
      viewBox={`0 0 ${CONES.width} ${CONES.height}`}
      role="img"
      aria-label={t("experiments.afterimage.view_cones")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {GROUPS.map(({ key, x }, k) =>
        [shown.excited[k], shown.answers[k]].map((value, side) => {
          const left = side === 0 ? x - CONES.gap / 2 - CONES.bar : x + CONES.gap / 2;
          const height = CONES.unit * value;
          return (
            <g key={`${key}${side}`}>
              <rect
                x={left}
                y={CONES.base - height}
                width={CONES.bar}
                height={height}
                fill={colour}
                fillOpacity={side === 0 ? 0.35 : 1}
              />
              <text
                x={left + CONES.bar / 2}
                y={Math.min(CONES.base - height, line) - 5}
                fontSize={10}
                textAnchor="middle"
                className="fill-current"
              >
                {percent(value)}
              </text>
            </g>
          );
        }),
      )}
      <line x1={CONES.left} y1={line} x2={CONES.right} y2={line} stroke="currentColor" strokeDasharray="4 3" />
      <line x1={CONES.left} y1={CONES.base} x2={CONES.right} y2={CONES.base} stroke="currentColor" />
      <text x={CONES.left - 4} y={line + 3} fontSize={10} textAnchor="end" className="fill-current">
        {percent(1)}
      </text>
      {GROUPS.map(({ key, x }) => (
        <text key={key} x={x} y={CONES.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {t(`experiments.afterimage.cones.${key}`)}
        </text>
      ))}
      {(["given", "answer"] as const).map((key, k) => (
        <g key={key}>
          <rect x={16 + 172 * k} y={199} width={9} height={9} fill={colour} fillOpacity={k === 0 ? 0.35 : 1} />
          <text x={30 + 172 * k} y={207} fontSize={10} className="fill-current">
            {t(`experiments.afterimage.cones.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The hues' chart: the shift's axis reaches ±20 degrees; under it the two strips of colour. */
const HUES = { width: 360, height: 236, left: 62, right: 350, top: 24, bottom: 164, most: 20 } as const;
const STRIPS = [
  { key: "cross", y: 174 },
  { key: "after", y: 192 },
] as const;
const STRIP_STEP = 5;
const TICKS = [-15, 0, 15] as const;
/** The strips' chroma: what a screen shows at every hue. */
const STRIP_CHROMA = 50;

const HUE_STEPS = Array.from({ length: 360 / STRIP_STEP }, (_, k) => k * STRIP_STEP);
const SHIFTS = [...HUE_STEPS, 360].map((h) => [h, offOpposite(h, modelledDeg(h))] as const);

/** For every hue stared at, how far the afterimage lies from the opposite colour: the model's line, the
 *  measured means, and under them the colours themselves, which crowd together below. */
export function HueChart({ hueDeg }: { hueDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => HUES.left + (deg / 360) * (HUES.right - HUES.left);
  const middle = (HUES.top + HUES.bottom) / 2;
  const y = (deg: number) => middle - (deg / HUES.most) * (middle - HUES.top);
  const signed = new Intl.NumberFormat(locale, { signDisplay: "exceptZero" });
  const width = x(STRIP_STEP) - x(0) + 0.3;
  return (
    <svg
      viewBox={`0 0 ${HUES.width} ${HUES.height}`}
      role="img"
      aria-label={t("experiments.afterimage.view_hues")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={13} fontSize={10} className="fill-current">
        {t("experiments.afterimage.hues.axis")}
      </text>
      {TICKS.map((tick) => (
        <g key={tick}>
          <line
            x1={HUES.left}
            y1={y(tick)}
            x2={HUES.right}
            y2={y(tick)}
            stroke="currentColor"
            strokeOpacity={tick === 0 ? 1 : 0.25}
          />
          <text x={HUES.left - 5} y={y(tick) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {`${signed.format(tick)}°`}
          </text>
        </g>
      ))}
      <line
        x1={x(hueDeg)}
        y1={HUES.top}
        x2={x(hueDeg)}
        y2={STRIPS[1].y + 14}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <polyline
        points={SHIFTS.map(([h, off]) => `${x(h).toFixed(1)},${y(off).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      {MEASURED_DEG.map((after, k) => {
        const h = k * MEASURED_STEP_DEG;
        return <circle key={h} cx={x(h)} cy={y(offOpposite(h, after))} r={3} fill={hue(1)} />;
      })}
      {STRIPS.map((strip) => (
        <g key={strip.key}>
          <text x={HUES.left - 5} y={strip.y + 10} fontSize={10} textAnchor="end" className="fill-current">
            {t(`experiments.afterimage.hues.${strip.key}`)}
          </text>
          {HUE_STEPS.map((h) => (
            <rect
              key={h}
              x={x(h)}
              y={strip.y}
              width={width}
              height={14}
              fill={css(screenOf(strip.key === "cross" ? h : modelledDeg(h), STRIP_CHROMA))}
            />
          ))}
        </g>
      ))}
      {[0, 90, 180, 270, 360].map((h) => (
        <text
          key={h}
          x={Math.min(x(h), HUES.width - 14)}
          y={226}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {`${h}°`}
        </text>
      ))}
    </svg>
  );
}

const TIME = { width: 360, height: 134, left: 46, right: 346, top: 22, base: 104 } as const;

/** How the afterimage builds up during the stare and fades after it; the dot is now. */
export function TimeChart({ stareS, lookS, clockS }: { stareS: number; lookS: number; clockS: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const total = stareS + lookS;
  const x = (s: number) => TIME.left + (s / total) * (TIME.right - TIME.left);
  const y = (share: number) => TIME.base - share * (TIME.base - TIME.top);
  const at = (s: number) => strength(Math.min(s, stareS), Math.max(0, s - stareS));
  // The stare's end is a point of its own: between two even steps the peak would be cut off.
  const times = [...Array.from({ length: 121 }, (_, k) => (k * total) / 120), stareS].sort((a, b) => a - b);
  const seconds = (s: number) => `${formatNumber(s, 0, locale)} s`;
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.afterimage.view_time")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={12} fontSize={10} className="fill-current">
        {t("experiments.afterimage.time.axis")}
      </text>
      <line x1={TIME.left} y1={TIME.base} x2={TIME.right} y2={TIME.base} stroke="currentColor" />
      <line x1={TIME.left} y1={TIME.top} x2={TIME.left} y2={TIME.base} stroke="currentColor" />
      <line x1={x(stareS)} y1={TIME.top} x2={x(stareS)} y2={TIME.base} stroke="currentColor" strokeDasharray="3 3" />
      <polyline
        points={times.map((s) => `${x(s).toFixed(1)},${y(at(s)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      <circle cx={x(clockS)} cy={y(at(clockS))} r={4.5} fill={hue(1)} />
      <text x={TIME.left - 4} y={TIME.top + 4} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(100, 0, locale)} %`}
      </text>
      <text x={TIME.left} y={TIME.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
        {seconds(0)}
      </text>
      {x(stareS) - TIME.left > 34 && (
        <text x={x(stareS)} y={TIME.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {seconds(stareS)}
        </text>
      )}
      <text x={TIME.right} y={TIME.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {seconds(total)}
      </text>
    </svg>
  );
}
