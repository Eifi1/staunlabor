/**
 * The drawings of the page of the drop that defies the hammer: `DropView`, `StressChart` and `SkinView`.
 *
 * Apart from `glasstear-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `glasstear-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/glasstear.ts`); the
 * shades, the drop's outline between head and tail and the flying pieces are drawn freely.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { FREEZE_C, HOT_C, ROD_SHARE, SHELLS, type Moment, type Setup } from "./simulate/glasstear";
import { STAGE, VIEW_FRAME } from "./stage";

/** Where the drop was struck and how far the break has run through it, 0 to 1; `bursts` false: the crack stays where it is. */
export interface Hit {
  place: "head" | "tail";
  bursts: boolean;
  share: number;
}

type Shade = readonly [number, number, number];
const GLASS: Shade = [196, 212, 216];
const SQUEEZED: Shade = [38, 104, 184];
const PULLED: Shade = [214, 96, 38];
const DULL_RED: Shade = [150, 40, 24];
const YELLOW: Shade = [255, 206, 92];
/** The stress at which a shade is at its fullest, MPa. */
const FULL_MPA = 700;
const css = (shade: Shade) => `rgb(${shade.join(",")})`;
const mix = (from: Shade, to: Shade, share: number): Shade => {
  const at = Math.min(1, Math.max(0, share));
  const part = (i: 0 | 1 | 2) => Math.round(from[i] + (to[i] - from[i]) * at);
  return [part(0), part(1), part(2)];
};
/** Glass is clear up to some 450 °C, then dull red where it freezes, yellow as it meets the water. */
const heatShade = (celsius: number) =>
  celsius < FREEZE_C
    ? mix(GLASS, DULL_RED, (celsius - 450) / (FREEZE_C - 450))
    : mix(DULL_RED, YELLOW, (celsius - FREEZE_C) / (HOT_C - FREEZE_C));
const stressShade = (mpa: number) => mix(GLASS, mpa < 0 ? SQUEEZED : PULLED, Math.abs(mpa) / FULL_MPA);

const VIEW = { width: 360, height: 288 } as const;
/** The head's middle, and how many units a millimetre is, in the head, the tail and the crack alike. */
const HEAD_AT = { x: 86, y: 130 } as const;
const PER_MM = 9;
const NECK = 36;
const TAIL_END = { x: 344, y: 62 } as const;
/** How far along the drawn tail it is nicked: close to the head, since a real tail's thin end is almost free of stress. */
const NICK_AT = 0.2;
const PIECES = { head: 48, tail: 26, fly: 12 } as const;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

interface Shape {
  radius: number;
  tail: number;
  neckX: number;
}

/** A point on the tail's middle line, 0 at the neck, 1 at its end: the curve `TailPath` draws. */
function onTail({ neckX }: Shape, u: number) {
  const bend = { x: 290, y: HEAD_AT.y };
  const at = (from: number, by: number, to: number) => (1 - u) ** 2 * from + 2 * u * (1 - u) * by + u ** 2 * to;
  return { x: at(neckX, bend.x, TAIL_END.x), y: at(HEAD_AT.y, bend.y, TAIL_END.y) };
}

const halfDisc = (radius: number, upper: boolean) =>
  `M${HEAD_AT.x - radius},${HEAD_AT.y} A${radius},${radius} 0 0 ${upper ? 1 : 0} ${HEAD_AT.x + radius},${HEAD_AT.y} Z`;

