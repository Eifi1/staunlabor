/**
 * The drawings of the page on the duck's leg: `LegView`, `ProfileChart`, `LossChart`.
 *
 * Apart from `countercurrent-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `countercurrent-sections.tsx` the text below it, and this
 * file the drawings. Every temperature and every watt is the port's (`simulate/countercurrent.ts`);
 * the leg's shape and width are the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARRANGEMENTS,
  BODY_C,
  CONTACT_W_K,
  figures,
  FOOT_W_K,
  GROUND_C,
  MEASURED_W,
  profile,
  type Arrangement,
  type Leg,
  type LegFigures,
} from "./simulate/countercurrent";
import { STAGE, VIEW_FRAME } from "./stage";

const ARTERY_HUE = 4;
const VEIN_HUE = 2;
const SAME_HUE = 3;

/** Watts to a tenth, below one to a hundredth. */
export const watts = (w: number, locale: string) => formatNumber(w, w < 1 ? 2 : 1, locale);
/** A temperature to a tenth, never as minus naught. */
export const tenths = (c: number) => Math.round(c * 10) / 10 + 0;

type Rgb = readonly [number, number, number];
/** The blood's colours, cold to warm: the picture's, not blood's own. */
const COLD: Rgb = [38, 84, 200];
const MIDDLE: Rgb = [138, 62, 160];
const WARM: Rgb = [206, 28, 44];
const SKIN = "rgb(240 170 98)";
const DOWN = "rgb(104 84 70)";
const PALE = "rgb(250 246 240)";
const ICE = "rgb(190 214 232)";
const SOIL = "rgb(186 178 152)";
const INK = "rgb(24 28 36)";

function bloodColour(c: number): string {
  const part = Math.min(1, Math.max(0, (c - GROUND_C[0]) / (BODY_C - GROUND_C[0])));
  const [from, to, at] = part < 0.5 ? [COLD, MIDDLE, part * 2] : [MIDDLE, WARM, part * 2 - 1];
  return `rgb(${from.map((v, k) => Math.round(v + (to[k] - v) * at)).join(" ")})`;
}

/** The scene in its own units: the vessels' top, the stretch along which they may touch, the foot's two rows. */
const SCENE = { width: 560, height: 360, start: 36, top: 76, foot: 224, row: 250, sole: 270, ground: 284 } as const;
const VESSEL = 15;
/** Where the vessels stand; `up` is the way back up that vessels running the same way need. */
const APART = { artery: 225, vein: 335 } as const;
const TOUCHING = { artery: 272, vein: 288, up: 320, riser: 350 } as const;
const LOOP = { left: 190, right: 370 } as const;
/** The chevrons: one every so many units, and how far they move a second. */
const EVERY = 34;
const SPEED = 36;

/** A place on the blood's way, and its temperature there. */
interface Spot {
  x: number;
  y: number;
  c: number;
}

const between = (a: Spot, b: Spot) => Math.hypot(b.x - a.x, b.y - a.y);

/** The blood's way through the foot, cooling from place to place as it touches the ground's side. */
function throughFoot(leg: Leg, f: LegFigures, corners: readonly (readonly [number, number])[]): Spot[] {
  const spots: Spot[] = [];
  const pieces = 10;
  corners.slice(1).forEach(([x, y], k) => {
    const [fromX, fromY] = corners[k];
    for (let i = k === 0 ? 0 : 1; i <= pieces; i++) {
      spots.push({ x: fromX + ((x - fromX) * i) / pieces, y: fromY + ((y - fromY) * i) / pieces, c: 0 });
    }
  });
  const lengths = spots.reduce<number[]>((all, s, k) => [...all, k ? all[k - 1] + between(spots[k - 1], s) : 0], []);
  const whole = lengths[lengths.length - 1];
  return spots.map((s, k) => ({
    ...s,
    c: leg.ground_c + (f.arrives_c - leg.ground_c) * Math.exp((-FOOT_W_K / f.stream_w_k) * (lengths[k] / whole)),
  }));
}

/** The whole way from the body to the foot and back, in one run, or two where the way up crosses the vein. */
function bloodWay(leg: Leg, f: LegFigures): Spot[][] {
  const places = profile(leg);
  const down = (at: number) => SCENE.top + at * (SCENE.foot - SCENE.top);
  const same = leg.arrangement === "same";
  const { artery, vein } = leg.arrangement === "apart" ? APART : TOUCHING;
  const right = same ? TOUCHING.riser : LOOP.right;
  const there: Spot[] = [
    { x: artery, y: SCENE.start, c: BODY_C },
    ...places.map(([at, c]) => ({ x: artery, y: down(at), c })),
  ];
  const corners: (readonly [number, number])[] = [
    [artery, SCENE.row],
    [LOOP.left, SCENE.row],
    [LOOP.left, SCENE.sole],
    [right, SCENE.sole],
    [right, SCENE.row],
  ];
  if (!same) {
    const back = places.map(([at, , c]) => ({ x: vein, y: down(at), c })).reverse();
    corners.push([vein, SCENE.row]);
    return [[...there, ...throughFoot(leg, f, corners), ...back, { x: vein, y: SCENE.start, c: f.returns_c }]];
  }
  const turn = SCENE.foot + 12;
  const along = places.map(([at, , c]) => ({ x: vein, y: down(at), c }));
  return [
    [
      ...there,
      ...throughFoot(leg, f, corners),
      { x: right, y: SCENE.top, c: f.leaves_c },
      ...along,
      { x: vein, y: turn, c: f.returns_c },
      { x: TOUCHING.up, y: turn, c: f.returns_c },
    ],
    [
      { x: TOUCHING.up, y: turn, c: f.returns_c },
      { x: TOUCHING.up, y: SCENE.start, c: f.returns_c },
    ],
  ];
}

