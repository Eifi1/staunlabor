/**
 * The drawings of the gears that know eclipses: `DialView`, `TrainView`, `SarosView`, `WobbleChart`, `SlotView`. The page holds
 * the state and the play, `antikythera-sections.tsx` the text below it. Every number is the port's (`simulate/antikythera.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  glyphs,
  LAST_WHEEL,
  MOON_TRAIN,
  moonWobbleDeg,
  PIN_MM,
  SAROS_MONTHS,
  SAROS_TURNS,
  wobbleDeg,
  type MoonFigures,
  type Setup,
} from "./simulate/antikythera";
import { STAGE, VIEW_FRAME } from "./stage";

const MOON_HUE = 0;
const SUN_HUE = 1;
const WHEEL_HUE = 2;
/** Words over a line: the drawing's ground around each letter. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

function useWords() {
  const { t } = useTranslation();
  return (key: string, values?: Record<string, string>) => t(`experiments.antikythera.${key}`, values);
}

/** A place `r` from a middle, `deg` clockwise from the top. */
function place(x: number, y: number, r: number, deg: number): readonly [number, number] {
  const angle = (deg * Math.PI) / 180;
  return [x + r * Math.sin(angle), y - r * Math.cos(angle)];
}

/** The Moon's face `phase` degrees from the Sun: a dark disc and its lit part, waxing on the right. */
function MoonFace({ at, r, phase }: { at: readonly [number, number]; r: number; phase: number }) {
  const waxing = phase <= 180 ? phase : 360 - phase;
  const edge = Math.abs(r * Math.cos((waxing * Math.PI) / 180));
  const lit = `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${edge.toFixed(2)} ${r} 0 0 ${waxing < 90 ? 0 : 1} 0 ${-r}Z`;
  return (
    <g transform={`translate(${at[0].toFixed(2)} ${at[1].toFixed(2)})`}>
      <circle r={r} fill="#3b3f4a" stroke="currentColor" strokeWidth={1.5} />
      <path d={lit} fill="#f4efdc" transform={phase <= 180 ? undefined : "scale(-1 1)"} />
    </g>
  );
}

const DIAL = { width: 360, height: 250, x: 122, y: 125, r: 112, ring: 96, side: 300 } as const;
/** Within this many degrees of it a new or a full moon is called so. */
const CLOSE_DEG = 15;
/** A machine off by less than this draws no second place for the Moon: the two lines would lie on each other. */
const SEEN_DEG = 1;

function phaseName(phase: number): string {
  if (phase < CLOSE_DEG || phase > 360 - CLOSE_DEG) return "new";
  if (Math.abs(phase - 180) < CLOSE_DEG) return "full";
  return phase < 180 ? "waxing" : "waning";
}

