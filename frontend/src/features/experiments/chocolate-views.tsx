/**
 * The drawings of the chocolate's page: `ChocolateView` (the thermometer with the six melting points and the chocolate
 * with its crystals), `CourseChart` (temperature and shares over time) and `SeedsView`, the trick's.
 *
 * Apart from `chocolate-page.tsx` from the first line (the size limits). Every number drawn is the port's
 * (`simulate/chocolate.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FIVE_C, MELTS_C, QUICK_C, rebuiltBySeeds, SET_MIN, START_C, type Point } from "./simulate/chocolate";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the thermometer's column and its ends, the chocolate's corner and one square of it. */
const SCENE = { width: 420, height: 266, mercury: 50, top: 24, bottom: 236, x: 150, y: 34, square: 13 };
const COLUMNS = 20;
const SQUARES = 240;
const COLDEST_C = 5;
const FORMS = ["I", "II", "III", "IV", "V", "VI"] as const;
/** Chocolate's brown and the crystals on it, alike by day and by night, since they stand on the brown. */
const BROWN = "#5a3423";
const FIVE_FILL = "#f6e3c0";
const QUICK_FILL = "#e8955a";
const FIVE_HUE = 0;
const QUICK_HUE = 1;
const TEMP_HUE = 4;

/** The order the squares set in: scattered, each once (77 and 240 share no divisor). */
const ORDER = Array.from({ length: SQUARES }, (_, k) => (k * 77) % SQUARES);

type Crystal = "five" | "rebuilt" | "quick" | "liquid";

/** What the k-th square to set holds: form V from the front, from the back what was rebuilt and then the quick forms. */
function crystalAt(k: number, at: Point): Crystal {
  const rebuilt = Math.round(SQUARES * Math.min(at.rebuilt, at.five));
  const quick = Math.round(SQUARES * at.quick);
  const five = Math.round(SQUARES * at.five) - rebuilt;
  if (k < five) return "five";
  if (k >= SQUARES - rebuilt) return "rebuilt";
  return k >= SQUARES - rebuilt - quick ? "quick" : "liquid";
}

/** One crystal in a square: form V a filled diamond, rebuilt an open one, a quick form a dot. */
function Glyph({ kind, x, y }: { kind: Crystal; x: number; y: number }) {
  if (kind === "liquid") return null;
  if (kind === "quick") return <circle cx={x} cy={y} r={3.4} fill={QUICK_FILL} />;
  const d = `M${x},${y - 5.2} L${x + 5.2},${y} L${x},${y + 5.2} L${x - 5.2},${y} Z`;
  return kind === "five" ? (
    <path d={d} fill={FIVE_FILL} />
  ) : (
    <path d={d} fill="none" stroke={FIVE_FILL} strokeWidth={1.4} />
  );
}

const tempY = (c: number) => SCENE.bottom - ((c - COLDEST_C) / (START_C - COLDEST_C)) * (SCENE.bottom - SCENE.top);

