/**
 * The drawings of the cricket thermometer's page: `CricketView`, `RateChart`, `RecipeView`.
 *
 * Apart from `cricket-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `cricket-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/cricket.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  celsius,
  chirps,
  COLDEST_F,
  MEASURED,
  rateMin,
  RECIPES,
  steadyMin,
  TEMP_C,
  type CricketFigures,
  type Setup,
  type Singer,
} from "./simulate/cricket";
import { STAGE, VIEW_FRAME } from "./stage";

const SONG_HUE = 4;
const WARM_HUE = 1;

/** The scene in its own units: the thermometer's tube, the dots' first place, step and row, the time's bar. */
const SCENE = { width: 560, height: 260 };
const TUBE = { x: 520, top: 34, base: 180, bulb: 12 };
const DOTS = { x: 332, y: 56, step: 14, row: 10 };
const BAR = { x: 14, y: 240, width: 532, height: 7 };
/** The arcs by the wing while a chirp sounds: their middle, and how far out each stands. */
const ARCS = { x: 118, y: 112, radii: [62, 78, 94] };

/** The cricket on its twig, seen from the side: its wings stand up while it sings, tilted while a chirp sounds. */
function Cricket({ sounding }: { sounding: boolean }) {
  const hue = useChartHue();
  const { x, y, radii } = ARCS;
  const at = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
  };
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M0,216 C90,204 210,210 322,196" strokeWidth={6} strokeOpacity={0.5} />
      <path d="M262,201 C276,222 306,226 324,216 C308,200 282,196 262,201 Z" strokeWidth={1.5} strokeOpacity={0.6} />
      <path d="M126,180 L90,138 L78,206" strokeWidth={3} />
      <path d="M152,186 L142,208 M176,186 L182,207 M192,182 L206,204" strokeWidth={2.5} />
      <path d="M212,168 C240,128 268,112 302,112 M213,171 C250,150 278,146 306,152" strokeWidth={1.5} />
      <ellipse cx={152} cy={178} rx={54} ry={11} fill="var(--bg-surface-2)" strokeWidth={2.5} />
      <circle cx={208} cy={176} r={10} fill="var(--bg-surface-2)" strokeWidth={2.5} />
      <circle cx={212} cy={174} r={2} className="fill-current" stroke="none" />
      <path
        d="M156,170 C158,128 142,82 118,76 C96,78 104,136 134,172 Z"
        transform={`rotate(${sounding ? 5 : 0} 146 170)`}
        fill={hue(SONG_HUE)}
        fillOpacity={0.35}
        stroke={hue(SONG_HUE)}
        strokeWidth={2.5}
      />
      {sounding &&
        radii.map((r) => (
          <path
            key={r}
            d={`M${at(r, 190)} A${r},${r} 0 0 1 ${at(r, 260)}`}
            stroke={hue(SONG_HUE)}
            strokeOpacity={0.8}
            strokeWidth={2.5}
          />
        ))}
    </g>
  );
}

/** The thermometer, its column at the evening's temperature; covered, a question mark in its place. */
function Thermometer({ temp, covered }: { temp: number; covered: boolean }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { x, top, base, bulb } = TUBE;
  const y = (c: number) => base - 8 - ((c - TEMP_C[0]) / (TEMP_C[1] - TEMP_C[0])) * (base - top - 16);
  return (
    <g>
      <rect x={x - 6} y={top} width={12} height={base - top} rx={6} fill="none" stroke="currentColor" strokeWidth={2} />
      {[10, 20, 30].map((c) => (
        <line key={c} x1={x - 16} y1={y(c)} x2={x - 9} y2={y(c)} stroke="currentColor" strokeWidth={1.5} />
      ))}
      {!covered && <line x1={x} y1={base} x2={x} y2={y(temp)} stroke={hue(WARM_HUE)} strokeWidth={6} />}
      <circle
        cx={x}
        cy={base + 8}
        r={bulb}
        fill={covered ? "var(--bg-surface-2)" : hue(WARM_HUE)}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={x} y={24} fontSize={18} textAnchor="middle" className="fill-current">
        {covered ? "?" : `${formatNumber(temp, 1, locale)} °C`}
      </text>
    </g>
  );
}

/**
 * The cricket on its twig `seconds` after the count began: arcs at its wing while a chirp sounds, a dot for
 * every chirp counted and their number, the thermometer, and the counting time as a bar. `hidden`: an unknown
 * evening still being counted, with neither dots nor number nor temperature.
 */
export function CricketView({
  setup,
  shown,
  seconds,
  hidden = false,
}: {
  setup: Setup;
  shown: CricketFigures;
  seconds: number;
  hidden?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const long = RECIPES[setup.recipe][0];
  const count = chirps(shown.rate_min, seconds);
  // How long ago the last chirp began: the k-th begins k − ½ gaps after the start.
  const since = count > 0 ? seconds - ((count - 0.5) * 60) / shown.rate_min : Infinity;
  const sounding = seconds < long && since * shown.pulse_rate_s < shown.pulses;
  const digits = Number.isInteger(long) ? 0 : 1;
  const { x, y, step, row } = DOTS;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cricket.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Cricket sounding={sounding} />
      <text x={x - 6} y={36} fontSize={24} fontWeight={600} className="fill-current">
        {hidden ? "?" : count}
      </text>
      {!hidden &&
        Array.from({ length: count }, (_, k) => (
          <circle key={k} cx={x + (k % row) * step} cy={y + Math.floor(k / row) * step} r={4.5} fill={hue(SONG_HUE)} />
        ))}
      <Thermometer temp={setup.temp_c} covered={hidden} />
      <text x={BAR.x + BAR.width} y={231} fontSize={18} textAnchor="end" className="fill-current">
        {`${formatNumber(seconds, 1, locale)} / ${formatNumber(long, digits, locale)} s`}
      </text>
      <rect {...BAR} rx={3.5} className="fill-current" fillOpacity={0.15} />
      <rect {...BAR} width={(BAR.width * seconds) / long} rx={3.5} fill={hue(SONG_HUE)} />
    </svg>
  );
}

