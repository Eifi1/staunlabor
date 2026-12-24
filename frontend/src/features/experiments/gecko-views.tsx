/**
 * The drawings of the gecko on the pane: `PaneView` (the gecko by one foot from the glass,
 * or on the floor, and its sole magnified), `ForceChart` (what the foot holds over the
 * number of its tips) and `HairView` (a hair that holds and one that lets go).
 *
 * Apart from `gecko-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `gecko-sections.tsx` the text below it, and this
 * file the drawings. Every force and width written is the port's (`simulate/gecko.ts`);
 * the gecko, its fall and the hairs are the picture's.
 */

import { useTranslation } from "react-i18next";
import { superscriptNumber } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { footForce, GECKO_TIPS, type GeckoFigures, type Setup } from "./simulate/gecko";
import { STAGE, VIEW_FRAME } from "./stage";

const GECKO_HUE = 2;
const TOUCH_HUE = 3;
const WEIGHT_HUE = 1;

/** A length in the unit a reader would take, and how many of it a metre is. */
export function lengthUnit(m: number): { unit: string; per: number } {
  if (m >= 1e-3) return { unit: "mm", per: 1e3 };
  return m >= 1e-6 ? { unit: "µm", per: 1e6 } : { unit: "nm", per: 1e9 };
}

const writeLength = (m: number, locale: string) => {
  const { unit, per } = lengthUnit(m);
  return `${formatSig(m * per, locale, 3)} ${unit}`;
};

/** A force as the page writes it: "23.1 N", "1.46 mN", "14.6 µN". */
export function writeForce(newtons: number, locale: string): string {
  if (newtons >= 0.1) return `${formatSig(newtons, locale, 3)} N`;
  return newtons >= 1e-3 ? `${formatSig(newtons * 1e3, locale, 3)} mN` : `${formatSig(newtons * 1e6, locale, 3)} µN`;
}

// ── the gecko and its sole ───────────────────────────────────────────────────

const SCENE = { width: 480, height: 330, floor: 318 };
const PANE = { left: 12, right: 250, top: 34, thick: 10 };
/** The gecko in its own units, its foot at the origin, `middle` what it turns about; and where it hangs and lies. */
const GECKO = { scale: 0.72, footX: 100, middle: [18, 100], tail: 204, liesY: 288, loadX: 215 } as const;
const LENS = { left: 268, right: 468, top: 40, pane: 54, foot: 196 };
/** So many tips the magnifier shows side by side at most. */
const MOST_ACROSS = 8;

/** The gecko from above, stretched along the y axis under its foot at the origin. */
function GeckoBody() {
  const hue = useChartHue();
  const toes = (x: number, y: number, way: number) =>
    [-1.1, -0.55, 0, 0.55, 1.1].map((a) => `M${x},${y} l${12 * Math.sin(a)},${way * 11 * Math.cos(a)}`).join(" ");
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <g fill="none" stroke={hue(GECKO_HUE)} strokeWidth={8}>
        <path d="M0,12 L-3,40 L6,68" />
        <path d="M33,70 L52,84 L50,102" />
        <path d="M12,132 L-9,144 L-8,162" />
        <path d="M27,132 L49,143 L48,161" />
      </g>
      <path
        d={`M0,12 L-18,3 M0,12 L-10,3 M0,12 L0,3 M0,12 L10,3 M0,12 L18,3 ${toes(50, 102, 1)} ${toes(-8, 162, 1)} ${toes(48, 161, 1)}`}
        fill="none"
        stroke={hue(GECKO_HUE)}
        strokeWidth={5}
      />
      <path
        d="M10,60 C-4,82 -4,116 9,138 C12,166 14,184 18,204 C22,184 25,166 28,138 C41,116 42,82 28,60 C36,48 32,24 19,22 C7,24 3,48 10,60 Z"
        fill={hue(GECKO_HUE)}
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <g className="fill-current">
        <circle cx={11} cy={38} r={2.6} />
        <circle cx={28} cy={38} r={2.6} />
      </g>
    </g>
  );
}

/** What hangs from the tail: a block that grows with the kilograms, its string while the gecko hangs. */
function Load({ kg, drop }: { kg: number; drop: number }) {
  const locale = useLocale();
  if (kg <= 0) return null;
  const side = 14 + 16 * Math.cbrt(kg / 5);
  const tailX = GECKO.footX + GECKO.scale * GECKO.middle[0];
  const tailY = PANE.top + PANE.thick + GECKO.scale * GECKO.tail;
  const x = tailX + (GECKO.loadX - tailX) * drop;
  const y = tailY + 12 + (SCENE.floor - side - tailY - 12) * drop;
  return (
    <g>
      {drop === 0 && <line x1={x} x2={x} y1={tailY - 2} y2={y} stroke="currentColor" strokeWidth={1.4} />}
      <rect x={x - side / 2} y={y} width={side} height={side} rx={2} className="fill-current" fillOpacity={0.75} />
      <text x={x + side / 2 + 5} y={y + side / 2 + 4} fontSize={12} className="fill-current">
        {formatNumber(kg, 2, locale)} kg
      </text>
    </g>
  );
}