/** The chevrons on the way at this moment: where, and which way they point. */
function chevrons(way: readonly Spot[], clock: number): { x: number; y: number; turn: number }[] {
  const found: { x: number; y: number; turn: number }[] = [];
  let next = (clock * SPEED) % EVERY;
  let gone = 0;
  way.slice(1).forEach((to, k) => {
    const from = way[k];
    const length = between(from, to);
    while (length > 0 && next <= gone + length) {
      const part = (next - gone) / length;
      const turn = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
      found.push({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part, turn });
      next += EVERY;
    }
    gone += length;
  });
  return found;
}

function Vessels({ way }: { way: Spot[] }) {
  const points = way.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(" ");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={points} stroke={SKIN} strokeWidth={VESSEL + 5} />
      {way.slice(1).map((to, k) => {
        const from = way[k];
        return (
          <line
            key={k}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={bloodColour((from.c + to.c) / 2)}
            strokeWidth={VESSEL}
          />
        );
      })}
    </g>
  );
}

/** The warmth into the ground, three arrows as broad as the loss is large. */
function LossArrows({ loss }: { loss: number }) {
  const half = 0.5 + loss * 0.4;
  return (
    <g fill={bloodColour(BODY_C)}>
      {[200, 285, 370].map((x) => (
        <path key={x} d={`M${x - half},${SCENE.ground + 4}h${2 * half}v18h4l${-half - 4},10l${-half - 4},-10h4z`} />
      ))}
    </g>
  );
}

