/**
 * The drawings of the levers' page: `ToolView`, `TradeChart`.
 *
 * Apart from `levers-page.tsx` (the size limits): the page holds the state and the play, `levers-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/levers.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Lever, type LeverFigures } from "./simulate/levers";
import { STAGE, VIEW_FRAME } from "./stage";

const SCENE = { width: 400, height: 264, middle: 152 };
/**
 * Where the joint stands and how many units a centimetre has: at the left with hand and load on one side, near the middle with the load
 * across it. `half`: half the gap between the closed arms, cm.
 */
const SAME = { joint: 36, perCm: 17, half: 0.8 };
const ACROSS = { joint: 200, perCm: 11, half: 0.5 };
/** Where an arm leaves the joint's slant, and how far it runs past its last point, cm. */
const KNUCKLE = 0.8;
const PAST = 1.2;
/** The greater of the two forces' arrows; the other is as much shorter as its force is smaller. */
const LONGEST = 40;
const LOAD_HUE = 0;
const HAND_HUE = 1;
const WAY_HUE = 2;

type Point = readonly [number, number];
/** The upper arm (−1) or the lower one (1), and the right side of the joint (1) or the left (−1). */
type Sign = 1 | -1;
const SIDES: readonly Sign[] = [-1, 1];

/** The place `d` cm from the joint on an arm that is opened by `angle`, `half` cm off the middle where the arms are closed. */
function place(lever: Lever, angle: number, right: Sign, up: Sign, d: number, half?: number): Point {
  const scene = lever.across ? ACROSS : SAME;
  const off = half ?? scene.half;
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  return [scene.joint + right * scene.perCm * (d * c - off * s), SCENE.middle + up * scene.perCm * (d * s + off * c)];
}

/** An arrow whose tip is at `tip`, coming along (ux, uy). */
function Arrow({ tip, ux, uy, long, wide, colour }: ArrowProps) {
  const head = Math.min(9, 0.7 * long);
  const [x, y] = tip;
  const [bx, by] = [x - head * ux, y - head * uy];
  const side = 0.4 * head + wide / 2;
  return (
    <g>
      <line x1={x - long * ux} y1={y - long * uy} x2={bx} y2={by} stroke={colour} strokeWidth={wide} />
      <polygon
        points={`${x},${y} ${bx - side * uy},${by + side * ux} ${bx + side * uy},${by - side * ux}`}
        fill={colour}
      />
    </g>
  );
}

interface ArrowProps {
  tip: Point;
  ux: number;
  uy: number;
  long: number;
  wide: number;
  colour: string;
}

/** Both arms, opened by `angle`: with hand and load on one side each runs out from the joint, else straight through it. */
function Arms({ lever, angle, faint = false }: { lever: Lever; angle: number; faint?: boolean }) {
  const far = lever.across ? lever.hand_cm + PAST : Math.max(lever.hand_cm, lever.load_cm) + PAST;
  const at = (right: Sign, up: Sign, d: number, half?: number) => place(lever, angle, right, up, d, half).join(" ");
  return (
    <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" strokeOpacity={faint ? 0.2 : 1}>
      {SIDES.map((up) => {
        const out = `${at(1, up, 0, 0)} L${at(1, up, KNUCKLE)} L${at(1, up, far)}`;
        const other: Sign = up === 1 ? -1 : 1;
        const back = lever.across ? `M${at(-1, other, lever.load_cm + PAST)} L${at(-1, other, KNUCKLE)} L` : "M";
        return <path key={up} d={back + out} strokeWidth={faint ? 3 : 5} />;
      })}
    </g>
  );
}

/**
 * The tool from the side, to scale: two arms on one joint, what is squeezed between them, the hand's two places. `squeezed` is the share
 * of the hand's way that is done; the open tool stays as a shadow. The arrows are the hand's force on each arm and each arm's
 * on the load, so all of them point inwards.
 */
