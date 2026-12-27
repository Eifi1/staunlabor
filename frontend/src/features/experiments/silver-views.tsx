/**
 * The drawings of the silver spoon: `SceneView` (the spoon in the bath or under the cloth, `SceneLegend` its colours),
 * `LayerView` (the layer in section) and `BalanceView` (where its silver and sulphur end up, by foil and by cloth).
 *
 * Apart from `silver-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `silver-sections.tsx` the text below it. Every number drawn is the port's (`simulate/silver.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, SPOON, type SilverFigures, type Spoon, type Way } from "./simulate/silver";
import { STAGE, VIEW_FRAME } from "./stage";

const ELECTRON_HUE = 0;
const WATER_HUE = 2;
const SULPHUR_HUE = 3;
const CLOTH_HUE = 1;

/** The things' own colours, the same in light and dark: they are what the page is about, not a palette's. */
const SILVER = "#d6d9dc";
const BLACK = "#222022";
const FOIL = "#9ba4ac";
/** The layer's colour at some thicknesses, nm, and mixed between them. */
const TINTS: readonly (readonly [number, readonly [number, number, number]])[] = [
  [0, [214, 217, 220]],
  [25, [214, 178, 74]],
  [55, [138, 74, 44]],
  [85, [62, 84, 128]],
  [130, [34, 32, 34]],
];

function tint(nm: number): string {
  const next = TINTS.findIndex(([at]) => at >= nm);
  if (next < 0) return BLACK;
  const [to, high] = TINTS[next];
  const [from, low] = TINTS[Math.max(0, next - 1)];
  const share = to > from ? (nm - from) / (to - from) : 0;
  return `rgb(${low.map((v, i) => Math.round(v + share * (high[i] - v))).join(",")})`;
}

const SCENE = { width: 420, height: 264 };
/** The spoon's height on the foil, hung up, and on the table under the cloth. */
const SPOON_Y: Record<Way, number> = { foil: 193, apart: 142, polish: 190 };
const BOWL_X = 132;
const FOIL_Y = 215;
const ELECTRONS = [0, 1, 2, 3, 4, 5];
/** How often the electrons go their way, and the cloth there and back, until the layer is gone. */
const ROUNDS = 5;
const IONS = 18;

/** An electron at `u` of its way: along the foil to the spoon's bowl, then up into it. */
function electronAt(u: number): readonly [number, number] {
  if (u < 0.75) return [330 - 180 * (u / 0.75), FOIL_Y];
  const up = (u - 0.75) / 0.25;
  return [150 - 10 * up, FOIL_Y - 22 * up];
}

