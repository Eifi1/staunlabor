/**
 * The drawings of the cogwheel page: `LightView` and `TurnsChart`.
 *
 * Apart from `lightcogwheel-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `lightcogwheel-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/lightcogwheel.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DARK_PCT,
  FIZEAU_MOST,
  TURNS,
  corners,
  figures,
  film,
  type Film,
  type Setup,
  type Stretch,
} from "./simulate/lightcogwheel";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The light on its way out; what comes back has the chart's own colour. */
const LAMP = "#f59e0b";
/** The night in the telescope and the star in it, the same in light and dark. */
const NIGHT = "#0b1020";
const STAR = "#fef3c7";

/** One digit, as the turns' and the way's sliders step; a way of 8.633 km, as Fizeau has it, all of its three. */
export const stepDigits = (value: number) => (Math.abs(10 * value - Math.round(10 * value)) < 1e-6 ? 1 : 3);

/** The scene in its own units: the wheel's rim unrolled into a strip, the beam at `beam`, its two ways `lane` above and below it. */
const VIEW = { width: 360, height: 226, beam: 98, lane: 3.5, thick: 5 } as const;
const WHEEL = { left: 122, right: 136, top: 28, bottom: 164, pitch: 56 } as const;
const MIRROR = 334;
const LAMP_AT = { x: 78, y: 40 } as const;
const SKY = { x: 42, y: 186, r: 30, words: 84 } as const;

