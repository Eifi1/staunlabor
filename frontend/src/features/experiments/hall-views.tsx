/**
 * The drawings of the current that steps aside: `StripView` (the strip from above
 * between its two contacts, what runs in it, its charged edges and the meter from
 * edge to edge), `VoltageChart` (the voltage over the field, beside the strip of the
 * other sign) and `KindsView` (positive charges and negative ones, both pushed to the
 * same edge).
 *
 * Apart from `hall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `hall-sections.tsx` the text below it, and
 * this file the drawings. Every voltage drawn is the port's (`simulate/hall.ts`); how
 * many charges are drawn and how fast they drift is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STRIPS, voltage, type HallFigures, type Setup, type StripName } from "./simulate/hall";
import { STAGE, VIEW_FRAME } from "./stage";

const POSITIVE_HUE = 2;
const NEGATIVE_HUE = 1;
const FIELD_HUE = 4;
const EDGE_HUE = 3;
/** The strongest field on the page, mT. */
const MOST_MT = 300;

/** Metals give microvolts, germanium millivolts: the unit, and how many of it a volt is. */
const unitOf = (name: StripName) => (STRIPS[name].most_a > 1 ? { unit: "µV", per: 1e6 } : { unit: "mV", per: 1e3 });

/** As many digits after the point as make three that count, for a number of any size. */
export const digitsOf = (value: number) =>
  value === 0 ? 0 : Math.min(4, Math.max(0, 2 - Math.floor(Math.log10(Math.abs(value)))));

/** A voltage as the meter and the words write it: "−9.00 µV". */
export function writeVolts(name: StripName, volts: number, locale: string): string {
  const { unit, per } = unitOf(name);
  // `|| 0`: copper without a field is −0 V, which would be written with its minus.
  const value = volts * per || 0;
  return `${formatNumber(value, digitsOf(value), locale)} ${unit}`;
}

/** A plus or a minus of strokes, so that both are as wide and as bold. */
function Sign({ x, y, plus, size = 4 }: { x: number; y: number; plus: boolean; size?: number }) {
  return (
    <path
      d={`M${x - size},${y} H${x + size}${plus ? ` M${x},${y - size} V${y + size}` : ""}`}
      stroke="currentColor"
      strokeWidth={2}
    />
  );
}

/** A charge with its sign. */
function Charge({ x, y, plus, r = 8 }: { x: number; y: number; plus: boolean; r?: number }) {
  const hue = useChartHue();
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={hue(plus ? POSITIVE_HUE : NEGATIVE_HUE)} fillOpacity={0.45} />
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" />
      <Sign x={x} y={y} plus={plus} size={r / 2} />
    </g>
  );
}

/** A straight arrow; under 7 units nothing but its head would be left, so nothing is drawn. */
function Arrow({
  from,
  to,
  colour,
}: {
  from: readonly [number, number];
  to: readonly [number, number];
  colour: string;
}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const long = Math.hypot(dx, dy);
  if (long < 7) return null;
  const [ux, uy] = [dx / long, dy / long];
  const [bx, by] = [to[0] - 7 * ux, to[1] - 7 * uy];
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} stroke={colour} strokeWidth={3} />
      <polygon points={`${to[0]},${to[1]} ${bx - 5 * uy},${by + 5 * ux} ${bx + 5 * uy},${by - 5 * ux}`} fill={colour} />
    </g>
  );
}

// ── the strip ────────────────────────────────────────────────────────────────

/** The scene in its own units: the strip from above, the magnet's patch round it, the wires, the meter. */
const SCENE = { width: 480, height: 300, left: 74, right: 366, top: 84, foot: 216, middle: 150, tap: 220 };
const FIELD = { left: 94, right: 346, top: 60, foot: 240 };
const WIRE = { x: 434, up: 54, down: 246 };
const METER = { left: 396, top: 114, width: 76, height: 74, pivot: 168, needle: 36, most: 50 };
/** Where the field's marks stand, clear of the wire in the middle. */
const MARKS = [112, 148, 184, 256, 292, 328] as const;
/** How many charges a row has, and how many places for a charge on an edge. */
const IN_ROW = 5;
const ON_EDGE = 9;

