/**
 * The drawings of the rope into space's page: `RopeView`, `StressChart`, `TaperChart`. The page
 * (`spaceelevator-page.tsx`) holds the state and the play, `spaceelevator-sections.tsx` the text below it. Every number
 * drawn is the port's (`simulate/spaceelevator.ts`).
 */

import { useTranslation } from "react-i18next";
import { superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  areaRatio,
  BALANCE_KM,
  figures,
  G0,
  GEO_KM,
  RADIUS_M,
  workJKg,
  type Figures,
  type Rope,
} from "./simulate/spaceelevator";
import { amount, MATERIALS, written } from "./spaceelevator-words";
import { STAGE, VIEW_FRAME } from "./stage";

const ROPE_HUE = 2;
const PULL_HUE = 4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const place = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The scene in its own units: where the ground is, kilometres a unit, the rope's line, its half width at the foot and
 *  the half width at which the drawing cuts it off. */
const SCENE = { width: 560, height: 306, ground: 58, km: 300, axis: 146, foot: 2.5, most: 62 };
const SLICES = 240;

const across = (km: number) => SCENE.ground + km / SCENE.km;

/** The rope as a ribbon as wide as its cross-section is large, cut off where it would leave the drawing. */
function Ribbon({ rope }: { rope: Rope }) {
  const hue = useChartHue();
  const { axis, foot, most } = SCENE;
  const slices = Array.from({ length: SLICES + 1 }, (_, k) => {
    const km = (rope.top_km * k) / SLICES;
    const half = foot * areaRatio(rope, km);
    return { x: across(km), half: Math.min(half, most), cut: half > most };
  });
  const upper = slices.map(({ x, half }) => place(x, axis - half));
  const lower = slices.map(({ x, half }) => place(x, axis + half)).reverse();
  const cut = slices.filter((slice) => slice.cut);
  return (
    <g>
      <polygon points={[...upper, ...lower].join(" ")} fill={hue(ROPE_HUE)} fillOpacity={0.55} />
      {cut.length > 0 &&
        [axis - most, axis + most].map((y) => (
          <line
            key={y}
            x1={cut[0].x}
            y1={y}
            x2={cut[cut.length - 1].x}
            y2={y}
            stroke="currentColor"
            strokeWidth={2.5}
            strokeDasharray="6 4"
          />
        ))}
    </g>
  );
}

/** The cabin on the rope, the way it is pulled (none where nothing pulls), and what it weighs there. */
function Cabin({ rope, shown }: { rope: Rope; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = across(rope.place_km);
  const { axis, most } = SCENE;
  const y = axis + most + 14;
  const per = 100 * shown.felt;
  const way = Math.abs(per) < 0.05 ? 0 : per > 0 ? -1 : 1;
  const words = t(`experiments.spaceelevator.scene.${way === 0 ? "floats" : way < 0 ? "falls" : "flung"}`, {
    km: formatNumber(rope.place_km, 0, locale),
    pct: formatNumber(Math.abs(per), 1, locale),
  });
  return (
    <g>
      <line x1={x} y1={axis} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.6} />
      <rect
        x={x - 5}
        y={axis - 7}
        width={10}
        height={14}
        rx={2}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      {way !== 0 && (
        <g stroke={hue(PULL_HUE)} fill={hue(PULL_HUE)}>
          <line x1={x} y1={y} x2={x + way * 16} y2={y} strokeWidth={3} />
          <path d={`M${x + way * 24},${y} l${-way * 9},-5 l0,10 Z`} stroke="none" />
        </g>
      )}
      <text x={clamp(x, 190, 370)} y={y + 24} fontSize={13} textAnchor="middle" className="fill-current">
        {words}
      </text>
    </g>
  );
}

/** The Earth at its true size beside the rope, the geostationary orbit and the counterweight at the rope's end. */
function Places({ rope }: { rope: Rope }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { ground, km, axis, most } = SCENE;
  const radius = RADIUS_M / 1000 / km;
  const [orbit, end] = [across(GEO_KM), across(rope.top_km)];
  // On a short rope the weight's word stands right of the orbit's line, not across it.
  const near = end < 400;
  // Close above the rope's end, over the widest part of the rope the word stands above.
  const under = Array.from({ length: 21 }, (_, k) => rope.top_km - (near ? 0 : (k / 20) * 95 * km));
  const half = Math.min(most, SCENE.foot * Math.max(...under.map((at) => areaRatio(rope, at))));
  return (
    <g>
      <circle
        cx={ground - radius}
        cy={axis}
        r={radius}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={ground - radius} y={axis + radius + 16} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.spaceelevator.scene.earth")}
      </text>
      <line
        x1={orbit}
        y1={29}
        x2={orbit}
        y2={axis + most + 6}
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeDasharray="4 4"
      />
      <text x={orbit} y={22} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.spaceelevator.scene.orbit", { km: formatNumber(GEO_KM, 0, locale) })}
      </text>
      <rect x={end - 8} y={axis - 8} width={16} height={16} className="fill-current" />
      <text
        x={near ? end - 8 : Math.min(end + 8, 552)}
        y={axis - Math.max(8, half) - 9}
        fontSize={13}
        textAnchor={near ? "start" : "end"}
        className="fill-current"
      >
        {t("experiments.spaceelevator.scene.weight")}
      </text>
    </g>
  );
}

/**
 * The rope from the ground outwards, its length and the Earth to scale: a ribbon as wide as its cross-section, thickest in
 * the geostationary orbit, the counterweight at its end, and the cabin with the way it is pulled.
 */