/** The teeth from the strip's top to its bottom, moving down: a gap stands in the beam for the first half of each whole of `passed`. */
function Teeth({ passed }: { passed: number }) {
  const { beam } = VIEW;
  const { pitch, top, bottom, left, right } = WHEEL;
  const phase = passed - Math.floor(passed);
  const teeth = [-3, -2, -1, 0, 1, 2, 3]
    .map((k) => ({ k, from: beam - (k + 1 - phase) * pitch, to: beam - (k + 0.5 - phase) * pitch }))
    .map(({ k, from, to }) => ({ k, from: Math.max(top, from), to: Math.min(bottom, to) }))
    .filter(({ from, to }) => to > from);
  return (
    <g>
      <path d={`M${left},${top} V${bottom} M${right},${top} V${bottom}`} stroke="currentColor" strokeOpacity={0.35} />
      {teeth.map(({ k, from, to }) => (
        <rect
          key={k}
          data-testid="tooth"
          x={left}
          y={from}
          width={right - left}
          height={to - from}
          fill="var(--text-primary)"
        />
      ))}
      <path d={`M${right + 10},36 V58 m-4,-6 l4,6 l4,-6`} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** The light between wheel and mirror, going out above and coming back below, and what passes the wheel to the eye. */
function Light({ now }: { now: Film }) {
  const hue = useChartHue();
  const { beam, lane, thick } = VIEW;
  const at = (share: number) => WHEEL.right + (MIRROR - WHEEL.right) * share;
  const stretch = (y: number, colour: string, name: string) => {
    const drawn = ([from, to]: Stretch, k: number) => (
      <path key={k} data-testid={name} d={`M${at(from)},${y} H${at(to)}`} stroke={colour} strokeWidth={thick} />
    );
    return drawn;
  };
  return (
    <g fill="none">
      <path
        d={`M${LAMP_AT.x},${LAMP_AT.y} V${beam - lane} H${WHEEL.left}`}
        stroke={LAMP}
        strokeWidth={thick}
        strokeLinejoin="round"
      />
      {now.out.map(stretch(beam - lane, LAMP, "out"))}
      {now.back.map(stretch(beam + lane, hue(0), "back"))}
      {now.seen && (
        <path data-testid="seen" d={`M${WHEEL.left},${beam + lane} H36`} stroke={hue(0)} strokeWidth={thick} />
      )}
    </g>
  );
}

/** Lamp, tilted glass, eye and mirror, with their names and the way. */
function Things({ distance }: { distance: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.lightcogwheel.scene.${key}`);
  const { beam, lane } = VIEW;
  const ink = "var(--text-primary)";
  return (
    <g fontSize={13} className="fill-current">
      <circle cx={LAMP_AT.x} cy={LAMP_AT.y} r={9} fill={LAMP} stroke={ink} />
      <text x={LAMP_AT.x - 14} y={LAMP_AT.y + 4} textAnchor="end">
        {s("lamp")}
      </text>
      <path d={`M${LAMP_AT.x - 11},${beam - 14} l22,22`} stroke={ink} strokeWidth={2} strokeOpacity={0.7} />
      <path
        d={`M8,${beam + lane} Q22,${beam - 9} 36,${beam + lane} Q22,${beam + 16} 8,${beam + lane} Z`}
        fill="none"
        stroke={ink}
        strokeWidth={1.5}
      />
      <circle cx={25} cy={beam + lane} r={4.5} fill={ink} />
      <text x={24} y={beam - 14} textAnchor="middle">
        {s("eye")}
      </text>
      <text x={(WHEEL.left + WHEEL.right) / 2} y={18} textAnchor="middle">
        {s("wheel")}
      </text>
      <rect x={MIRROR} y={beam - 26} width={8} height={52} fill={ink} fillOpacity={0.6} />
      <text x={VIEW.width - 8} y={beam - 38} textAnchor="end">
        {s("mirror")}
      </text>
      <text x={WHEEL.right + 10} y={beam - 12}>
        {s("out")}
      </text>
      <text x={WHEEL.right + 10} y={beam + 19}>
        {s("back")}
      </text>
      <path
        d={`M${WHEEL.right},${beam + 30} H${MIRROR} m0,-4 v8 M${WHEEL.right},${beam + 26} v8`}
        stroke="currentColor"
      />
      <text x={(WHEEL.right + MIRROR) / 2} y={beam + 46} textAnchor="middle" fontWeight={600} fill={ink}>
        {`${formatNumber(distance, stepDigits(distance), locale)}${NBSP}km`}
      </text>
    </g>
  );
}

/** The wheel's rim, the light under way between it and the mirror once `passed` gaps have gone by, and the star the eye sees. */
export function LightView({ setup, passed }: { setup: Setup; passed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { brightness_pct: brightness } = figures(setup);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.lightcogwheel.view_light")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Light now={film(setup, passed)} />
      <Teeth passed={passed} />
      <Things distance={setup.distance_km} />
      <circle cx={SKY.x} cy={SKY.y} r={SKY.r} fill={NIGHT} stroke="currentColor" />
      <g data-testid="star" fill={STAR} opacity={brightness / 100}>
        <circle cx={SKY.x} cy={SKY.y} r={11} fillOpacity={0.35} />
        <circle cx={SKY.x} cy={SKY.y} r={5} />
      </g>
      <g fontSize={13} className="fill-current">
        <text x={SKY.words} y={182}>
          {t("experiments.lightcogwheel.scene.star", { brightness: formatNumber(brightness, 0, locale) })}
        </text>
        <text x={SKY.words} y={202} fontWeight={600} fill="var(--text-primary)">
          {t("experiments.lightcogwheel.scene.turns", { turns: formatNumber(setup.turns, 1, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The chart in its own units: the turns a second along, the brightness up, per cent. */
const CHART = { width: 360, height: 214, left: 40, right: 346, top: 48, base: 160 } as const;
const along = (turns: number) => CHART.left + ((CHART.right - CHART.left) * turns) / TURNS[1];
const up = (pct: number) => CHART.base - ((CHART.base - CHART.top) * pct) / 100;

/** The brightness over the turns, the strip the eye takes for dark, how fast Fizeau's wheel went, and the reader's place. */
export function TurnsChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.lightcogwheel.chart.${key}`, values);
  const line = corners(setup)
    .map(({ turns, brightness_pct: pct }, k) => `${k ? "L" : "M"}${along(turns).toFixed(2)},${up(pct).toFixed(2)}`)
    .join(" ");
  const fizeau = along(FIZEAU_MOST);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lightcogwheel.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={up(DARK_PCT)}
        width={CHART.right - CHART.left}
        height={CHART.base - up(DARK_PCT)}
        fill="currentColor"
        fillOpacity={0.35}
      />
      <g fontSize={13} className="fill-current">
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0, 50, 100].map((pct) => (
          <text key={pct} x={CHART.left - 6} y={up(pct) + 4.5} textAnchor="end">
            {formatNumber(pct, 0, locale)}
          </text>
        ))}
        {[0, 15, 30, 45, 60, 75, 90].map((turns) => (
          <text key={turns} x={along(turns)} y={CHART.base + 20} textAnchor="middle">
            {formatNumber(turns, 0, locale)}
          </text>
        ))}
        <path d={`M${fizeau},${CHART.top - 8} V${CHART.base}`} stroke="currentColor" strokeDasharray="5 4" />
        <text x={fizeau + 6} y={CHART.top - 8}>
          {c("fizeau", { most: formatNumber(FIZEAU_MOST, 0, locale) })}
        </text>
        <text x={8} y={20}>
          {c("up")}
        </text>
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 42} textAnchor="middle">
          {c("along")}
        </text>
      </g>
      <path data-testid="curve" d={line} fill="none" stroke={hue(0)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle
        data-testid="here"
        cx={along(setup.turns)}
        cy={up(figures(setup).brightness_pct)}
        r={6}
        fill={LAMP}
        stroke="var(--text-primary)"
      />
    </svg>
  );
}