/** The field's marks: an arrow's feathers where it points away, its tip where it comes towards the reader. */
function FieldPatch({ fieldMt }: { fieldMt: number }) {
  const hue = useChartHue();
  const share = Math.abs(fieldMt) / MOST_MT;
  if (share === 0) return null;
  return (
    <g>
      <rect
        x={FIELD.left}
        y={FIELD.top}
        width={FIELD.right - FIELD.left}
        height={FIELD.foot - FIELD.top}
        fill={hue(FIELD_HUE)}
        fillOpacity={0.06 + 0.2 * share}
      />
      <g stroke="currentColor" strokeWidth={1.4} fill="none">
        {[72, 228].flatMap((y) =>
          MARKS.map((x) => (
            <g key={`${x} ${y}`}>
              <circle cx={x} cy={y} r={7} />
              {fieldMt > 0 ? (
                <path d={`M${x - 5},${y - 5} l10,10 M${x + 5},${y - 5} l-10,10`} />
              ) : (
                <circle cx={x} cy={y} r={2} className="fill-current" />
              )}
            </g>
          )),
        )}
      </g>
    </g>
  );
}

/** What has gathered on the two edges: the more, the higher the voltage is against `most`. */
function Edges({ volts, most }: { volts: number; most: number }) {
  const count = volts === 0 ? 0 : Math.max(1, Math.round((ON_EDGE * Math.abs(volts)) / most));
  const places = Array.from({ length: ON_EDGE }, (_, k) => k)
    // From the middle outwards, so that a few stand together.
    .sort((a, b) => Math.abs(a - (ON_EDGE - 1) / 2) - Math.abs(b - (ON_EDGE - 1) / 2))
    .slice(0, count);
  return (
    <g>
      {places.map((k) => {
        const x = SCENE.left + 20 + (k * (SCENE.right - SCENE.left - 40)) / (ON_EDGE - 1);
        return (
          <g key={k}>
            <Sign x={x} y={SCENE.top + 10} plus={volts > 0} />
            <Sign x={x} y={SCENE.foot - 10} plus={volts < 0} />
          </g>
        );
      })}
    </g>
  );
}

/** What runs: three rows, the middle one's third charge with the two pushes on it, one as strong as the other. */
function Runners({ charge, fieldMt, round }: { charge: number; fieldMt: number; round: number }) {
  const hue = useChartHue();
  const span = SCENE.right - SCENE.left - 24;
  const at = (part: number) => SCENE.left + 12 + ((((part + charge * round) % 1) + 1) % 1) * span;
  const marked = at(0.5);
  const push = (10 + (28 * Math.abs(fieldMt)) / MOST_MT) * Math.sign(fieldMt);
  const { middle } = SCENE;
  const rim = 9 * Math.sign(fieldMt);
  return (
    <g>
      {[118, 182].flatMap((y) =>
        Array.from({ length: IN_ROW }, (_, k) => (
          <Charge key={`${y} ${k}`} x={at(k / IN_ROW)} y={y} plus={charge > 0} r={7} />
        )),
      )}
      {Array.from({ length: IN_ROW }, (_, k) => (
        <Charge key={k} x={at((k + 0.5) / IN_ROW)} y={middle} plus={charge > 0} />
      ))}
      {fieldMt !== 0 && (
        <>
          <Arrow from={[marked, middle - rim]} to={[marked, middle - rim - push]} colour={hue(FIELD_HUE)} />
          <Arrow from={[marked, middle + rim]} to={[marked, middle + rim + push]} colour={hue(EDGE_HUE)} />
        </>
      )}
    </g>
  );
}