export function RopeView({ rope, shown }: { rope: Rope; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, ground } = SCENE;
  const foot = height - 26;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.spaceelevator.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ribbon rope={rope} />
      <Places rope={rope} />
      <Cabin rope={rope} shown={shown} />
      <text x={552} y={22} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.spaceelevator.scene.taper", { times: written(amount(shown.taper, ""), locale) })}
      </text>
      <line x1={ground} y1={foot} x2={across(BALANCE_KM)} y2={foot} stroke="currentColor" strokeOpacity={0.6} />
      {[0, 50_000, 100_000].map((km) => (
        <g key={km}>
          <line x1={across(km)} y1={foot - 4} x2={across(km)} y2={foot + 4} stroke="currentColor" />
          <text x={across(km)} y={foot + 18} fontSize={12} textAnchor="middle" className="fill-current">
            {`${formatNumber(km, 0, locale)} km`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame in its own units. */
const CHART = { width: 320, height: 192, left: 34, right: 308, top: 26, base: 156 };

/**
 * The stress in an evenly thick rope of the same material along its height, greatest in the geostationary orbit, against
 * what it may bear (dashed). Where the curve is above that line, in the other colour, the rope tears.
 */
export function StressChart({ rope, shown }: { rope: Rope; shown: Figures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.spaceelevator.chart.${key}`, o);
  const most = 1.08 * Math.max(shown.even_gpa, shown.work_gpa);
  const x = (km: number) => CHART.left + (km / BALANCE_KM) * (CHART.right - CHART.left);
  const y = (gpa: number) => CHART.base - (gpa / most) * (CHART.base - CHART.top);
  const points = Array.from({ length: 401 }, (_, k) => {
    const km = (BALANCE_KM * k) / 400;
    return { km, gpa: (rope.density * workJKg(km)) / 1e9 };
  });
  const line = (part: typeof points) => part.map(({ km, gpa }) => place(x(km), y(gpa))).join(" ");
  const torn = points.filter(({ gpa }) => gpa > shown.work_gpa);
  const bears = y(shown.work_gpa);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spaceelevator.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.left} y2={CHART.top} stroke="currentColor" />
      <polyline points={line(points)} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2.2} />
      {torn.length > 1 && <polyline points={line(torn)} fill="none" stroke={hue(PULL_HUE)} strokeWidth={3} />}
      <line x1={CHART.left} y1={bears} x2={CHART.right} y2={bears} stroke="currentColor" strokeDasharray="5 3" />
      {[0, shown.even_gpa].map((gpa) => (
        <text key={gpa} x={CHART.left - 4} y={y(gpa) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(gpa, 0, locale)}
        </text>
      ))}
      {[0, 50, 100].map((k) => (
        <text key={k} x={x(1000 * k)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {k}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("stress")}
      </text>
      <text x={CHART.right} y={12} fontSize={9} textAnchor="end" className="fill-current">
        {c("bears", { gpa: formatNumber(shown.work_gpa, 1, locale) })}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("height")}
      </text>
    </svg>
  );
}

/** The trick's frame: the breaking lengths at its ends, km, and the digits at its top. */
const TAPER = { width: 320, height: 192, left: 34, right: 308, top: 26, base: 156, from: 40, to: 60_000, most: 40 };
/** Where a material's name is written beside its dot. */
const NOTES: Record<string, { dx: number; dy: number }> = {
  steel: { dx: 8, dy: 3 },
  kevlar: { dx: 8, dy: -2 },
  bundle: { dx: -10, dy: -24 },
  hoped: { dx: -36, dy: -9 },
};

/**
 * The rope's ratio of cross-sections over the material's breaking length, the ratio in powers of ten: thirty-three of
 * them for steel, under one for nanotubes. The dots are the page's four materials, loaded to what they can bear.
 */
export function TaperChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.spaceelevator.taper.${key}`);
  const { left, right, top, base, from, to, most } = TAPER;
  const x = (km: number) => left + (Math.log(km / from) / Math.log(to / from)) * (right - left);
  const y = (digits: number) => base - (digits / most) * (base - top);
  const digitsAt = (km: number) => workJKg(GEO_KM) / (G0 * 1000 * km) / Math.LN10;
  const curve = Array.from({ length: 161 }, (_, k) => from * (to / from) ** (k / 160))
    .filter((km) => digitsAt(km) <= most)
    .map((km) => place(x(km), y(digitsAt(km))));
  const dots = MATERIALS.map(({ key, strength_gpa, density }) => {
    const { breaking_km, taper } = figures({
      strength_gpa,
      density,
      margin: 1,
      load_t: 1,
      top_km: 100_000,
      place_km: 0,
    });
    return { key, at: x(breaking_km), up: y(Math.log10(taper)) };
  });
  return (
    <svg
      viewBox={`0 0 ${TAPER.width} ${TAPER.height}`}
      role="img"
      aria-label={t("experiments.spaceelevator.view_taper")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={left} y2={top} stroke="currentColor" />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(ROPE_HUE)} strokeWidth={2} />
      {dots.map(({ key, at, up }) => (
        <g key={key}>
          {key === "bundle" && <line x1={at} y1={up} x2={at} y2={up - 21} stroke="currentColor" strokeOpacity={0.5} />}
          <circle cx={at} cy={up} r={3.6} fill={hue(PULL_HUE)} />
          <text x={at + NOTES[key].dx} y={up + NOTES[key].dy} fontSize={9} className="fill-current">
            {t(`experiments.spaceelevator.play.${key}`)}
          </text>
        </g>
      ))}
      {[0, 10, 20, 30, 40].map((k) => (
        <text key={k} x={left - 4} y={y(k) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {k === 0 ? "1" : `10${superscriptNumber(k)}`}
        </text>
      ))}
      {[100, 1000, 10_000].map((km) => (
        <text key={km} x={x(km)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(km, 0, locale)}
        </text>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("ratio")}
      </text>
      <text x={right} y={TAPER.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("length")}
      </text>
    </svg>
  );
}
