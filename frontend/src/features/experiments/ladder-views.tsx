/**
 * The drawings of the ladder's page: `LadderView`, `NeedChart`, `TrickView`. The page (`ladder-page.tsx`) holds the
 * state and the play, `ladder-sections.tsx` the text below it. Every number drawn is the port's (`simulate/ladder.ts`);
 * only the slide to the ground is drawn by hand, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LENGTH_M, needed, type LadderFigures, type Setup } from "./simulate/ladder";
import { STAGE, VIEW_FRAME } from "./stage";

const NEED_HUE = 4;
const FLOOR_HUE = 1;
const RULE_HUE = 2;

/** One out for four up, in degrees. */
export const RULE_DEG = (Math.atan(4) * 180) / Math.PI;

/** The scene in its own units: 40 to a metre, the wall's face at the right, a gauge under the ground. */
const SCENE = { width: 560, height: 318, wall: 372, thick: 12, ground: 274, metre: 40, gauge: 290, scale: 100 };
const RUNGS = 16;
/** The angle at which the ladder lies once it has slid. */
const LYING_DEG = 7;
/** The climber's height to the shoulders and to the head's middle, 1.7 m in all, and the longest an arm is drawn. */
const BODY = { hip: 34, shoulder: 54, head: 61, r: 7, arm: 20 };

type Point = { x: number; y: number };

/** The feet and the top of a ladder at `deg`, its top at the wall. */
function ends(deg: number): { foot: Point; top: Point } {
  const long = LENGTH_M * SCENE.metre;
  const a = (deg * Math.PI) / 180;
  return {
    foot: { x: SCENE.wall - long * Math.cos(a), y: SCENE.ground },
    top: { x: SCENE.wall, y: SCENE.ground - long * Math.sin(a) },
  };
}

const along = ({ foot, top }: { foot: Point; top: Point }, share: number): Point => ({
  x: foot.x + share * (top.x - foot.x),
  y: foot.y + share * (top.y - foot.y),
});

/** The ladder from the side: its rail, the rungs as dots. */
function Ladder({ deg }: { deg: number }) {
  const at = ends(deg);
  return (
    <g>
      <line
        x1={at.foot.x}
        y1={at.foot.y}
        x2={at.top.x}
        y2={at.top.y}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {Array.from({ length: RUNGS }, (_, k) => {
        const p = along(at, (k + 0.5) / RUNGS);
        return <circle key={k} cx={p.x} cy={p.y} r={1.6} fill="var(--bg-surface-2)" />;
      })}
    </g>
  );
}

/** Someone on the ladder, upright, a hand on the rail where it is within reach. */
function Climber({ deg, place }: { deg: number; place: number }) {
  const hue = useChartHue();
  const at = ends(deg);
  const p = along(at, place);
  const x = p.x - 6;
  const reach = Math.min(BODY.arm, (BODY.shoulder - 6) / Math.tan((deg * Math.PI) / 180) + 6, SCENE.wall - 2 - x);
  const color = hue(RULE_HUE);
  return (
    <g stroke={color} strokeWidth={4} strokeLinecap="round" fill="none">
      <polyline points={`${p.x},${p.y - 3} ${x - 2},${p.y - BODY.hip / 2} ${x},${p.y - BODY.hip}`} />
      <line x1={x} y1={p.y - BODY.hip} x2={x} y2={p.y - BODY.shoulder} />
      <line x1={x} y1={p.y - BODY.shoulder + 3} x2={x + reach} y2={p.y - BODY.shoulder - 2} strokeWidth={3} />
      <circle cx={x} cy={p.y - BODY.head} r={BODY.r} fill={color} stroke="none" />
    </g>
  );
}