export function ToolView({ lever, shown, squeezed }: { lever: Lever; shown: LeverFigures; squeezed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.levers.scene.${key}`);
  const both = (newton: number, mm: number) =>
    `${formatNumber(newton, 1, locale)}\u00a0N, ${formatNumber(mm, 1, locale)}\u00a0mm`;
  const scene = lever.across ? ACROSS : SAME;
  const open = (shown.turn_deg * Math.PI) / 180;
  const angle = open * (1 - squeezed);
  const loadSide: Sign = lever.across ? -1 : 1;
  const points = [
    { key: "hand", right: 1 as Sign, d: lever.hand_cm, long: LONGEST * Math.min(1, 1 / shown.gain), hue: HAND_HUE },
    { key: "load", right: loadSide, d: lever.load_cm, long: LONGEST * Math.min(1, shown.gain), hue: LOAD_HUE },
  ];
  const [thingX, thingY] = place(lever, angle, loadSide, 1, lever.load_cm);
  const legend = [
    { key: "hand", colour: hue(HAND_HUE), says: `${s("hand")} ${both(lever.hand_n, lever.way_mm)}`, x: 14, y: 18 },
    { key: "load", colour: hue(LOAD_HUE), says: `${s("load")} ${both(shown.load_n, shown.load_mm)}`, x: 14, y: 36 },
    { key: "pivot", colour: "currentColor", says: s("pivot"), x: 270, y: 18 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.levers.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Arms lever={lever} angle={open} faint />
      <ellipse
        cx={thingX}
        cy={SCENE.middle}
        rx={0.7 * scene.perCm}
        ry={Math.max(1, thingY - SCENE.middle - 2)}
        fill={hue(LOAD_HUE)}
        fillOpacity={0.35}
        stroke={hue(LOAD_HUE)}
        strokeWidth={2}
      />
      <Arms lever={lever} angle={angle} />
      <circle cx={scene.joint} cy={SCENE.middle} r={6} className="fill-current" />
      {points.map((point) =>
        SIDES.map((up) => {
          const [x, y] = place(lever, angle, point.right, up, point.d);
          // At right angles to the arm, inwards: the hand on the arm, the arm on the load; the tip stops at the arm's edge.
          const [ux, uy] = [point.right * Math.sin(angle), -up * Math.cos(angle)];
          return (
            <Arrow
              key={`${point.key}${up}`}
              tip={[x - 4 * ux, y - 4 * uy]}
              ux={ux}
              uy={uy}
              long={point.long}
              // Where hand and load meet, the thinner arrow lies on the wider and both are seen.
              wide={point.key === "hand" ? 7 : 3}
              colour={hue(point.hue)}
            />
          );
        }),
      )}
      {legend.map((entry) => (
        <g key={entry.key}>
          <circle cx={entry.x} cy={entry.y - 4} r={5} fill={entry.colour} />
          <text x={entry.x + 10} y={entry.y} fontSize={13} className="fill-current">
            {entry.says}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart: the load's place on one arm, cm, with the hand held fast at 8 cm; up to four times the hand's share. */
const CHART = { width: 400, height: 260, left: 34, right: 388, top: 34, base: 208, near: 2, far: 16, most: 4, hand: 8 };
const PLACES = Array.from({ length: 141 }, (_, k) => CHART.near + k / 10);

/** What the load gets of force and of way, as multiples of the hand's, wherever it lies on the arm: the two lines cross at the hand. */
export function TradeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.levers.chart.${key}`);
  const x = (cm: number) => CHART.left + ((cm - CHART.near) / (CHART.far - CHART.near)) * (CHART.right - CHART.left);
  const y = (times: number) => CHART.base - (times / CHART.most) * (CHART.base - CHART.top);
  const at = (cm: number) => figures({ across: false, hand_cm: CHART.hand, load_cm: cm, hand_n: 100, way_mm: 8 });
  const line = (of: (shown: LeverFigures) => number) => PLACES.map((cm) => `${x(cm)},${y(of(at(cm)))}`).join(" ");
  const names = [
    { key: "second", cm: 5.4, times: 3.6 },
    { key: "third", cm: 12, times: 3.6 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.levers.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3, 4].map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[2, 4, 6, 8, 10, 12, 14, 16].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {c("times")}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {c("place")}
      </text>
      <line
        x1={x(CHART.hand)}
        y1={CHART.top}
        x2={x(CHART.hand)}
        y2={CHART.base}
        stroke={hue(HAND_HUE)}
        strokeWidth={2}
        strokeDasharray="4 4"
      />
      <polyline points={line((shown) => shown.gain)} fill="none" stroke={hue(LOAD_HUE)} strokeWidth={2.5} />
      <polyline
        points={line((shown) => 1 / shown.gain)}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={2.5}
        strokeDasharray="7 4"
      />
      {names.map((name) => (
        <text
          key={name.key}
          x={x(name.cm)}
          y={y(name.times)}
          fontSize={12}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {c(name.key)}
        </text>
      ))}
      <text x={x(3) + 8} y={y(8 / 3)} fontSize={12} className="fill-current">
        {c("force")}
      </text>
      <text x={x(13.4)} y={y(1.75) - 8} fontSize={12} textAnchor="end" className="fill-current">
        {c("way")}
      </text>
    </svg>
  );
}