/** The glass itself: tail and neck, and the head cut open, its warmth above, its stress below. */
function Glass({ shape, moment, cold }: { shape: Shape; moment: Moment; cold: boolean }) {
  const { radius, tail, neckX } = shape;
  const { x, y } = HEAD_AT;
  const tailPath = `M${neckX},${y} Q290,${y} ${TAIL_END.x},${TAIL_END.y}`;
  const bend = x + radius * 0.8;
  const neck =
    `M${x},${y - radius} C${bend},${y - radius} ${x + radius},${y - tail / 2} ${neckX},${y - tail / 2}` +
    ` V${y + tail / 2} C${x + radius},${y + tail / 2} ${bend},${y + radius} ${x},${y + radius} Z`;
  // Every second shell, the outermost first.
  const rings = Array.from({ length: SHELLS / 2 }, (_, i) => SHELLS - 1 - 2 * i);
  return (
    <g>
      <path d={tailPath} fill="none" stroke="currentColor" strokeWidth={tail + 2} />
      <path d={tailPath} fill="none" stroke={css(cold ? SQUEEZED : GLASS)} strokeWidth={tail} />
      {cold && <path d={tailPath} fill="none" stroke={css(PULLED)} strokeWidth={tail * (1 - 2 * ROD_SHARE)} />}
      <path d={neck} fill={css(GLASS)} stroke="currentColor" />
      {rings.map((shell) => {
        const outer = (radius * (shell + 1)) / SHELLS;
        return (
          <g key={shell}>
            <path d={halfDisc(outer, true)} fill={css(heatShade(moment.temps_c[shell]))} />
            <path d={halfDisc(outer, false)} fill={css(stressShade(moment.stress_mpa[shell]))} />
          </g>
        );
      })}
      <circle cx={x} cy={y} r={radius} fill="none" stroke="currentColor" />
      <line x1={x - radius} y1={y} x2={x + radius} y2={y} stroke="currentColor" strokeOpacity={0.6} />
    </g>
  );
}

/** The hammer on the head or the blade at the tail, and the crack it left, as deep as the slider says. */
function Blow({ shape, hit, depthMm }: { shape: Shape; hit: Hit; depthMm: number }) {
  const ink = { stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round" } as const;
  if (hit.place === "head") {
    const top = HEAD_AT.y - shape.radius;
    return (
      <g data-testid="blow-head">
        <rect x={HEAD_AT.x - 13} y={top - 17} width={26} height={15} rx={2} fill="currentColor" />
        <line x1={HEAD_AT.x + 13} y1={top - 10} x2={HEAD_AT.x + 74} y2={top - 10} {...ink} strokeWidth={5} />
        <line x1={HEAD_AT.x} y1={top} x2={HEAD_AT.x} y2={top + depthMm * PER_MM} {...ink} />
      </g>
    );
  }
  const at = onTail(shape, NICK_AT);
  const ahead = onTail(shape, NICK_AT + 0.01);
  // Square to the tail, whichever way it leans there.
  const lean = (Math.atan2(ahead.y - at.y, ahead.x - at.x) * 180) / Math.PI;
  const top = -shape.tail / 2;
  return (
    <g data-testid="blow-tail" transform={`translate(${at.x} ${at.y}) rotate(${lean})`}>
      <path d={`M0,${top - 1} l-7,-20 h14 z`} fill="currentColor" />
      <line x1={0} y1={top} x2={0} y2={top + Math.min(depthMm * PER_MM, shape.tail)} {...ink} />
    </g>
  );
}

/** What the break has passed: small pieces that have flown a little way, laid out by a fixed rule. */
function Pieces({ shape, passed }: { shape: Shape; passed: (x: number) => number }) {
  const inHead = Array.from({ length: PIECES.head }, (_, i) => {
    const r = shape.radius * Math.sqrt((i + 0.5) / PIECES.head);
    return { x: HEAD_AT.x + r * Math.cos(i * GOLDEN), y: HEAD_AT.y + r * Math.sin(i * GOLDEN), turn: i * GOLDEN };
  });
  const inTail = Array.from({ length: PIECES.tail }, (_, i) => ({
    ...onTail(shape, i / (PIECES.tail - 1)),
    turn: i * GOLDEN,
  }));
  return (
    <g data-testid="pieces" stroke="currentColor" strokeWidth={0.8} fill={css(GLASS)}>
      {[...inHead, ...inTail].map(({ x, y, turn }, i) => {
        const gone = passed(x);
        if (gone <= 0) return null;
        const away = PIECES.fly * gone;
        const size = 2.5 + (i % 3);
        const px = (x + away * Math.cos(turn)).toFixed(1);
        const py = (y + away * Math.sin(turn)).toFixed(1);
        return <path key={i} d={`M${px},${py} l${size},${size} l${-2 * size},${size / 2} z`} />;
      })}
    </g>
  );
}

/** The two shades' meaning and the drawing's scale. */
function Legend() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.glasstear.scene.${key}`);
  const swatches = [
    { key: "squeezed", shade: SQUEEZED, x: 12 },
    { key: "pulled", shade: PULLED, x: 136 },
  ];
  return (
    <g>
      {swatches.map(({ key, shade, x }) => (
        <g key={key}>
          <rect x={x} y={258} width={16} height={12} fill={css(shade)} stroke="currentColor" />
          <text x={x + 22} y={269} fontSize={13} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
      <path d={`M${344 - 5 * PER_MM},259 v10 M${344 - 5 * PER_MM},264 H344 M344,259 v10`} stroke="currentColor" />
      <text x={344 - 5 * PER_MM - 6} y={269} fontSize={13} textAnchor="end" className="fill-current">
        {"5\u00a0mm"}
      </text>
    </g>
  );
}

/** The drop, its head cut open: how warm and how strained it is, and what a blow does to it. */
export function DropView({
  setup,
  moment,
  cold,
  hit,
}: {
  setup: Setup;
  moment: Moment;
  cold: boolean;
  hit: Hit | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const n = (value: number) => formatNumber(Math.round(value) || 0, 0, locale);
  const last = SHELLS - 1;
  const radius = (setup.head_mm / 2) * PER_MM;
  const shape: Shape = { radius, tail: setup.tail_mm * PER_MM, neckX: HEAD_AT.x + radius + NECK };
  // The break runs both ways from where the drop was struck, as far as its farther end.
  const left = HEAD_AT.x - radius - 2;
  const right = TAIL_END.x + 14;
  const share = hit?.bursts ? hit.share : 0;
  const from = hit?.place === "head" ? left : onTail(shape, NICK_AT).x;
  const reach = share * Math.max(from - left, right - from);
  const passed = (x: number) => Math.min(1, (reach - Math.abs(x - from)) / 60 + (share === 1 ? 1 : 0));
  // What it has not reached yet, on either side.
  const before = Math.max(0, from - reach);
  const after = Math.min(VIEW.width, from + reach);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.glasstear.view_drop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={before} height={VIEW.height} />
        <rect x={after} y={0} width={VIEW.width - after} height={VIEW.height} />
      </clipPath>
      {share < 1 && (
        <g clipPath={share > 0 ? `url(#${clip})` : undefined}>
          <Glass shape={shape} moment={moment} cold={cold} />
        </g>
      )}
      {share > 0 && <Pieces shape={shape} passed={passed} />}
      {hit && <Blow shape={shape} hit={hit} depthMm={share > 0 ? 0 : setup.depth_mm} />}
      <text x={12} y={24} fontSize={13} className="fill-current">
        {t("experiments.glasstear.scene.above", {
          outer: n(moment.temps_c[last]),
          inner: n(moment.temps_c[0]),
        })}
      </text>
      <text x={12} y={240} fontSize={13} className="fill-current">
        {t("experiments.glasstear.scene.below", { outer: n(moment.surface_mpa), inner: n(moment.stress_mpa[0]) })}
      </text>
      <Legend />
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 56, right: 344, top: 34, foot: 212, most: 1000 } as const;
const chartY = (mpa: number) => CHART.top + ((CHART.foot - CHART.top) * (CHART.most - mpa)) / (2 * CHART.most);