/** The duck's leg on the ground, drawn wide: the blood's way down, through the foot and back, coloured by its warmth. */
export function LegView({ leg, shown, clock }: { leg: Leg; shown: LegFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.countercurrent.scene.${key}`, o);
  const degrees = (c: number) => `${formatNumber(tenths(c), 1, locale)} °C`;
  const runs = bloodWay(leg, shown);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.countercurrent.view_leg")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        y={SCENE.ground}
        width={SCENE.width}
        height={SCENE.height - SCENE.ground}
        fill={leg.ground_c <= 0 ? ICE : SOIL}
      />
      <path d="M205,30V215C205,240 150,250 140,284H430C420,250 372,240 372,215V30Z" fill={SKIN} />
      <path d="M90,0C100,76 460,76 470,0Z" fill={DOWN} />
      {runs.map((way, k) => (
        <Vessels key={k} way={way} />
      ))}
      <g fill="none" stroke={PALE} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        {chevrons(runs.flat(), clock).map(({ x, y, turn }, k) => (
          <path
            key={k}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`}
            d="M-2.5,-4L2,0L-2.5,4"
          />
        ))}
      </g>
      <LossArrows loss={shown.loss_w} />
      <g fontSize={14} className="fill-current">
        <text x={SCENE.width / 2} y={20} textAnchor="middle" fill={PALE}>
          {s("body", { c: formatNumber(BODY_C, 0, locale) })}
        </text>
        <text x={154} y={226} textAnchor="end">
          {s("arrives")}
        </text>
        <text x={154} y={244} textAnchor="end" fontWeight={600}>
          {degrees(shown.arrives_c)}
        </text>
        <text x={412} y={226}>
          {s("leaves")}
        </text>
        <text x={412} y={244} fontWeight={600}>
          {degrees(shown.leaves_c)}
        </text>
        <text x={388} y={92}>
          {s("returns")}
        </text>
        <text x={388} y={110} fontWeight={600}>
          {degrees(shown.returns_c)}
        </text>
      </g>
      <g fontSize={14} fill={INK}>
        <text x={14} y={306}>
          {s("ground", { c: formatNumber(leg.ground_c, 0, locale) })}
        </text>
        <text x={SCENE.width / 2 + 5} y={346} textAnchor="middle" fontWeight={600}>
          {s("loss", { watts: watts(shown.loss_w, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** Both charts in their own units; the first has a row for its two lines' names. */
const CHART = { width: 360, height: 226, left: 34, right: 350, top: 40, base: 190 } as const;
const across = (part: number) => CHART.left + part * (CHART.right - CHART.left);
const upwards = (part: number) => CHART.base - part * (CHART.base - CHART.top);
const AXES = `M${CHART.left},${CHART.top}V${CHART.base}H${CHART.right}`;
const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${across(x).toFixed(1)},${upwards(y).toFixed(1)}`).join(" ");

/** The blood's temperature along the vessels, from the body to the foot: how far apart the two are at every place. */
export function ProfileChart({ leg }: { leg: Leg }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.countercurrent.chart.${key}`);
  const low = leg.ground_c < 0 ? GROUND_C[0] : 0;
  const high = (temperature: number) => (temperature - low) / (BODY_C - low);
  const places = profile(leg);
  const artery = places.map(([x, there]) => [x, high(there)] as const);
  const vein = places.map(([x, , back]) => [x, high(back)] as const);
  const middle = Math.floor(places.length / 2);
  const streams = [
    { key: "artery", points: artery, colour: hue(ARTERY_HUE), forth: true, at: 0 },
    { key: "vein", points: vein, colour: hue(VEIN_HUE), forth: leg.arrangement === "same", at: 0.5 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.countercurrent.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <polygon points={`${line(artery)} ${line([...vein].reverse())}`} fill="currentColor" fillOpacity={0.1} />
      <path d={AXES} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <g fontSize={10} className="fill-current">
        {[-10, 0, 10, 20, 30, 40]
          .filter((at) => at >= low)
          .map((at) => (
            <text key={at} x={CHART.left - 5} y={upwards(high(at)) + 3.5} textAnchor="end">
              {formatNumber(at, 0, locale)}
            </text>
          ))}
        <text x={6} y={12}>
          {c("up")}
        </text>
        <text x={CHART.left} y={CHART.base + 14}>
          {c("body")}
        </text>
        <text x={CHART.right} y={CHART.base + 14} textAnchor="end">
          {c("foot")}
        </text>
        {streams.map(({ key, at }) => (
          <text key={key} x={across(at) + 24} y={29}>
            {c(key)}
          </text>
        ))}
      </g>
      {streams.map(({ key, points, colour, forth, at }) => {
        const [x, y] = points[middle];
        const [, before] = points[middle - 1];
        const [, after] = points[middle + 1];
        const slope = Math.atan2(upwards(after) - upwards(before), across(2 / (points.length - 1)) - across(0));
        const turn = (slope * 180) / Math.PI + (forth ? 0 : 180);
        return (
          <g key={key} stroke={colour} fill="none" strokeWidth={2.2}>
            <line x1={across(at) + 2} x2={across(at) + 18} y1={25.5} y2={25.5} />
            <polyline points={line(points)} />
            <path
              d="M-5,-5L5,0L-5,5Z"
              fill={colour}
              strokeWidth={0}
              transform={`translate(${across(x).toFixed(1)} ${upwards(y).toFixed(1)}) rotate(${turn.toFixed(1)})`}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart: the watts it reaches up to. */
const MOST_W = 10;
const CONTACTS = 50;

/** What the feet cost over the contact between the vessels, for the page's start and the three ways they may lie. */
export function LossChart({ leg }: { leg: Leg }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.countercurrent.loss.${key}`, o);
  const most = CONTACT_W_K[1];
  const curve = (arrangement: Arrangement) =>
    Array.from({ length: CONTACTS + 1 }, (_, k): readonly [number, number] => {
      const part = k / CONTACTS;
      return [part, figures({ ...leg, arrangement, contact_w_k: part * most }).loss_w / MOST_W];
    });
  const colours = { apart: "currentColor", same: hue(SAME_HUE), opposite: hue(ARTERY_HUE) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.countercurrent.view_loss")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={AXES} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      {ARRANGEMENTS.map((arrangement) => (
        <polyline
          key={arrangement}
          points={line(curve(arrangement))}
          fill="none"
          stroke={colours[arrangement]}
          strokeWidth={2.2}
        />
      ))}
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={upwards(MEASURED_W / MOST_W)}
        y2={upwards(MEASURED_W / MOST_W)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <g fontSize={10} className="fill-current">
        {[0, 2, 4, 6, 8, 10].map((at) => (
          <text key={at} x={across(at / most)} y={CHART.base + 14} textAnchor={at === most ? "end" : "middle"}>
            {at}
          </text>
        ))}
        {[0, 5, 10].map((at) => (
          <text key={at} x={CHART.left - 5} y={upwards(at / MOST_W) + 3.5} textAnchor="end">
            {at}
          </text>
        ))}
        <text x={6} y={14}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("along")}
        </text>
        <text x={CHART.right} y={upwards(0.79)} textAnchor="end">
          {c("apart")}
        </text>
        <text x={CHART.right} y={upwards(0.56)} textAnchor="end">
          {c("same")}
        </text>
        <text x={across(0.2)} y={upwards(0.28)}>
          {c("opposite")}
        </text>
        <text x={CHART.right} y={upwards(0.155)} textAnchor="end">
          {c("measured", { watts: watts(MEASURED_W, locale) })}
        </text>
      </g>
    </svg>
  );
}