/** The meter between the edges, its needle upright at naught, its reading in it. */
function Meter({ share, reading }: { share: number; reading: string }) {
  const { left, top, width, height, pivot, needle, most } = METER;
  const turn = (Math.min(1, Math.max(-1, share)) * most * Math.PI) / 180;
  const tick = (degrees: number, from: number, to: number) => {
    const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
    return `M${WIRE.x + from * sin},${pivot - from * cos} L${WIRE.x + to * sin},${pivot - to * cos}`;
  };
  return (
    <g>
      <rect x={left} y={top} width={width} height={height} rx={6} className="fill-surface" />
      <rect x={left} y={top} width={width} height={height} rx={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <path d={[-most, 0, most].map((d) => tick(d, 40, 46)).join(" ")} stroke="currentColor" fill="none" />
      <line
        x1={WIRE.x}
        y1={pivot}
        x2={WIRE.x + needle * Math.sin(turn)}
        y2={pivot - needle * Math.cos(turn)}
        stroke="currentColor"
        strokeWidth={2.4}
      />
      <text x={WIRE.x} y={top + height - 5} fontSize={12} textAnchor="middle" className="fill-current">
        {reading}
      </text>
    </g>
  );
}

/**
 * The strip from above. The current runs to the right through both contacts, the field
 * goes through the paper, and what runs is pushed to one edge until the edge pushes back.
 * `round` counts how often the drawn charges have gone along the strip.
 */
export function StripView({ setup, shown, round }: { setup: Setup; shown: HallFigures; round: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.hall.scene.${key}`);
  const { left, right, top, foot, middle, tap } = SCENE;
  const most = Math.abs(voltage({ ...setup, current_a: STRIPS[setup.strip].most_a }, MOST_MT));
  const field = setup.field_mt === 0 ? "none" : setup.field_mt > 0 ? "away" : "towards";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hall.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FieldPatch fieldMt={setup.field_mt} />
      <path
        d={`M${tap},${top} V${WIRE.up} H${WIRE.x} V${METER.top} M${tap},${foot} V${WIRE.down} H${WIRE.x} V${METER.top + METER.height}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={left} y={top} width={right - left} height={foot - top} className="fill-surface" />
      <rect x={left} y={top} width={right - left} height={foot - top} className="fill-current" fillOpacity={0.12} />
      <rect x={left} y={top} width={right - left} height={foot - top} fill="none" stroke="currentColor" />
      {[left - 14, right].map((x) => (
        <rect key={x} x={x} y={top} width={14} height={foot - top} className="fill-current" fillOpacity={0.55} />
      ))}
      <Arrow from={[12, middle]} to={[54, middle]} colour="currentColor" />
      <Edges volts={shown.voltage_v} most={most} />
      <Runners charge={shown.charge} fieldMt={setup.field_mt} round={round} />
      <Meter share={shown.voltage_v / most} reading={writeVolts(setup.strip, shown.voltage_v, locale)} />
      <g fontSize={13} className="fill-current">
        <text x={12} y={20}>
          {w(field)}
        </text>
        <text x={12} y={39}>
          {w(shown.charge > 0 ? "holes" : "electrons")}
        </text>
        <text x={12} y={top - 8}>
          {w("current")}
        </text>
        {field !== "none" && (
          <g fontSize={12}>
            <rect x={12} y={271} width={12} height={12} fill={hue(FIELD_HUE)} />
            <text x={30} y={281}>
              {w("push_field")}
            </text>
            <rect x={246} y={271} width={12} height={12} fill={hue(EDGE_HUE)} />
            <text x={264} y={281}>
              {w("push_edge")}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}

// ── the voltage over the field ───────────────────────────────────────────────

const CHART = { width: 440, height: 236, left: 56, right: 344, top: 26, foot: 196 };
/** The strip of the same kind with the other sign. */
const PARTNER: Readonly<Record<StripName, StripName>> = {
  copper: "zinc",
  zinc: "copper",
  n_germanium: "p_germanium",
  p_germanium: "n_germanium",
};

/** A round step that puts two or three ticks between naught and `most`. */
function stepFor(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most / 2));
  return ([5, 2, 1].find((k) => k * ten <= most / 2) ?? 1) * ten;
}

/** The voltage over the field for the strip that is in, and thin for the one of the other sign, alike in all else. */
export function VoltageChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = CHART;
  const middle = (top + foot) / 2;
  const { unit, per } = unitOf(setup.strip);
  const other = { ...setup, strip: PARTNER[setup.strip] };
  const most = per * Math.max(...[setup, other].map((s) => Math.abs(voltage(s, MOST_MT))));
  const x = (mt: number) => (left + right) / 2 + (mt / MOST_MT) * ((right - left) / 2);
  const y = (value: number) => middle - (value / most) * ((foot - top) / 2);
  const step = stepFor(most);
  const reach = Math.floor(most / step + 1e-9);
  const ticks = Array.from({ length: 2 * reach + 1 }, (_, k) => (k - reach) * step);
  const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hall.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((value) => (
        <line
          key={value}
          x1={left}
          x2={right}
          y1={y(value)}
          y2={y(value)}
          stroke="currentColor"
          strokeOpacity={value === 0 ? 0.8 : 0.2}
        />
      ))}
      <line x1={x(0)} x2={x(0)} y1={top} y2={foot} stroke="currentColor" strokeOpacity={0.8} />
      {[other, setup].map((s) => (
        <line
          key={s.strip}
          x1={left}
          x2={right}
          y1={y(per * voltage(s, -MOST_MT))}
          y2={y(per * voltage(s, MOST_MT))}
          stroke={hue(STRIPS[s.strip].hall_m3_c > 0 ? POSITIVE_HUE : NEGATIVE_HUE)}
          strokeWidth={s === setup ? 3 : 1.5}
          strokeDasharray={s === setup ? undefined : "5 4"}
        />
      ))}
      <circle
        cx={x(setup.field_mt)}
        cy={y(per * voltage(setup, setup.field_mt))}
        r={5}
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={2}
      />
      <g fontSize={11} className="fill-current">
        <text x={4} y={12}>
          {t("experiments.hall.chart.up", { unit })}
        </text>
        <text x={right} y={foot + 32} textAnchor="end">
          {t("experiments.hall.chart.along")}
        </text>
        {ticks.map((value) => (
          <text key={value} x={left - 9} y={y(value) + 4} textAnchor="end">
            {formatNumber(value, digits, locale)}
          </text>
        ))}
        {[-300, -150, 0, 150, 300].map((mt) => (
          <text key={mt} x={x(mt)} y={foot + 15} textAnchor="middle">
            {formatNumber(mt, 0, locale)}
          </text>
        ))}
        {[setup, other].map((s) => (
          <text
            key={s.strip}
            x={right + 9}
            y={y(per * voltage(s, MOST_MT)) + 4}
            fontWeight={s === setup ? 600 : undefined}
          >
            {t(`experiments.hall.chart.${s.strip}`)}
          </text>
        ))}
      </g>
    </svg>
  );
}