/** Which of `k` tips are drawn on the glass: `touching`, spread evenly. */
const touches = (i: number, k: number, touching: number) =>
  Math.floor(((i + 1) * touching) / k) > Math.floor((i * touching) / k);

/** The sole at the glass through a magnifier: at most eight tips side by side, however small they are. */
function Lens({ setup, across }: { setup: Setup; across: number }) {
  const hue = useChartHue();
  const { left, right, top, pane, foot } = LENS;
  const wide = (right - left) / across;
  const r = wide / 2;
  const touching = Math.max(1, Math.round((across * setup.touching_pct) / 100));
  const tips = Array.from({ length: across }, (_, i) => ({ x: left + i * wide, on: touches(i, across, touching) }));
  return (
    <g>
      {tips.map(({ x, on }) => {
        const y = pane + (on ? 0 : 9);
        return (
          <g key={x}>
            <path
              d={`M${x},${foot} V${y + r} A${r},${r} 0 0 1 ${x + wide},${y + r} V${foot}`}
              fill={hue(GECKO_HUE)}
              fillOpacity={on ? 0.75 : 0.3}
              stroke="currentColor"
            />
            {on && (
              <line
                x1={x + r - Math.max(3, r / 4)}
                x2={x + r + Math.max(3, r / 4)}
                y1={pane}
                y2={pane}
                stroke={hue(TOUCH_HUE)}
                strokeWidth={5}
              />
            )}
          </g>
        );
      })}
      <rect x={left} y={top} width={right - left} height={pane - top} className="fill-current" fillOpacity={0.18} />
      <rect x={left} y={top} width={right - left} height={foot - top} rx={3} fill="none" stroke="currentColor" />
    </g>
  );
}

/**
 * The gecko under its pane and the sole magnified. `drop` is how far it has fallen, from 0
 * at the glass to 1 on the floor; `sway` turns it about its foot, in degrees.
 */