/** The thermometer: the chocolate's temperature, and the six forms at their melting points, strong while they last. */
function Thermometer({ tempC }: { tempC: number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { mercury, top, bottom } = SCENE;
  const level = tempY(tempC);
  return (
    <g>
      <rect
        x={mercury + 10}
        y={tempY(FIVE_C)}
        width={78}
        height={tempY(QUICK_C) - tempY(FIVE_C)}
        fill={hue(FIVE_HUE)}
        fillOpacity={0.18}
      />
      <rect
        x={mercury - 5}
        y={top - 6}
        width={10}
        height={bottom - top + 12}
        rx={5}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <rect x={mercury - 3} y={level} width={6} height={bottom + 4 - level} rx={2} fill={hue(TEMP_HUE)} />
      <text x={mercury - 9} y={level + 4} fontSize={11} fontWeight={600} textAnchor="end" className="fill-current">
        {formatNumber(tempC, 1, locale)}°
      </text>
      {MELTS_C.map((melts, k) => {
        const lasts = tempC < melts;
        return (
          <g key={melts} opacity={lasts ? 1 : 0.4}>
            <line
              x1={mercury + 6}
              y1={tempY(melts)}
              x2={mercury + 24}
              y2={tempY(melts)}
              stroke="currentColor"
              strokeWidth={lasts ? 2.4 : 1}
              strokeDasharray={lasts ? undefined : "3 2"}
            />
            <text
              x={mercury + 28}
              y={tempY(melts) + 3.6}
              fontSize={10.5}
              fontWeight={lasts ? 700 : 400}
              className="fill-current"
            >
              {`${FORMS[k]}  ${formatNumber(melts, 1, locale)}°`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The chocolate at one moment of its course: on the left its temperature against the six melting points, the gap in
 * which of forms I to V only the fifth lasts shaded; on the right its fat as 240 squares, each liquid or a crystal; the
 * stage above, the key below.
 */
export function ChocolateView({ at }: { at: Point }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.chocolate.${key}`);
  const { x, y, square } = SCENE;
  const [across, down] = [COLUMNS * square, (SQUARES / COLUMNS) * square];
  const below = y + down;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={c("view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Thermometer tempC={at.temp_c} />
      <text x={x} y={y - 12} fontSize={13} fontWeight={600} className="fill-current">
        {c(`stage.${at.stage}`)}
      </text>
      <rect x={x - 4} y={y - 4} width={across + 8} height={down + 8} rx={6} fill={BROWN} />
      {ORDER.map((place, k) => (
        <Glyph
          key={place}
          kind={crystalAt(k, at)}
          x={x + ((place % COLUMNS) + 0.5) * square}
          y={y + (Math.floor(place / COLUMNS) + 0.5) * square}
        />
      ))}
      {(["five", "quick", "rebuilt"] as const).map((kind, row) => (
        <g key={kind}>
          <rect x={x - 4} y={below + 11 + row * 18} width={15} height={15} rx={3} fill={BROWN} />
          <Glyph kind={kind} x={x + 3.5} y={below + 18.5 + row * 18} />
          <text x={x + 17} y={below + 22.5 + row * 18} fontSize={11.5} className="fill-current">
            {c(`scene.${kind}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The chart in its own units: the course up to `split`, the four days after beyond it; two panels. */
const CHART = { width: 340, height: 216, left: 34, split: 262, right: 330, tops: [20, 122], bottoms: [98, 194] };

/** The temperature above and the shares below, over the minutes to the end in the mould and, squeezed, the four days
 *  after; the present moment as a line. */
export function CourseChart({ points, now }: { points: Point[]; now: Point }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chocolate.chart.${key}`);
  const { left, split, right, tops, bottoms } = CHART;
  const end = points[points.length - 1].minute;
  const poured = points.find((p) => p.stage === "mould")?.minute ?? 0;
  const set = poured + SET_MIN;
  const x = (p: Point) =>
    p.stage === "kept"
      ? split + ((p.minute - set) / (end - set)) * (right - split)
      : left + (p.minute / set) * (split - left);
  const yTemp = (v: number) => bottoms[0] - ((v - COLDEST_C) / (START_C - COLDEST_C)) * (bottoms[0] - tops[0]);
  const yShare = (v: number) => bottoms[1] - v * (bottoms[1] - tops[1]);
  const line = (y: (p: Point) => number) => points.map((p) => `${x(p).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const text = { fontSize: 9.5, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.chocolate.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={left}
        y={yTemp(FIVE_C)}
        width={right - left}
        height={yTemp(QUICK_C) - yTemp(FIVE_C)}
        fill={hue(FIVE_HUE)}
        fillOpacity={0.18}
      />
      {tops.map((top, k) => (
        <path
          key={top}
          d={`M${left},${top} V${bottoms[k]} H${right} M${split},${top} V${bottoms[k]}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.7}
        />
      ))}
      <polyline points={line((p) => yTemp(p.temp_c))} fill="none" stroke={hue(TEMP_HUE)} strokeWidth={2} />
      <polyline points={line((p) => yShare(p.five))} fill="none" stroke={hue(FIVE_HUE)} strokeWidth={2.4} />
      <polyline
        points={line((p) => yShare(p.quick))}
        fill="none"
        stroke={hue(QUICK_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      <polyline
        points={line((p) => yShare(p.rebuilt))}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeDasharray="1.5 3"
      />
      <line x1={x(now)} y1={tops[0]} x2={x(now)} y2={bottoms[1]} stroke="currentColor" strokeWidth={1} />
      <text x={4} y={12} {...text}>
        {c("temp")}
      </text>
      <text x={4} y={114} {...text}>
        {c("share")}
      </text>
      {[COLDEST_C, 25, START_C].map((v) => (
        <text key={v} x={left - 4} y={yTemp(v) + 3} textAnchor="end" {...text}>
          {v}°
        </text>
      ))}
      {[0, 1].map((v) => (
        <text key={v} x={left - 4} y={yShare(v) + 3} textAnchor="end" {...text}>
          {100 * v} %
        </text>
      ))}
      <text x={left} y={209} {...text}>
        0
      </text>
      <text x={split - 3} y={209} textAnchor="end" {...text}>
        {`${formatNumber(set, 0, locale)} min`}
      </text>
      <text x={right} y={209} textAnchor="end" {...text}>
        {c("days")}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units. */
const TRICK = { width: 340, height: 190, left: 40, right: 328, top: 24, base: 150 };
/** The seeds along it, as shares of the fat: from the port's least to its most, the steps equal as factors. */
const SHARES = Array.from({ length: 28 }, (_, k) => 0.0001 * 500 ** (k / 27)).map((s) => Math.min(0.05, s));
const TRICK_SET_C = 18;

/** How much of the bar is rebuilt in the solid, over the seeds it was poured with, the tempering's 1 to 3 % shaded. */
export function SeedsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.chocolate.trick.${key}`);
  const curve = useMemo(() => rebuiltBySeeds(SHARES, TRICK_SET_C), []);
  const { left, right, top, base } = TRICK;
  const x = (share: number) => left + (Math.log(share / 0.0001) / Math.log(500)) * (right - left);
  const y = (part: number) => base - (part / 0.6) * (base - top);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.chocolate.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={x(0.01)} y={top} width={x(0.03) - x(0.01)} height={base - top} fill={hue(FIVE_HUE)} fillOpacity={0.18} />
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <polyline
        points={curve.map(([share, part]) => `${x(share).toFixed(1)},${y(part).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(QUICK_HUE)}
        strokeWidth={2.4}
      />
      <text x={4} y={13} fontSize={10.5} className="fill-current">
        {c("up")}
      </text>
      {[0, 0.3, 0.6].map((part) => (
        <text key={part} x={left - 5} y={y(part) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {`${Math.round(100 * part)} %`}
        </text>
      ))}
      {[0.0001, 0.001, 0.01].map((share, k) => (
        <g key={share}>
          <line x1={x(share)} y1={base} x2={x(share)} y2={base + 4} stroke="currentColor" />
          <text x={x(share)} y={base + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {`${formatNumber(100 * share, 2 - k, locale)} %`}
          </text>
        </g>
      ))}
      <text x={right} y={TRICK.height - 7} fontSize={10.5} textAnchor="end" className="fill-current">
        {c("along")}
      </text>
    </svg>
  );
}