// ── the trick ────────────────────────────────────────────────────────────────

const KINDS = { width: 440, height: 176, wide: 200, top: 34, foot: 130 };

/** Charges of either sign under the same current: they run opposite ways and are pushed to the same edge. */
export function KindsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.hall.kinds.${key}`);
  const { wide, top, foot } = KINDS;
  const middle = 92;
  return (
    <svg
      viewBox={`0 0 ${KINDS.width} ${KINDS.height}`}
      role="img"
      aria-label={t("experiments.hall.view_kinds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[
        { key: "positive", left: 10, plus: true },
        { key: "negative", left: 230, plus: false },
      ].map(({ key, left, plus }) => {
        const centre = left + wide / 2;
        const way = plus ? 1 : -1;
        return (
          <g key={key}>
            <rect x={left} y={top} width={wide} height={foot - top} className="fill-current" fillOpacity={0.12} />
            <rect x={left} y={top} width={wide} height={foot - top} fill="none" stroke="currentColor" />
            {Array.from({ length: 7 }, (_, k) => left + 16 + k * 28).map((x) => (
              <g key={x}>
                <Sign x={x} y={top + 10} plus={plus} />
                <Sign x={x} y={foot - 10} plus={!plus} />
              </g>
            ))}
            <Arrow from={[centre + 9 * way, middle]} to={[centre + 60 * way, middle]} colour="currentColor" />
            <Arrow from={[centre, middle - 9]} to={[centre, middle - 38]} colour={hue(FIELD_HUE)} />
            <Charge x={centre} y={middle} plus={plus} />
            <g fontSize={12} className="fill-current" textAnchor="middle">
              <text x={centre} y={20}>
                {w(key)}
              </text>
              <text x={centre} y={foot + 34}>
                {w("current")}
              </text>
            </g>
            <Arrow from={[left + 30, foot + 14]} to={[left + wide - 30, foot + 14]} colour="currentColor" />
          </g>
        );
      })}
    </svg>
  );
}