/** Two marks beside the wall: the ladder's middle, and the place at which it slips. */
function Marks({ deg, furthest }: { deg: number; furthest: number | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const at = ends(deg);
  const half = along(at, 0.5);
  const limit = furthest !== null && furthest < 1 ? along(at, furthest) : null;
  const middle = half.y;
  const slips = limit && limit.y;
  const left = SCENE.wall + SCENE.thick + 6;
  // Two words so near one another would run together: the second gives way.
  const near = slips !== null && Math.abs(slips - middle) < 17;
  const label = slips === null ? 0 : near ? middle + (slips <= middle ? -17 : 17) : slips;
  return (
    <g fontSize={13}>
      <line x1={half.x} x2={left} y1={middle} y2={middle} stroke="currentColor" strokeDasharray="2 4" />
      <text x={left + 4} y={middle + 4} className="fill-current">
        {t("experiments.ladder.scene.middle")}
      </text>
      {limit && (
        <>
          <line x1={limit.x} x2={left} y1={limit.y} y2={limit.y} stroke={hue(NEED_HUE)} strokeDasharray="6 3" />
          <text x={left + 4} y={label + 4} fontWeight={600} className="fill-current">
            {t("experiments.ladder.scene.slips")}
          </text>
        </>
      )}
    </g>
  );
}

/** Under the feet: the friction there is as a frame, the friction needed as the bar in it, both to one scale. */
function Gauge({ x, need, friction }: { x: number; need: number; friction: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <g>
      <rect x={x} y={SCENE.gauge} width={Math.min(1, need) * SCENE.scale} height={12} fill={hue(NEED_HUE)} />
      <rect
        x={x}
        y={SCENE.gauge - 2}
        width={friction * SCENE.scale}
        height={16}
        fill="none"
        stroke={hue(FLOOR_HUE)}
        strokeWidth={2}
      />
      <text x={x - 8} y={SCENE.gauge + 10} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.ladder.scene.gauge", {
          need: formatNumber(need, 2, locale),
          floor: formatNumber(friction, 2, locale),
        })}
      </text>
    </g>
  );
}

/**
 * The ladder at its wall from the side, to scale, the climber on it, the two marks and the gauge. `slide` runs from 0,
 * standing, to 1, on the ground: then the dashed line keeps the place where it stood.
 */