/** The stress in the head from its surface inwards, and how far in the crack ends. */
export function StressChart({ setup, moment }: { setup: Setup; moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.glasstear.chart.${key}`);
  const radius = setup.head_mm / 2;
  const span = Math.max(radius, 3);
  const x = (mm: number) => CHART.left + ((CHART.right - CHART.left) * mm) / span;
  const course = [
    { mm: 0, mpa: moment.surface_mpa },
    ...moment.stress_mpa.map((mpa, i) => ({ mm: radius * (1 - (i + 0.5) / SHELLS), mpa })).reverse(),
    { mm: radius, mpa: moment.stress_mpa[0] },
  ];
  // Beyond the middle there is no glass left to look at.
  const tip = Math.min(setup.depth_mm, radius);
  const next = course.findIndex(({ mm }) => mm >= tip);
  const [a, b] = [course[Math.max(0, next - 1)], course[next]];
  const there = b.mm > a.mm ? a.mpa + ((b.mpa - a.mpa) * (tip - a.mm)) / (b.mm - a.mm) : b.mpa;
  const ticks = Array.from({ length: Math.floor(span) + 1 }, (_, i) => i);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glasstear.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      {[1000, 500, 0, -500, -1000].map((mpa) => (
        <g key={mpa}>
          <line
            x1={CHART.left}
            y1={chartY(mpa)}
            x2={CHART.right}
            y2={chartY(mpa)}
            stroke="currentColor"
            strokeOpacity={mpa === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(mpa) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(mpa, 0, locale)}
          </text>
        </g>
      ))}
      <text x={CHART.left + 6} y={CHART.top + 18} fontSize={13} className="fill-current">
        {w("pulled")}
      </text>
      <text x={CHART.right - 4} y={CHART.foot - 10} fontSize={13} textAnchor="end" className="fill-current">
        {w("squeezed")}
      </text>
      <polyline
        points={course.map(({ mm, mpa }) => `${x(mm).toFixed(1)},${chartY(mpa).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={css(PULLED)}
        strokeWidth={3}
      />
      <line x1={CHART.left} y1={chartY(0)} x2={x(tip)} y2={chartY(0)} stroke="currentColor" strokeWidth={6} />
      <circle cx={x(tip)} cy={chartY(there)} r={5} fill="currentColor" />
      {ticks.map((mm) => (
        <text key={mm} x={x(mm)} y={CHART.foot + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {mm}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 10}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}

const SKIN = { width: 360, height: 250, left: 40, right: 340, top: 34, foot: 200, thick: 15, deep: 2.5 } as const;
const skinX = (mm: number) => SKIN.left + ((SKIN.right - SKIN.left) * mm) / SKIN.thick;
const skinY = (mm: number) => SKIN.foot - ((SKIN.foot - SKIN.top) * mm) / SKIN.deep;
/** The trick's one crack, in the tail and in the head of the page's first drop, mm. */
const CRACK_MM = 0.3;
const SPOTS = [
  { key: "tail", thick: 1, up: 44, anchor: "start" },
  { key: "head", thick: 10, up: 12, anchor: "middle" },
] as const;

/** How deep the squeezed skin is by the glass's thickness, and one and the same crack in the tail and in the head. */
export function SkinView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.glasstear.skin.${key}`);
  const edge = skinY(ROD_SHARE * SKIN.thick);
  return (
    <svg
      viewBox={`0 0 ${SKIN.width} ${SKIN.height}`}
      role="img"
      aria-label={t("experiments.glasstear.view_skin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${SKIN.left},${SKIN.foot} ${SKIN.right},${edge} ${SKIN.right},${SKIN.foot}`}
        fill={css(SQUEEZED)}
        fillOpacity={0.25}
      />
      <line x1={SKIN.left} y1={SKIN.foot} x2={SKIN.right} y2={edge} stroke={css(SQUEEZED)} strokeWidth={3} />
      <path
        d={`M${SKIN.left},${SKIN.top} V${SKIN.foot} H${SKIN.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={8} y={20} fontSize={13} className="fill-current">
        {w("axis_y")}
      </text>
      <text x={SKIN.left + 12} y={SKIN.top + 18} fontSize={13} className="fill-current">
        {w("bursts")}
      </text>
      <text x={SKIN.right - 6} y={SKIN.foot - 58} fontSize={13} textAnchor="end" className="fill-current">
        {w("holds")}
      </text>
      <line
        x1={SKIN.left}
        y1={skinY(CRACK_MM)}
        x2={SKIN.right}
        y2={skinY(CRACK_MM)}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      {SPOTS.map(({ key, thick, up, anchor }) => (
        <g key={key}>
          <circle cx={skinX(thick)} cy={skinY(CRACK_MM)} r={6} fill="currentColor" />
          <text
            x={skinX(thick)}
            y={skinY(CRACK_MM) - up}
            fontSize={13}
            fontWeight={600}
            textAnchor={anchor}
            className="fill-current"
          >
            {w(key)}
          </text>
        </g>
      ))}
      {[0, 1, 2].map((mm) => (
        <text key={mm} x={SKIN.left - 8} y={skinY(mm) + 4} fontSize={13} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      {[0, 5, 10, 15].map((mm) => (
        <text key={mm} x={skinX(mm)} y={SKIN.foot + 18} fontSize={13} textAnchor="middle" className="fill-current">
          {mm}
        </text>
      ))}
      <text
        x={(SKIN.left + SKIN.right) / 2}
        y={SKIN.height - 10}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {w("axis_x")}
      </text>
    </svg>
  );
}