/** The front dial: the Sun's pointer and the Moon's on the ring of the zodiac, the Moon's face and the time cranked. */
export function DialView({ setup, shown }: { setup: Setup; shown: MoonFigures }) {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, x, y, r, ring, side } = DIAL;
  const [sunX, sunY] = place(x, y, 56, shown.sun_deg);
  const [sunEndX, sunEndY] = place(x, y, 92, shown.sun_deg);
  const ball = place(x, y, 82, shown.moon_deg);
  const [realX, realY] = place(x, y, ring, shown.moon_deg - shown.drift_deg);
  const off = Math.abs(((((shown.drift_deg + 180) % 360) + 360) % 360) - 180);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={w("view_dial")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={x} cy={y} r={ring} fill="none" stroke="currentColor" />
      {Array.from({ length: 36 }, (_, i) => {
        const sign = i % 3 === 0;
        const [x1, y1] = place(x, y, sign ? ring : r - 6, i * 10);
        const [x2, y2] = place(x, y, r, i * 10);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={sign ? 1.5 : 0.7} />;
      })}
      {off >= SEEN_DEG && (
        <line x1={x} y1={y} x2={realX} y2={realY} stroke={hue(MOON_HUE)} strokeWidth={2} strokeDasharray="5 4" />
      )}
      <line x1={x} y1={y} x2={sunEndX} y2={sunEndY} stroke={hue(SUN_HUE)} strokeWidth={3} />
      <circle cx={sunX} cy={sunY} r={8} fill={hue(SUN_HUE)} />
      <line x1={x} y1={y} x2={ball[0]} y2={ball[1]} stroke={hue(MOON_HUE)} strokeWidth={3} />
      <MoonFace at={ball} r={10} phase={shown.phase_deg} />
      <circle cx={x} cy={y} r={5} fill="currentColor" />
      <MoonFace at={[side, 60]} r={38} phase={shown.phase_deg} />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={side} y={120} fontWeight={600}>
          {w(`dial.${phaseName(shown.phase_deg)}`)}
        </text>
        <text x={side} y={164}>
          {w("dial.years", { years: String(setup.years) })}
        </text>
        <text x={side} y={184}>
          {w("dial.days", { days: formatNumber(setup.day, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The train's drawing: units of radius a tooth, the axles' height, the first wheel's edge, the gap between two pairs. */
const TRAIN = { width: 360, height: 196, tooth: 0.45, y: 90, left: 10, gap: 18, numbers: 168 } as const;

/** A wheel with `teeth` three-cornered teeth, one spoke marked, turned by `deg`. */
function Cog({ x, teeth, deg, hue }: { x: number; teeth: number; deg: number; hue: string }) {
  const r = teeth * TRAIN.tooth;
  const d = useMemo(() => {
    const corners = Array.from({ length: 2 * teeth }, (_, i) => {
      const [px, py] = place(0, 0, r + (i % 2 ? -1 : 1), (180 * i) / teeth);
      return `${px.toFixed(2)} ${py.toFixed(2)}`;
    });
    return `M${corners.join("L")}Z`;
  }, [r, teeth]);
  return (
    <g transform={`translate(${x.toFixed(2)} ${TRAIN.y}) rotate(${deg.toFixed(2)})`}>
      <path d={d} fill={hue} fillOpacity={0.25} stroke={hue} strokeWidth={1} />
      <line y2={3 - r} stroke={hue} strokeWidth={2.5} />
      <circle r={2.5} fill="currentColor" />
    </g>
  );
}

/** The wheels between the year and the Moon: three pairs, each mesh a ratio of teeth, two wheels on one axle joined by a line. */
export function TrainView({ setup, shown }: { setup: Setup; shown: MoonFigures }) {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, tooth, y, left, gap, numbers } = TRAIN;
  const pairs = [...MOON_TRAIN, [setup.teeth, LAST_WHEEL] as const];
  // Each pair to the right of the one before; its first wheel turns with the last one's second.
  const wheels: { x: number; teeth: number; deg: number }[] = [];
  let edge: number = left;
  let deg = 360 * setup.years + shown.sun_deg;
  for (const [driver, driven] of pairs) {
    const x = edge + driver * tooth;
    const next = x + (driver + driven) * tooth;
    wheels.push({ x, teeth: driver, deg: deg % 360 });
    deg *= -driver / driven;
    wheels.push({ x: next, teeth: driven, deg: deg % 360 });
    edge = next + driven * tooth + gap;
  }
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={w("view_train")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 3].map((i) => (
        <line key={i} x1={wheels[i].x} y1={y} x2={wheels[i + 1].x} y2={y} stroke="currentColor" strokeWidth={4} />
      ))}
      {wheels.map((wheel, i) => (
        <Cog key={i} {...wheel} hue={hue(i === 0 ? SUN_HUE : i === 5 ? MOON_HUE : WHEEL_HUE)} />
      ))}
      <g fontSize={13} className="fill-current">
        {wheels.map((wheel, i) => (
          <text key={i} x={wheel.x} y={numbers} textAnchor="middle" fontWeight={i === 4 ? 700 : 400}>
            {wheel.teeth}
          </text>
        ))}
        <text x={left} y={18}>
          {w("train.sun")}
        </text>
        <text x={width - 8} y={18} textAnchor="end">
          {w("train.moon", { turns: formatNumber(shown.turns, 3, locale) })}
        </text>
        <text x={width / 2} y={numbers + 20} textAnchor="middle">
          {w("train.teeth")}
        </text>
      </g>
    </svg>
  );
}

const SPIRAL = { width: 360, height: 236, x: 118, y: 118, inner: 40, outer: 106, side: 300, key: 240 } as const;

/** A place on the Saros spiral, `months` after its start at the bottom, clockwise and outwards. */
function onSpiral(months: number): readonly [number, number] {
  const { x, y, inner, outer } = SPIRAL;
  const share = months / SAROS_MONTHS;
  return place(x, y, inner + (outer - inner) * share, 180 + 360 * SAROS_TURNS * share);
}

/** A sign on the dial: a filled dot for the Moon's eclipse, a ring for the Sun's, the one in the other for both. */
function Sign({ at, lunar, solar }: { at: readonly [number, number]; lunar: boolean; solar: boolean }) {
  const hue = useChartHue();
  return (
    <>
      {solar && <circle cx={at[0]} cy={at[1]} r={3.6} fill="none" stroke={hue(SUN_HUE)} strokeWidth={1.6} />}
      {lunar && <circle cx={at[0]} cy={at[1]} r={2.3} fill={hue(MOON_HUE)} />}
    </>
  );
}

/** The lower back dial: 223 months on four turns of a spiral, the months with a sign, the pointer. */
export function SarosView({ shown }: { shown: MoonFigures }) {
  const w = useWords();
  const { width, height, x, y, side, key } = SPIRAL;
  const signs = useMemo(() => glyphs(), []);
  const line = useMemo(
    () =>
      Array.from({ length: SAROS_MONTHS + 1 }, (_, m) =>
        onSpiral(m)
          .map((v) => v.toFixed(1))
          .join(),
      ).join(" "),
    [],
  );
  const now = signs.find((sign) => sign.month === shown.saros_month);
  const sign = !now ? "none" : now.lunar && now.solar ? "both" : now.lunar ? "moon" : "sun";
  const [px, py] = onSpiral((shown.saros_turns / SAROS_TURNS - shown.saros_over) * SAROS_MONTHS);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={w("view_saros")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline points={line} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      {signs.map(({ month, lunar, solar }) => (
        <Sign key={month} at={onSpiral(month - 0.5)} lunar={lunar} solar={solar} />
      ))}
      <line x1={x} y1={y} x2={px} y2={py} stroke="currentColor" strokeWidth={2.5} />
      <circle cx={px} cy={py} r={5} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <circle cx={x} cy={y} r={4} fill="currentColor" />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={side} y={40}>
          {w("saros.month")}
        </text>
        <text x={side} y={62} fontSize={16} fontWeight={700}>
          {w("saros.of", { month: String(shown.saros_month), all: String(SAROS_MONTHS) })}
        </text>
        <text x={side} y={84}>
          {w(`saros.${sign}`)}
        </text>
      </g>
      <Sign at={[key, 164]} lunar solar={false} />
      <Sign at={[key, 186]} lunar={false} solar />
      <g fontSize={12} className="fill-current">
        <text x={key + 9} y={168}>
          {w("saros.lunar")}
        </text>
        <text x={key + 9} y={190}>
          {w("saros.solar")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 224, left: 34, right: 346, top: 32, base: 178, most: 13 } as const;

/** How far the uneven Moon runs ahead of an even one over a month from perigee to perigee: the machine's and the real one's. */
export function WobbleChart({ setup, shown }: { setup: Setup; shown: MoonFigures }) {
  const w = useWords();
  const hue = useChartHue();
  const { width, height, left, right, top, base, most } = CHART;
  const x = (deg: number) => left + ((right - left) * deg) / 360;
  const y = (ahead: number) => (top + base) / 2 - ((base - top) * ahead) / (2 * most);
  const curve = (ahead: (deg: number) => number) =>
    Array.from({ length: 121 }, (_, i) => `${x(3 * i).toFixed(1)},${y(ahead(3 * i)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={w("view_wobble")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[-10, -5, 0, 5, 10].map((ahead) => (
          <g key={ahead}>
            <line x1={left} y1={y(ahead)} x2={right} y2={y(ahead)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(ahead) + 4} textAnchor="end">
              {ahead}
            </text>
          </g>
        ))}
        {[0, 5, 10, 15, 20, 25].map((day) => (
          <text key={day} x={x((360 * day) / shown.anomalistic_d)} y={base + 17} textAnchor="middle">
            {day}
          </text>
        ))}
        <text x={6} y={16}>
          °
        </text>
        <line x1={70} y1={12} x2={94} y2={12} stroke={hue(MOON_HUE)} strokeWidth={2.5} />
        <text x={100} y={16}>
          {w("chart.machine")}
        </text>
        <line x1={210} y1={12} x2={234} y2={12} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
        <text x={240} y={16}>
          {w("chart.moon")}
        </text>
        <text x={(left + right) / 2} y={height - 8} textAnchor="middle">
          {w("chart.axis")}
        </text>
      </g>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <polyline points={curve(moonWobbleDeg)} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
      <polyline
        points={curve((deg) => wobbleDeg(deg, setup.offset_mm))}
        fill="none"
        stroke={hue(MOON_HUE)}
        strokeWidth={2.5}
      />
      <circle
        cx={x(shown.anomaly_deg)}
        cy={y(shown.sky_deg)}
        r={4}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <circle cx={x(shown.anomaly_deg)} cy={y(shown.wobble_deg)} r={5} fill={hue(MOON_HUE)} stroke="currentColor" />
    </svg>
  );
}

/** The two wheels under the pin and slot, 9 units a millimetre; their pitch circle: 50 teeth of module 0.47 mm. */
const SLOT = { width: 360, height: 236, x: 116, y: 118, scale: 9, wheel: 11.75, key: 246 } as const;

/** The pin and slot to scale where the slot is furthest ahead: from the two axles the pin stands in two directions. */
export function SlotView({ shown, offsetMm }: { shown: MoonFigures; offsetMm: number }) {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, x, y, scale, wheel, key } = SLOT;
  const other = x + scale * offsetMm;
  // Furthest ahead where the slot stands square on the line of the axles.
  const pin = [other, y - scale * Math.sqrt(PIN_MM ** 2 - offsetMm ** 2)] as const;
  const wheels = [
    { at: x, name: "pin_wheel", colour: hue(WHEEL_HUE) },
    { at: other, name: "slot_wheel", colour: hue(MOON_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={w("view_slot")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={other}
        y1={pin[1] - 14}
        x2={other}
        y2={pin[1] + 22}
        stroke={hue(MOON_HUE)}
        strokeOpacity={0.35}
        strokeWidth={12}
        strokeLinecap="round"
      />
      {wheels.map(({ at, name, colour }, i) => (
        <g key={name}>
          <circle cx={at} cy={y} r={scale * wheel} fill="none" stroke={colour} strokeWidth={2} />
          <line x1={at} y1={y} x2={pin[0]} y2={pin[1]} stroke={colour} strokeWidth={2} />
          <circle cx={at} cy={y} r={3.5} fill={colour} />
          <circle cx={key} cy={70 + 24 * i} r={5} fill={colour} />
          <text x={key + 10} y={74 + 24 * i} fontSize={12} className="fill-current">
            {w(`sweet.${name}`)}
          </text>
        </g>
      ))}
      <circle cx={pin[0]} cy={pin[1]} r={5} fill="currentColor" />
      <circle cx={key} cy={118} r={5} fill="currentColor" />
      <text x={key + 10} y={122} fontSize={12} className="fill-current">
        {w("sweet.pin")}
      </text>
      <text x={x - 6} y={76} fontSize={14} fontWeight={700} textAnchor="end" className="fill-current" style={HALO}>
        {formatNumber(shown.most_deg, 1, locale)}°
      </text>
    </svg>
  );
}