/** The bath: water in a dish, the foil on its floor. */
function Bath() {
  const hue = useChartHue();
  const zigzag = Array.from({ length: 28 }, (_, i) => `${76 + i * 10},${FOIL_Y + (i % 2 ? 2 : -2)}`).join(" ");
  return (
    <g>
      <path
        d="M53,90 L62,222 Q64,232 74,232 L346,232 Q356,232 358,222 L367,90 Z"
        fill={hue(WATER_HUE)}
        fillOpacity={0.2}
      />
      <path
        d="M50,60 L62,222 Q64,232 74,232 L346,232 Q356,232 358,222 L370,60"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
      />
      <polyline points={zigzag} fill="none" stroke={FOIL} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
}

/** The spoon lying flat, its middle at height `y`. */
function SpoonShape({ y, fill }: { y: number; fill: string }) {
  return (
    <g fill={fill} stroke="currentColor" strokeWidth={1.5}>
      <path
        d={`M170,${y - 6} L298,${y - 5} Q322,${y - 9} 328,${y} Q322,${y + 9} 298,${y + 5} L170,${y + 6} Z`}
        strokeLinejoin="round"
      />
      <ellipse cx={BOWL_X} cy={y} rx={46} ry={20} />
      <ellipse cx={BOWL_X} cy={y} rx={35} ry={13} fill="none" strokeOpacity={0.5} />
    </g>
  );
}

/** The cloth on the spoon, rubbing to and fro, and the black it has taken up. */
function Cloth({ y, part }: { y: number; part: number }) {
  const hue = useChartHue();
  const x = 215 + 95 * Math.sin(2 * Math.PI * ROUNDS * part);
  const crumbs = Math.round(10 * part);
  return (
    <g>
      <rect x={x - 42} y={y - 34} width={84} height={34} rx={10} fill={hue(CLOTH_HUE)} stroke="currentColor" />
      {Array.from({ length: crumbs }, (_, i) => (
        <circle key={i} cx={x - 34 + i * 7.5} cy={y - 7 - (i % 3) * 5} r={2.5} fill={BLACK} />
      ))}
    </g>
  );
}

/**
 * The spoon in salt water on the foil, hung above it, or on the table under the cloth. Its colour is the layer's; electrons run
 * along the foil into it, and the more sulphur has gone into the water, the more dots stand there.
 */
export function SceneView({ spoon, shown, minute }: { spoon: Spoon; shown: SilverFigures; minute: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = SPOON_Y[spoon.way];
  const { part } = shown;
  const flowing = spoon.way === "foil" && part < 1;
  const ions = spoon.way === "foil" ? Math.round(IONS * part) : 0;
  const foot = `${formatNumber(minute, 1, locale)} min · ${formatNumber(shown.left_nm, 0, locale)} nm`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.silver.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {spoon.way === "polish" ? (
        <line x1={50} x2={370} y1={214} y2={214} stroke="currentColor" strokeWidth={4} />
      ) : (
        <Bath />
      )}
      {spoon.way === "apart" && (
        <path d={`M${BOWL_X},16 L${BOWL_X},${y} M290,16 L290,${y}`} stroke="currentColor" strokeWidth={1.5} />
      )}
      <SpoonShape y={y} fill={tint(shown.left_nm)} />
      {spoon.way === "polish" && <Cloth y={y} part={part} />}
      {Array.from({ length: ions }, (_, i) => (
        <circle
          key={i}
          cx={80 + ((i * 0.618034) % 1) * 260}
          cy={104 + ((i * 0.381966 + i * i * 0.13) % 1) * 56}
          r={4.5}
          fill={hue(SULPHUR_HUE)}
        />
      ))}
      {flowing &&
        ELECTRONS.map((i) => {
          const [cx, cy] = electronAt((part * ROUNDS + i / ELECTRONS.length) % 1);
          return <circle key={i} cx={cx} cy={cy} r={4} fill={hue(ELECTRON_HUE)} stroke="currentColor" />;
        })}
      <text x={210} y={254} fontSize={13} textAnchor="middle" className="fill-current">
        {foot}
      </text>
    </svg>
  );
}

/** What the colours stand for: under the drawing, where words of any length have room. */
function Legend({ entries }: { entries: { key: string; words: string; colour: string }[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {entries.map(({ key, words, colour }) => (
        <li key={key} className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="size-3 shrink-0" aria-hidden>
            <rect x={0.5} y={0.5} width={11} height={11} fill={colour} stroke="currentColor" />
          </svg>
          {words}
        </li>
      ))}
    </ul>
  );
}

/** The scene's colours in words, under the drawing; the preview goes without. */
export function SceneLegend({ way }: { way: Way }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const part = (key: string, colour: string) => ({ key, words: t(`experiments.silver.parts.${key}`), colour });
  if (way === "polish") return <Legend entries={[part("crumbs", BLACK)]} />;
  if (way === "apart") return <Legend entries={[part("foil", FOIL)]} />;
  return (
    <Legend entries={[part("foil", FOIL), part("electron", hue(ELECTRON_HUE)), part("sulphide", hue(SULPHUR_HUE))]} />
  );
}

/** The section in its own units: the silver's surface, and a nanometre's height, so that the thickest layer fits. */
const SECTION = { width: 360, height: 176, left: 66, right: 344, surface: 132, floor: 164, perNm: 0.25 };
/** The pores: holes of this radius in squares of this side take 40 % of the area, as the model's (the engine's test). */
const PORE = { side: 9, r: 3.2 };

/** The layer on the spoon's silver in section: what is black, and with the foil what has become silver with holes. */
export function LayerView({ spoon, shown }: { spoon: Spoon; shown: SilverFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, surface, floor, perNm } = SECTION;
  const wide = right - left;
  const black = shown.left_nm * perNm;
  const porous = spoon.way === "foil" ? spoon.layer_nm * shown.part * perNm : 0;
  const words = (key: string) => t(`experiments.silver.layer.${key}`);
  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${SECTION.width} ${SECTION.height}`}
        role="img"
        aria-label={t("experiments.silver.view_layer")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <defs>
          <pattern
            id="silver-pores"
            patternUnits="userSpaceOnUse"
            x={left}
            y={surface}
            width={PORE.side}
            height={PORE.side}
          >
            <rect width={PORE.side} height={PORE.side} fill={SILVER} />
            <circle cx={PORE.side / 2} cy={PORE.side / 2} r={PORE.r} fill="#5d6268" />
          </pattern>
        </defs>
        <rect x={left} y={surface} width={wide} height={floor - surface} fill={SILVER} />
        <rect x={left} y={surface - porous} width={wide} height={porous} fill="url(#silver-pores)" />
        <rect x={left} y={surface - porous - black} width={wide} height={black} fill={BLACK} />
        <path
          d={`M${left},${surface - porous - black} L${left},${floor} L${right},${floor} L${right},${surface - porous - black} Z`}
          fill="none"
          stroke="currentColor"
        />
        <path
          d={`M54,${surface - 100 * perNm} L60,${surface - 100 * perNm} M57,${surface - 100 * perNm} L57,${surface} M54,${surface} L60,${surface}`}
          stroke="currentColor"
          strokeWidth={1.5}
        />
        <text x={50} y={surface - 8} fontSize={11} textAnchor="end" className="fill-current">
          {`${formatNumber(100, 0, locale)} nm`}
        </text>
      </svg>
      <Legend
        entries={[
          { key: "black", words: words("black"), colour: BLACK },
          { key: "porous", words: words("porous"), colour: "#a5aaaf" },
          { key: "solid", words: words("solid"), colour: SILVER },
        ]}
      />
    </div>
  );
}

/** The bars in their own units: milligrams, past the layer's 14.5. */
const BAR = { width: 360, height: 132, left: 14, right: 340, most: 15, h: 22 };

/** The page's first layer, weighed at the end: by foil its silver stays and its sulphur goes; by cloth all of it goes. */
export function BalanceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = figures(SPOON, SPOON.minutes);
  const { left, right, most, h } = BAR;
  const x = (mg: number) => left + (mg / most) * (right - left);
  const words = (key: string, mg?: string) => t(`experiments.silver.balance.${key}`, { mg });
  const mg = formatNumber(end.bound_mg, 1, locale);
  return (
    <div className="space-y-2">
      <svg
        viewBox={`0 0 ${BAR.width} ${BAR.height}`}
        role="img"
        aria-label={t("experiments.silver.view_balance")}
        className={`${VIEW_FRAME} ${STAGE.wide}`}
      >
        <g fontSize={12} className="fill-current">
          <text x={left} y={16}>
            {words("foil", mg)}
          </text>
          <text x={left} y={64}>
            {words("cloth", mg)}
          </text>
        </g>
        <g stroke="currentColor">
          <rect x={left} y={22} width={x(end.silver_mg) - left} height={h} fill={SILVER} />
          <rect x={x(end.silver_mg)} y={22} width={x(end.sulphur_mg) - left} height={h} fill={hue(SULPHUR_HUE)} />
          <rect x={left} y={70} width={x(end.tarnish_mg) - left} height={h} fill={BLACK} />
          <line x1={left} x2={right} y1={98} y2={98} />
        </g>
        <g fontSize={11} className="fill-current">
          {[0, 5, 10, 15].map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} x2={x(tick)} y1={98} y2={103} stroke="currentColor" />
              <text x={x(tick)} y={118} textAnchor="middle">
                {tick === most ? `${formatNumber(tick, 0, locale)} ${words("axis")}` : formatNumber(tick, 0, locale)}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <Legend
        entries={[
          { key: "silver", words: words("silver"), colour: SILVER },
          { key: "sulphur", words: words("sulphur"), colour: hue(SULPHUR_HUE) },
          { key: "gone", words: words("gone"), colour: BLACK },
        ]}
      />
    </div>
  );
}