/** The chart's frame, in its own units, and the most chirps a minute it shows. */
const CHART = { width: 320, height: 188, left: 32, right: 262, top: 24, base: 158, most: 300 };
const SINGERS: readonly Singer[] = ["west", "east", "riley"];

/** The three crickets' lines over the temperature, the chosen one bold, with Walker's recordings as rings, the
 *  curve with a fixed Q10 dashed, and a dot for the evening once it is known and the cricket sings. */
export function RateChart({ setup, shown, hidden }: { setup: Setup; shown: CricketFigures; hidden: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, top, base, most } = CHART;
  const [coldest, warmest] = [celsius(COLDEST_F), TEMP_C[1]];
  const x = (c: number) => left + ((c - TEMP_C[0]) / (warmest - TEMP_C[0])) * (right - left);
  const y = (n: number) => base - (n / most) * (base - top);
  const curve = Array.from({ length: 53 }, (_, k) => coldest + (k / 52) * (warmest - coldest))
    .map((c) => [c, steadyMin(setup.singer, c)] as const)
    .filter(([, n]) => n <= most);
  const word = (key: string) => t(`experiments.cricket.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cricket.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {MEASURED.map(([f, n], k) => (
        <circle key={k} cx={x(celsius(f))} cy={y(n)} r={2} fill="none" stroke="currentColor" strokeWidth={0.8} />
      ))}
      <polyline
        points={curve.map(([c, n]) => `${x(c).toFixed(1)},${y(n).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(WARM_HUE)}
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {SINGERS.map((singer) => {
        const chosen = singer === setup.singer;
        const end = y(rateMin(singer, warmest));
        return (
          <g key={singer} opacity={chosen ? 1 : 0.55}>
            <line
              x1={x(coldest)}
              y1={y(rateMin(singer, coldest))}
              x2={right}
              y2={end}
              stroke={chosen ? hue(SONG_HUE) : "currentColor"}
              strokeWidth={chosen ? 2.5 : 1}
            />
            <text x={right + 5} y={end + 3} fontSize={9} fontWeight={chosen ? 600 : 400} className="fill-current">
              {word(singer)}
            </text>
          </g>
        );
      })}
      {shown.sings && !hidden && (
        <circle cx={x(setup.temp_c)} cy={y(shown.rate_min)} r={4.5} fill={hue(SONG_HUE)} stroke="currentColor" />
      )}
      <g fontSize={9} className="fill-current">
        <text x={4} y={12}>
          {word("up")}
        </text>
        {[0, 100, 200, 300].map((n) => (
          <text key={n} x={left - 4} y={y(n) + 3} textAnchor="end">
            {n}
          </text>
        ))}
        {[10, 20, 30].map((c) => (
          <text key={c} x={x(c)} y={base + 11} textAnchor="middle">
            {c}
          </text>
        ))}
        <text x={right} y={CHART.height - 5} textAnchor="end">
          {word("along")}
        </text>
      </g>
    </svg>
  );
}

/** The recipe drawn as a scale: ten units a degree from `x`, its line at `y`; the example's temperature. */
const SCALE = { width: 330, height: 92, x: 15, y: 60, degree: 10, temp_c: 20 };

/** Why one adds a number: the scale from naught, five degrees that are added, then a dot a chirp up to 20 °C. */
export function RecipeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, degree, temp_c } = SCALE;
  const [seconds, add] = RECIPES.celsius;
  const count = chirps(rateMin("east", temp_c), seconds);
  const at = (c: number) => x + c * degree;
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.cricket.view_recipe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={at(0)} y={y - 18} width={add * degree} height={14} rx={3} fill={hue(WARM_HUE)} fillOpacity={0.5} />
      {Array.from({ length: count }, (_, k) => (
        <circle key={k} cx={at(add + k + 0.5)} cy={y - 11} r={4} fill={hue(SONG_HUE)} />
      ))}
      <line x1={at(0)} y1={y} x2={at(30)} y2={y} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={at(add / 2)} y={y - 26}>
          {`+ ${add}`}
        </text>
        <text x={at(add + count / 2)} y={y - 26}>
          {t("experiments.cricket.recipe.count", { n: String(count), s: formatNumber(seconds, 0, locale) })}
        </text>
        {[0, 10, 20, 30].map((c) => (
          <g key={c}>
            <line x1={at(c)} y1={y} x2={at(c)} y2={y + 6} stroke="currentColor" />
            <text x={at(c)} y={y + 20}>
              {c === temp_c ? `${c} °C` : c}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