export function PaneView({
  setup,
  shown,
  drop,
  sway = 0,
}: {
  setup: Setup;
  shown: GeckoFigures;
  drop: number;
  sway?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.gecko.scene.${key}`, o);
  const under = PANE.top + PANE.thick;
  const [midX, midY] = GECKO.middle;
  const hangsY = under + GECKO.scale * midY;
  const across = Math.min(MOST_ACROSS, Math.max(1, Math.round(Math.sqrt(setup.tips))));
  // Falling is slow at first: the square of the time, as everything falls.
  const fallen = drop * drop;
  const place = [GECKO.footX + GECKO.scale * midX * (1 - fallen), hangsY + (GECKO.liesY - hangsY) * fallen];
  const lines = [
    { key: "holds", force: shown.foot_n, colour: hue(TOUCH_HUE), y: 246 },
    { key: "pulls", force: shown.weight_n, colour: hue(WEIGHT_HUE), y: 268 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.gecko.view_scene.${shown.holds ? "hangs" : "lies"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PANE.left}
        y={PANE.top}
        width={PANE.right - PANE.left}
        height={PANE.thick}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
      />
      <line x1={12} x2={468} y1={SCENE.floor} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      <g transform={`rotate(${sway} ${GECKO.footX} ${under})`}>
        <Load kg={setup.load_kg} drop={fallen} />
        <g
          transform={`translate(${place[0]} ${place[1]}) rotate(${90 * fallen}) scale(${GECKO.scale}) translate(${-midX} ${-midY})`}
        >
          <GeckoBody />
        </g>
      </g>
      <Lens setup={setup} across={across} />
      <g fontSize={12} className="fill-current">
        <text x={PANE.left} y={24}>
          {w("pane")}
        </text>
        <text x={LENS.left} y={24}>
          {w("sole")}
        </text>
        <text x={LENS.left} y={215}>
          {w("window", { width: writeLength(across * shown.tip_width_m, locale) })}
        </text>
        {lines.map(({ key, force, colour, y }) => (
          <g key={key}>
            <rect x={LENS.left} y={y - 10} width={11} height={11} fill={colour} />
            <text x={LENS.left + 17} y={y}>
              {w(key, { force: writeForce(force, locale) })}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

// ── the force over the tips ──────────────────────────────────────────────────

const CHART = { width: 440, height: 250, left: 56, right: 424, top: 26, foot: 208 };
/** Both axes in powers of ten: the tips, and the force in newtons. */
const TIPS = { least: 0, most: 10 };
const FORCE = { least: -5, most: 3 };

/** What the foot holds over the number of its tips, both axes in powers of ten, and what pulls at it. */
export function ForceChart({ setup, shown }: { setup: Setup; shown: GeckoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.gecko.chart.${key}`);
  const { left, right, top, foot } = CHART;
  const x = (tips: number) => left + ((Math.log10(tips) - TIPS.least) / (TIPS.most - TIPS.least)) * (right - left);
  const y = (n: number) => foot - ((Math.log10(n) - FORCE.least) / (FORCE.most - FORCE.least)) * (foot - top);
  const pull = y(shown.weight_n);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.gecko.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-5, -3, -1, 1, 3].map((power) => (
        <g key={power}>
          <line
            x1={left}
            x2={right}
            y1={y(10 ** power)}
            y2={y(10 ** power)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={left - 6} y={y(10 ** power) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {power === 3 ? `${formatNumber(1, 0, locale)} kN` : writeForce(10 ** power, locale)}
          </text>
        </g>
      ))}
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      <line
        x1={x(GECKO_TIPS)}
        x2={x(GECKO_TIPS)}
        y1={top}
        y2={foot}
        stroke={hue(GECKO_HUE)}
        strokeWidth={2}
        strokeDasharray="2 4"
      />
      <line x1={left} x2={right} y1={pull} y2={pull} stroke={hue(WEIGHT_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      <line
        x1={x(1)}
        x2={x(10 ** TIPS.most)}
        y1={y(footForce(1, setup.touching_pct))}
        y2={y(footForce(10 ** TIPS.most, setup.touching_pct))}
        stroke={hue(TOUCH_HUE)}
        strokeWidth={3}
      />
      <circle
        cx={x(setup.tips)}
        cy={y(shown.foot_n)}
        r={5.5}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={11} className="fill-current">
        <text x={4} y={13}>
          {c("up")}
        </text>
        <text x={left + 6} y={pull - 6}>
          {c("weight")}
        </text>
        <text x={x(GECKO_TIPS) - 6} y={foot - 8} textAnchor="end">
          {c("gecko")}
        </text>
        {[0, 2, 4, 6, 8, 10].map((power) => (
          <text key={power} x={x(10 ** power)} y={foot + 15} textAnchor="middle">
            {power === 0 ? "1" : `10${superscriptNumber(power)}`}
          </text>
        ))}
        <text x={right} y={foot + 33} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

const HAIRS = { width: 440, height: 178, pane: 40, long: 96 };

/** One hair at the glass, `degrees` steep to it, on the glass or `off` it, and pulled along its own length. */
function Hair({ at, degrees, off }: { at: number; degrees: number; off: boolean }) {
  const hue = useChartHue();
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)];
  const top = HAIRS.pane + (off ? 14 : 4);
  const fork = [at + 22 * cos, top + 22 * sin];
  const end = [at + HAIRS.long * cos, top + HAIRS.long * sin];
  const tip = [end[0] + 24 * cos, end[1] + 24 * sin];
  const arc = 62;
  return (
    <g strokeLinecap="round">
      <path
        d={[-14, -7, 0, 7].map((d) => `M${fork[0]},${fork[1]} L${at + d},${top}`).join(" ")}
        stroke={hue(off ? GECKO_HUE : TOUCH_HUE)}
        strokeWidth={3}
        fill="none"
      />
      <line x1={fork[0]} y1={fork[1]} x2={end[0]} y2={end[1]} stroke={hue(GECKO_HUE)} strokeWidth={7} />
      <line x1={end[0]} y1={end[1]} x2={tip[0]} y2={tip[1]} stroke="currentColor" strokeWidth={2} />
      <polygon
        points={`${tip[0] + 7 * cos},${tip[1] + 7 * sin} ${tip[0] - 5 * sin},${tip[1] + 5 * cos} ${tip[0] + 5 * sin},${tip[1] - 5 * cos}`}
        className="fill-current"
      />
      <path
        d={`M${at + arc},${top} A${arc},${arc} 0 0 1 ${at + arc * cos},${top + arc * sin}`}
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 4"
      />
    </g>
  );
}

/** Two hairs at the glass: one drawn along it, which holds, and one stood up, which has let go. */
export function HairView() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.gecko.hairs.${key}`);
  return (
    <svg
      viewBox={`0 0 ${HAIRS.width} ${HAIRS.height}`}
      role="img"
      aria-label={t("experiments.gecko.view_hairs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={10}
        y={HAIRS.pane - 10}
        width={420}
        height={10}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
      />
      <Hair at={36} degrees={18} off={false} />
      <Hair at={262} degrees={48} off />
      <g fontSize={12} className="fill-current">
        <text x={10} y={20}>
          {w("flat")}
        </text>
        <text x={236} y={20}>
          {w("steep")}
        </text>
        <text x={10} y={166}>
          {w("holds")}
        </text>
        <text x={236} y={166}>
          {w("lets_go")}
        </text>
      </g>
    </svg>
  );
}
