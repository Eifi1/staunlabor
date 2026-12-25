/**
 * The drawings of the mayonnaise page: `BowlView` (the drops and the glass), `StiffChart`, `LitresChart`. The page
 * (`mayonnaise-page.tsx`) holds the state and the play, `mayonnaise-sections.tsx` the text below it, `mayonnaise-cells.ts`
 * where the drops lie. Every number drawn is the port's (`simulate/mayonnaise.ts`).
 */

import { useId, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { cells, MOST_DROPS, PICTURE, type Cell } from "./mayonnaise-cells";
import {
  CEILING,
  JAMMED,
  mostByCoatMl,
  mostByWaterMl,
  stiffnessPa,
  WATER_ML,
  type Bowl,
  type MayonnaiseFigures,
} from "./simulate/mayonnaise";
import { STAGE, VIEW_FRAME } from "./stage";

const OIL_HUE = 2;
const COAT_HUE = 4;
const WATER_HUE = 0;

/** The scene in its own units: the picture of the drops at the left, the tilted glass at the right. */
const SCENE = { width: 560, height: 292, left: 12, top: 40, title: 26 };
const GLASS = { x: 440, y: 160, half: 45, tall: 75, tilt: 25, level: -15 };
/** The coat round a drop is drawn as this many strokes, longer the more of it is there. */
const STROKES = 8;

/** One digit up to ten micrometres, none beyond. */
export const micrometres = (um: number, locale: string) => formatNumber(um, um < 9.95 ? 1 : 0, locale);

/** How wide the picture is, µm: its eighty drops are `whiskUm` across, with the room their share leaves them. */
export function pictureUm(whiskUm: number, share: number): number {
  const apart = Math.sqrt(((PICTURE.width * PICTURE.height) / MOST_DROPS) * (2 / Math.sqrt(3)));
  return (PICTURE.width / apart) * whiskUm * Math.max(1, Math.cbrt(JAMMED / share));
}

/** The outline of a drop in its cell: round while there is room, flattened against its neighbours where they press. */
function outline({ corners, middle, inner }: Cell, share: number): string {
  if (share <= JAMMED) {
    const r = inner * Math.cbrt(share / JAMMED);
    const [x, y] = middle;
    return `M${(x - r).toFixed(1)},${y.toFixed(1)} a${r.toFixed(1)},${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)},0 a${r.toFixed(1)},${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)},0 z`;
  }
  const press = Math.min(1, (share - JAMMED) / (1 - JAMMED));
  const cut = 0.5 - 0.35 * press;
  const small = Math.max(0.5, 1 - 1.4 / inner);
  const at = ([x, y]: readonly [number, number]) =>
    [middle[0] + small * (x - middle[0]), middle[1] + small * (y - middle[1])] as const;
  const spot = ([x, y]: readonly [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const parts = corners.map((corner, k) => {
    const [before, here, after] = [
      at(corners[(k + corners.length - 1) % corners.length]),
      at(corner),
      at(corners[(k + 1) % corners.length]),
    ];
    const from = [here[0] + cut * (before[0] - here[0]), here[1] + cut * (before[1] - here[1])] as const;
    const to = [here[0] + cut * (after[0] - here[0]), here[1] + cut * (after[1] - here[1])] as const;
    return `${k === 0 ? "M" : "L"}${spot(from)} Q${spot(here)} ${spot(to)}`;
  });
  return `${parts.join(" ")} z`;
}

/** The drops under the microscope, `count` of them, their coat as far as it reaches. */
function Drops({ count, share, coat }: { count: number; share: number; coat: number }) {
  const hue = useChartHue();
  const paths = useMemo(() => cells(count).map((cell) => outline(cell, share)), [count, share]);
  const stroke = 100 / STROKES;
  return (
    <g>
      {paths.map((path, k) => (
        <g key={k}>
          <path d={path} fill={hue(OIL_HUE)} fillOpacity={0.35} />
          {coat > 0 && (
            <path
              d={path}
              fill="none"
              stroke={hue(COAT_HUE)}
              strokeWidth={2.4}
              pathLength={100}
              strokeDasharray={
                coat >= 1 ? undefined : `${(stroke * coat).toFixed(2)} ${(stroke * (1 - coat)).toFixed(2)}`
              }
            />
          )}
        </g>
      ))}
    </g>
  );
}

/** Too much oil: the picture the other way round, a few drops of water in it. */
function Inverted() {
  const hue = useChartHue();
  return (
    <g>
      <rect width={PICTURE.width} height={PICTURE.height} fill={hue(OIL_HUE)} fillOpacity={0.35} />
      {cells(14).map(({ middle: [x, y], inner }, k) => (
        <circle key={k} cx={x} cy={y} r={inner * 0.6} fill={hue(WATER_HUE)} fillOpacity={0.6} stroke="currentColor" />
      ))}
    </g>
  );
}

/** What is in the glass, drawn upright; the glass cuts it out: a level liquid at `level`, from its axis. */
function Liquid({ level, fill, opacity }: { level: number; fill: string; opacity: number }) {
  const y = GLASS.y + level * Math.cos((GLASS.tilt * Math.PI) / 180);
  return <rect x={GLASS.x - 120} y={y} width={240} height={200} fill={fill} fillOpacity={opacity} />;
}

/** The glass, tilted: what stands keeps its shape, what runs lies level, and what has split lies in two layers. */
function Glass({ state, share }: { state: MayonnaiseFigures["state"]; share: number }) {
  const hue = useChartHue();
  const clip = useId();
  const { x, y, half, tall, tilt, level } = GLASS;
  const turned = `rotate(${tilt} ${x} ${y})`;
  const inside = <rect x={x - half} y={y - tall} width={2 * half} height={2 * tall} rx={8} transform={turned} />;
  const deep = tall - level;
  const heap = `M${x - half},${y + level} q${half * 0.5},4 ${half * 0.8},-22 q${half * 0.3},24 ${half * 1.2},22 V${y + tall} H${x - half} z`;
  let content: ReactNode;
  if (state === "stands") {
    content = <path d={heap} transform={turned} fill={hue(OIL_HUE)} fillOpacity={0.55} />;
  } else if (state === "runs") {
    content = <Liquid level={level} fill={hue(OIL_HUE)} opacity={0.4} />;
  } else if (state === "splits") {
    content = (
      <>
        <Liquid level={level} fill={hue(OIL_HUE)} opacity={0.5} />
        <Liquid level={level + share * deep} fill="var(--bg-surface-2)" opacity={1} />
        <Liquid level={level + share * deep} fill={hue(WATER_HUE)} opacity={0.5} />
      </>
    );
  } else {
    content = (
      <>
        <Liquid level={level} fill={hue(OIL_HUE)} opacity={0.5} />
        {[-22, -4, 12, 26, 2].map((dx, k) => (
          <circle key={dx} cx={x + dx - 10} cy={y + 22 + 11 * k} r={6} fill="currentColor" fillOpacity={0.5} />
        ))}
      </>
    );
  }
  return (
    <g>
      <clipPath id={clip}>{inside}</clipPath>
      <g clipPath={`url(#${clip})`}>{content}</g>
      <g fill="none" stroke="currentColor" strokeWidth={3}>
        <path
          d={`M${x - half},${y - tall} V${y + tall - 8} q0,8 8,8 H${x + half - 8} q8,0 8,-8 V${y - tall}`}
          transform={turned}
        />
      </g>
    </g>
  );
}

/**
 * The bowl's content: at the left the drops as under a microscope, `size` across now, eighty of them fresh from the whisk and
 * fewer as they merge; at the right the same in a tilted glass. `settled` is whether the end is reached: before, no glass is
 * tilted and too much oil has not yet broken it.
 */
export function BowlView({
  bowl,
  now,
  size,
  settled,
}: {
  bowl: Bowl;
  now: MayonnaiseFigures;
  size: number;
  settled: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.mayonnaise.scene.${key}`, o);
  const broken = settled && now.state === "breaks";
  const gone = settled && now.state === "splits";
  // The picture is flat: a drop twice as wide takes the room of four.
  const count = Math.max(1, Math.round(MOST_DROPS * (bowl.whisk_um / size) ** 2));
  const coat = Math.min(1, (now.coat * size) / bowl.whisk_um);
  const { left, top, title } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mayonnaise.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect width={PICTURE.width} height={PICTURE.height} rx={6} />
      </clipPath>
      <text x={left} y={title} fontSize={16} className="fill-current">
        {broken || gone ? s("no_drops") : s("drops", { um: micrometres(size, locale) })}
      </text>
      <g transform={`translate(${left},${top})`}>
        <g clipPath={`url(#${clip})`}>
          {broken ? <Inverted /> : <Drops count={gone ? 1 : count} share={now.share} coat={coat} />}
        </g>
        <rect width={PICTURE.width} height={PICTURE.height} rx={6} fill="none" stroke="currentColor" />
      </g>
      {settled && (
        <>
          <text x={GLASS.x} y={title} fontSize={16} fontWeight={600} textAnchor="middle" className="fill-current">
            {s(now.state)}
          </text>
          <Glass state={now.state} share={now.share} />
        </>
      )}
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 190, left: 40, right: 306, base: 156, top: 30 };

/**
 * The stiffness over the oil's share, for the drops this bowl ends with: naught until they touch at 64 %, then rising to the
 * ceiling at 84 %; the dot is the bowl, while there is an emulsion.
 */
export function StiffChart({ bowl, now }: { bowl: Bowl; now: MayonnaiseFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.mayonnaise.chart.${key}`, o);
  const um = now.final_um ?? bowl.whisk_um;
  const most = stiffnessPa(CEILING, um);
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (pa: number) => CHART.base - (pa / (1.1 * most)) * (CHART.base - CHART.top);
  const rising = Array.from({ length: 41 }, (_, k) => JAMMED + (k / 40) * (CEILING - JAMMED));
  const curve = [0, ...rising].map((share) => `${x(share).toFixed(1)},${y(stiffnessPa(share, um)).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mayonnaise.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(CEILING)}
        y={CHART.top}
        width={CHART.right - x(CEILING)}
        height={CHART.base - CHART.top}
        fill="currentColor"
        fillOpacity={0.15}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={curve.join(" ")} fill="none" stroke={hue(COAT_HUE)} strokeWidth={2} />
      {now.stiffness_pa !== null && <circle cx={x(now.share)} cy={y(now.stiffness_pa)} r={4.5} fill={hue(COAT_HUE)} />}
      <text x={4} y={12} fontSize={10} className="fill-current">
        {c("axis", { um: micrometres(um, locale) })}
      </text>
      <text x={CHART.left - 4} y={y(most) + 3} fontSize={10} textAnchor="end" className="fill-current">
        {formatNumber(most, 0, locale)}
      </text>
      {[0, JAMMED, CEILING].map((share) => (
        <text key={share} x={x(share)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("share")}
      </text>
    </svg>
  );
}

/** The trick's chart: up to how much oil, mL. */
const TOP_ML = 1250;

/**
 * How much oil one yolk takes, over the water beside it: the slanting line is the water's limit, 84 % oil, the level one the
 * coat's, for the drops of the page's start; what lies under both holds. The dot is the page's mayonnaise.
 */
export function LitresChart({ bowl }: { bowl: Bowl }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.mayonnaise.sweet.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const most = WATER_ML[1];
  const coat = mostByCoatMl(bowl.yolk_g, bowl.whisk_um);
  const x = (ml: number) => CHART.left + (ml / most) * (CHART.right - CHART.left);
  const y = (ml: number) => CHART.base - (ml / TOP_ML) * (CHART.base - CHART.top);
  const water = [0, most].map((ml) => ({ x: x(ml), y: y(mostByWaterMl(bowl.yolk_g, ml)) }));
  const area = `M${x(0)},${CHART.base} L${water[0].x},${water[0].y} L${water[1].x},${water[1].y} V${CHART.base} z`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mayonnaise.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={area} fill={hue(OIL_HUE)} fillOpacity={0.2} />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(0)} y1={y(coat)} x2={x(most)} y2={y(coat)} stroke={hue(COAT_HUE)} strokeWidth={2} />
      <line x1={water[0].x} y1={water[0].y} x2={water[1].x} y2={water[1].y} stroke={hue(WATER_HUE)} strokeWidth={2} />
      <circle cx={x(bowl.water_ml)} cy={y(bowl.oil_ml)} r={4} fill="currentColor" />
      <text x={4} y={12} fontSize={10} className="fill-current">
        {w("axis_oil")}
      </text>
      <text x={CHART.left + 6} y={y(coat) + 13} fontSize={10} className="fill-current">
        {w("by_coat")}
      </text>
      <text x={x(most) - 4} y={y(330)} fontSize={10} textAnchor="end" className="fill-current">
        {w("by_water")}
      </text>
      <text x={x(bowl.water_ml) + 8} y={y(bowl.oil_ml) + 7} fontSize={10} className="fill-current">
        {w("here")}
      </text>
      {[0, 500, 1000].map((ml) => (
        <text key={ml} x={CHART.left - 4} y={y(ml) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {n(ml)}
        </text>
      ))}
      {[0, 100, 200].map((ml) => (
        <text key={ml} x={x(ml)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {n(ml)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {w("axis_water")}
      </text>
    </svg>
  );
}