export function LadderView({
  setup,
  place,
  at,
  slide,
}: {
  setup: Setup;
  place: number;
  at: LadderFigures;
  slide: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const stood = ends(setup.angle_deg);
  const deg = setup.angle_deg - (setup.angle_deg - LYING_DEG) * slide * slide;
  const s = (key: string, o: Record<string, string>) => t(`experiments.ladder.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ladder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={SCENE.wall}
        y={40}
        width={SCENE.thick}
        height={SCENE.ground - 40}
        fill="currentColor"
        fillOpacity={0.3}
      />
      <line x1={0} y1={SCENE.ground} x2={SCENE.width} y2={SCENE.ground} stroke="currentColor" strokeWidth={2} />
      <Marks deg={setup.angle_deg} furthest={setup.climber_kg > 0 ? at.furthest : null} />
      {slide > 0 && (
        <line
          x1={stood.foot.x}
          y1={stood.foot.y}
          x2={stood.top.x}
          y2={stood.top.y}
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="5 5"
        />
      )}
      <Ladder deg={deg} />
      {setup.climber_kg > 0 && <Climber deg={deg} place={place} />}
      <Gauge x={stood.foot.x} need={at.needed} friction={setup.friction} />
      <text x={10} y={22} fontSize={13} className="fill-current">
        {s("angle", { deg: formatNumber(setup.angle_deg, 1, locale) })}
      </text>
      <text x={10} y={40} fontSize={13} className="fill-current">
        {s("steep", { n: formatNumber(at.steepness, 1, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 212, left: 30, right: 308, top: 56, base: 180 };
const SHARES = Array.from({ length: 41 }, (_, k) => k / 40);

/** The friction the feet need over the climber's place: this ladder, one at one to four, and what the floor gives. */
export function NeedChart({ setup, place }: { setup: Setup; place: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rule: Setup = { ...setup, angle_deg: RULE_DEG };
  const most = 1.1 * Math.max(setup.friction, needed(setup, 1), 0.3);
  const x = (share: number) => CHART.left + share * (CHART.right - CHART.left);
  const y = (need: number) => CHART.base - (need / most) * (CHART.base - CHART.top);
  const curve = (s: Setup) => SHARES.map((v) => `${x(v).toFixed(1)},${y(needed(s, v)).toFixed(1)}`).join(" ");
  const c = (key: string, o?: Record<string, string>) => t(`experiments.ladder.chart.${key}`, o);
  const rows = [
    {
      key: "this",
      color: hue(NEED_HUE),
      dash: undefined,
      text: c("this", { deg: formatNumber(setup.angle_deg, 1, locale) }),
    },
    { key: "rule", color: hue(RULE_HUE), dash: "2 3", text: c("rule") },
    { key: "floor", color: hue(FLOOR_HUE), dash: "6 3", text: c("floor") },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ladder.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row, k) => (
        <g key={row.key}>
          <line
            x1={8}
            x2={26}
            y1={11 + 13 * k}
            y2={11 + 13 * k}
            stroke={row.color}
            strokeWidth={2}
            strokeDasharray={row.dash}
          />
          <text x={31} y={14 + 13 * k} fontSize={9.5} className="fill-current">
            {row.text}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={x(0.5)} y1={CHART.top} x2={x(0.5)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.4} />
      <line
        x1={x(0)}
        x2={x(1)}
        y1={y(setup.friction)}
        y2={y(setup.friction)}
        stroke={hue(FLOOR_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <polyline points={curve(rule)} fill="none" stroke={hue(RULE_HUE)} strokeWidth={2} strokeDasharray="2 3" />
      <polyline points={curve(setup)} fill="none" stroke={hue(NEED_HUE)} strokeWidth={2} />
      <circle cx={x(place)} cy={y(needed(setup, place))} r={4.5} fill={hue(NEED_HUE)} />
      <text x={CHART.left - 4} y={y(setup.friction) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(setup.friction, 2, locale)}
      </text>
      <text x={x(0)} y={CHART.base + 13} fontSize={9.5} className="fill-current">
        {c("foot")}
      </text>
      <text x={x(0.5)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
        {c("middle")}
      </text>
      <text x={x(1)} y={CHART.base + 13} fontSize={9.5} textAnchor="end" className="fill-current">
        {c("top")}
      </text>
      <text x={x(0.5)} y={CHART.base + 26} fontSize={9.5} textAnchor="middle" className="fill-current">
        {c("place")}
      </text>
    </svg>
  );
}

/** The trick's ladder, the page's own, under three climbers, and its chart. */
const TRICK: Setup = { angle_deg: 65, friction: 0.3, wall_friction: 0, climber_kg: 75, ladder_kg: 15 };
const TRICK_KG = [0, 15, 75];
const TRICK_BOX = { width: 320, height: 176, left: 16, right: 262, top: 28, base: 148, most: 0.45 };

/** Why the middle counts: whoever climbs, light or heavy, the lines cross where the empty ladder's weight acts. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const box = TRICK_BOX;
  const x = (share: number) => box.left + share * (box.right - box.left);
  const y = (need: number) => box.base - (need / box.most) * (box.base - box.top);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.ladder.trick.${key}`, o);
  const hues = [FLOOR_HUE, RULE_HUE, NEED_HUE];
  return (
    <svg
      viewBox={`0 0 ${box.width} ${box.height}`}
      role="img"
      aria-label={t("experiments.ladder.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={x(0)} y1={box.base} x2={x(1)} y2={box.base} stroke="currentColor" />
      <line x1={x(0)} y1={box.top} x2={x(0)} y2={box.base} stroke="currentColor" />
      <line x1={x(0.5)} y1={box.top} x2={x(0.5)} y2={box.base} stroke="currentColor" strokeDasharray="3 3" />
      <text x={8} y={16} fontSize={10} className="fill-current">
        {c("need")}
      </text>
      {TRICK_KG.map((kg, k) => {
        const s: Setup = { ...TRICK, climber_kg: kg };
        return (
          <g key={kg}>
            <line x1={x(0)} y1={y(needed(s, 0))} x2={x(1)} y2={y(needed(s, 1))} stroke={hue(hues[k])} strokeWidth={2} />
            <text x={x(1) + 5} y={y(needed(s, 1)) + 3.5} fontSize={10} className="fill-current">
              {kg === 0 ? c("empty") : `${formatNumber(kg, 0, locale)} kg`}
            </text>
          </g>
        );
      })}
      <circle cx={x(0.5)} cy={y(needed(TRICK, 0.5))} r={4.5} fill="currentColor" />
      <text x={x(0)} y={box.base + 14} fontSize={10} className="fill-current">
        {c("foot")}
      </text>
      <text x={x(0.5)} y={box.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
        {c("middle")}
      </text>
      <text x={x(1)} y={box.base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {c("top")}
      </text>
    </svg>
  );
}
