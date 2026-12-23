/**
 * The drawings of sugar turning the light: `TubeView`, `TurnView`, `HandsView`,
 * `DispersionView`.
 *
 * Apart from `sugarlight-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sugarlight-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/sugarlight.ts`), every colour
 * the site's own way from a spectrum to the screen (`simulate/colour.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen, type Rgb } from "./simulate/colour";
import {
  LAB_A,
  LAB_FROM_TO,
  LAB_NM,
  LIGHTS,
  lightOf,
  NORMAL_G,
  SCALE,
  seenAt,
  shareAt,
  specific,
  turnDeg,
  twistAt,
  type Light,
  type Tube,
} from "./simulate/sugarlight";
import { STAGE, VIEW_FRAME } from "./stage";

const ROOM = "#0b0d12";
const INK = "#dfe4ec";
const SHEET = "#2b3342";

type Colour = Exclude<Light, "white">;
const COLOURS: readonly Colour[] = ["red", "yellow", "green", "blue"];

/** One wavelength's light on the screen, linear, as bright as the screen has it. */
const lineRgb = (nm: number): Rgb => {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return [rgb[0] / top, rgb[1] / top, rgb[2] / top];
};
const LINES = Object.fromEntries(COLOURS.map((c) => [c, lineRgb(LIGHTS[c])])) as Record<Colour, Rgb>;
const screenColour = (rgb: readonly number[], times = 1) => css(onScreen(rgb.map((c) => c * times)));

/** The light at `cm` with its plane turned by any more degrees, on the screen's scale. */
function lightAt(tube: Tube, cm: number): (turnedDeg: number) => Rgb {
  const { light } = tube;
  if (light === "white") {
    const twist = twistAt(tube, cm);
    return (turned) => lightOf(twist, turned);
  }
  return (turned) => {
    const share = shareAt(tube, LIGHTS[light], cm, turned);
    const [r, g, b] = LINES[light];
    return [share * r, share * g, share * b];
  };
}

/** The strip's grain: rows from the tube's top to its foot, and centimetres between two colours along it. */
const ROWS = 13;
const EVERY_CM = 2.5;

/**
 * The tube from the side: every place in the colour of the light scattered there towards
 * the eye. Each row is one gradient along the tube, so the picture follows the filter
 * without a canvas. `tube` may change its filter at every frame: only the two numbers of
 * `lightOf` are worked out again then.
 */
function Strip({ tube, x, y, width, half }: { tube: Tube; x: number; y: number; width: number; half: number }) {
  const id = useId();
  const { sugar, g_per_100ml, mirror_percent, cm, light } = tube;
  const places = useMemo(() => {
    const steps = Math.max(2, Math.round(cm / EVERY_CM));
    const still = { sugar, g_per_100ml, mirror_percent, cm, light, filter_deg: 0, eyepiece_deg: 0 };
    return Array.from({ length: steps + 1 }, (_, k) => ({
      share: k / steps,
      colour: lightAt(still, (k / steps) * cm),
    }));
  }, [sugar, g_per_100ml, mirror_percent, cm, light]);
  const tall = (2 * half) / ROWS;
  return (
    <g>
      {Array.from({ length: ROWS }, (_, row) => {
        const { turnedDeg, deep } = seenAt(tube, 1 - (2 * row + 1) / ROWS);
        return (
          <g key={row}>
            <linearGradient id={`${id}-${row}`}>
              {places.map(({ share, colour }) => (
                <stop key={share} offset={share} stopColor={screenColour(colour(turnedDeg), deep)} />
              ))}
            </linearGradient>
            {/* A hair taller than its row, or the room shows between two of them. */}
            <rect x={x} y={y - half + row * tall} width={width} height={tall + 0.4} fill={`url(#${id}-${row})`} />
          </g>
        );
      })}
    </g>
  );
}

/** The bench in its own units: the beam's height, the discs' row, each part's place along it. */
const BENCH = {
  width: 560,
  height: 212,
  mid: 112,
  row: 32,
  disc: 19,
  lamp: 24,
  filter: 72,
  from: 96,
  perCm: 3.5,
  half: 37,
  gap: 20,
  eye: 526,
  ruler: 154,
  label: 202,
} as const;
const EVERY_20 = [20, 40, 60, 80] as const;

/** A double arrow through its middle, `deg` to the right of upright: the plane the light swings in. */
function Plane({ x, y, deg, half, colour }: { x: number; y: number; deg: number; half: number; colour: string }) {
  const head = (tip: number, sign: number) =>
    `M${x},${y + tip}L${x - 3.4},${y + tip + 6 * sign}L${x + 3.4},${y + tip + 6 * sign}Z`;
  return (
    <g transform={`rotate(${deg.toFixed(1)} ${x} ${y})`} stroke={colour} fill={colour}>
      <line x1={x} y1={y - half + 3} x2={x} y2={y + half - 3} strokeWidth={2} />
      <path d={`${head(-half, 1)}${head(half, -1)}`} stroke="none" />
    </g>
  );
}

/** A filter: its sheet across the beam, and over it the same sheet face on, its lines along its axis. */
function Filter({ x, deg }: { x: number; deg: number }) {
  const { mid, row, disc, half } = BENCH;
  return (
    <g>
      <rect x={x - 3} y={mid - half - 6} width={6} height={2 * half + 12} rx={2} fill={SHEET} stroke={INK} />
      <circle cx={x} cy={row} r={disc} fill={SHEET} stroke={INK} strokeWidth={1.4} />
      <g transform={`rotate(${deg.toFixed(1)} ${x} ${row})`} stroke={INK}>
        {[-12, -6, 0, 6, 12].map((dx) => {
          const reach = Math.sqrt(disc ** 2 - dx ** 2) - 2;
          return <line key={dx} x1={x + dx} x2={x + dx} y1={row - reach} y2={row + reach} strokeOpacity={0.8} />;
        })}
      </g>
    </g>
  );
}

/** The planes of the light after `cm`: red and blue in white light, one arrow while they are together. */
function Planes({ tube, x, cm }: { tube: Tube; x: number; cm: number }) {
  const { row, disc } = BENCH;
  const colours: readonly Colour[] = tube.light === "white" ? ["red", "blue"] : [tube.light];
  return (
    <g>
      <circle cx={x} cy={row} r={disc} fill="none" stroke={INK} strokeOpacity={0.45} />
      {colours.map((c) => (
        <Plane
          key={c}
          x={x}
          y={row}
          deg={(tube.filter_deg + turnDeg(tube, LIGHTS[c], cm)) % 360}
          half={disc - 2}
          colour={screenColour(LINES[c].map((part) => 0.12 + 0.88 * part))}
        />
      ))}
    </g>
  );
}

/**
 * The bench from the side in a dark room: the lamp, the first filter, the tube glowing in
 * the light it scatters to the side, the second filter and the light behind it. Above it,
 * face on for one who looks towards the lamp, both filters' axes and how the light swings
 * every 20 cm.
 */
export function TubeView({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { mid, half, from, perCm, gap, eye, lamp, filter, ruler, label } = BENCH;
  const s = (key: string) => t(`experiments.sugarlight.scene.${key}`);
  const end = from + perCm * tube.cm;
  const second = end + gap;
  const beam = screenColour(tube.light === "white" ? [1, 1, 1] : LINES[tube.light]);
  const behind = screenColour(lightAt(tube, tube.cm)(tube.filter_deg - tube.eyepiece_deg));
  return (
    <svg
      viewBox={`0 0 ${BENCH.width} ${BENCH.height}`}
      role="img"
      aria-label={t("experiments.sugarlight.view_tube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={BENCH.width} height={BENCH.height} rx={8} fill={ROOM} />
      <path
        d={`M${lamp},${mid - 8}L${filter},${mid - half}H${from}V${mid + half}H${filter}L${lamp},${mid + 8}Z`}
        fill={beam}
        fillOpacity={0.22}
      />
      <rect x={end} y={mid - half} width={gap} height={2 * half} fill={beam} fillOpacity={0.22} />
      <path
        d={`M${second},${mid - half}L${eye},${mid - 24}V${mid + 24}L${second},${mid + half}Z`}
        fill={behind}
        fillOpacity={0.3}
      />
      <circle cx={lamp} cy={mid} r={12} fill={beam} />
      <Filter x={filter} deg={tube.filter_deg} />
      <Strip tube={tube} x={from} y={mid} width={end - from} half={half} />
      <rect
        x={from}
        y={mid - half}
        width={end - from}
        height={2 * half}
        rx={3}
        fill="none"
        stroke={INK}
        strokeWidth={1.6}
      />
      {EVERY_20.filter((cm) => cm < tube.cm - 5).map((cm) => (
        <g key={cm}>
          <line
            x1={from + perCm * cm}
            x2={from + perCm * cm}
            y1={BENCH.row + BENCH.disc}
            y2={mid - half}
            stroke={INK}
            strokeOpacity={0.4}
            strokeDasharray="2 3"
          />
          <Planes tube={tube} x={from + perCm * cm} cm={cm} />
        </g>
      ))}
      <Filter x={second} deg={tube.eyepiece_deg} />
      <circle cx={eye} cy={mid} r={24} fill={behind} stroke={INK} strokeWidth={1.4} />
      <g fontSize={15} fill={INK} textAnchor="middle">
        {[0, 20, 40, 60, 80, 100]
          .filter((cm) => cm <= tube.cm)
          .map((cm) => (
            <g key={cm}>
              <line x1={from + perCm * cm} x2={from + perCm * cm} y1={ruler} y2={ruler + 5} stroke={INK} />
              <text x={from + perCm * cm} y={ruler + 20}>
                {cm === 0 ? "0 cm" : formatNumber(cm, 0, locale)}
              </text>
            </g>
          ))}
        <text x={6} y={label} textAnchor="start">
          {s("lamp")}
        </text>
        <text x={(from + end) / 2} y={label}>
          {s("tube")}
        </text>
        <text x={BENCH.width - 6} y={label} textAnchor="end">
          {s("behind")}
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 200, left: 40, right: 304, base: 168, top: 24 };
const line = (dots: readonly (readonly [number, number])[]) =>
  dots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);

interface Tick {
  at: number;
  text: string;
}

/** The two axes with their ticks and words; `zero` is where the level axis crosses. */
function Axes({ x, y, zero, along, up }: { x: Tick[]; y: Tick[]; zero: number; along: string; up: string }) {
  return (
    <g fontSize={9.5} className="fill-current">
      <line x1={CHART.left} y1={zero} x2={CHART.right} y2={zero} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {x.map(({ at, text }) => (
        <g key={text}>
          <line x1={at} x2={at} y1={CHART.base} y2={CHART.base + 3} stroke="currentColor" />
          <text x={at} y={CHART.base + 13} textAnchor="middle">
            {text}
          </text>
        </g>
      ))}
      {y.map(({ at, text }) => (
        <g key={text}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={at}
            y2={at}
            stroke="currentColor"
            strokeOpacity={0.25}
            strokeDasharray="3 3"
          />
          <text x={CHART.left - 4} y={at + 3} textAnchor="end">
            {text}
          </text>
        </g>
      ))}
      <text x={4} y={12}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

/** The chart's step in degrees: the half turn, one stripe, or a whole number of them; less for a small turn. */
const STEPS = [15, 45, 90, 180, 360] as const;

/**
 * How far each colour's plane has turned on its way through the tube: straight lines, blue
 * steeper than red; up is to the right, down to the left. A colour is bright once in every
 * 180°.
 */
export function TurnView({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colours: readonly Colour[] = tube.light === "white" ? COLOURS : [tube.light];
  const ends = colours.map((c) => turnDeg(tube, LIGHTS[c], tube.cm));
  const furthest = ends.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0);
  const step = STEPS.find((s) => Math.abs(furthest) <= 4.2 * s) ?? 360;
  const count = Math.max(1, Math.ceil(Math.abs(furthest) / step - 1e-9));
  const left = furthest < 0;
  const y = (deg: number) => {
    const share = Math.abs(deg) / (count * step);
    return left ? CHART.top + share * (CHART.base - CHART.top) : CHART.base - share * (CHART.base - CHART.top);
  };
  const s = (key: string) => t(`experiments.sugarlight.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sugarlight.view_turn")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={[0, 0.25, 0.5, 0.75, 1].map((share) => ({
          at: across(share),
          text: formatNumber(share * tube.cm, (tube.cm / 4) % 1 === 0 ? 0 : 1, locale),
        }))}
        y={Array.from({ length: count + 1 }, (_, k) => ({
          at: y(k * step),
          text: `${formatNumber((left ? -1 : 1) * k * step + 0, 0, locale)}°`,
        }))}
        zero={y(0)}
        along={s("axis_cm")}
        up={s("axis_turn")}
      />
      {colours.map((c, k) => (
        <g key={c}>
          {/* A dark rim, or yellow and green are lost on a light page. */}
          <line x1={across(0)} y1={y(0)} x2={across(1)} y2={y(ends[k])} stroke="currentColor" strokeWidth={4.2} />
          <line
            x1={across(0)}
            y1={y(0)}
            x2={across(1)}
            y2={y(ends[k])}
            stroke={screenColour(LINES[c])}
            strokeWidth={2.6}
          />
        </g>
      ))}
    </svg>
  );
}

/** The trick's three rows: the share of mirror molecules, and which hand each of the drawn screws has. */
const HANDS = [
  { key: "one", mirror: 0, screws: [1, 1, 1, 1] },
  { key: "half", mirror: 50, screws: [1, -1, 1, -1] },
  { key: "other", mirror: 100, screws: [-1, -1, -1, -1] },
] as const;
/** How the four screws of a row lie: every which way, the third the first turned end for end. */
const LYING = [20, 75, 200, -35] as const;
const TRICK = { width: 420, height: 252, row: 84, strip: 156, long: 254, half: 22 };

/** A right-handed screw's thread, front strands and back ones: 2.5 turns, 34 long, in its own frame. */
const THREAD = (() => {
  const at = (k: number): readonly [number, number] => {
    const angle = (k / 60) * 5 * Math.PI;
    return [7 * Math.cos(angle), -17 + (34 * k) / 60];
  };
  const run = (half: number) => line(Array.from({ length: 13 }, (_, k) => at(12 * half + k)));
  return { front: [0, 2, 4].map(run), back: [1, 3].map(run) };
})();

/**
 * The trick: the same tube three times, filled with one hand of a molecule, with half of
 * each, and with the other hand. The molecules stand as screws: turned end for end a screw
 * keeps its hand, so all of a kind turn the light the same way however they lie; only the
 * mirror image has the other.
 */
export function HandsView({ tube }: { tube: Tube }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.sugarlight.view_hands")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {HANDS.map(({ key, mirror, screws }, row) => {
        const y = row * TRICK.row;
        return (
          <g key={key}>
            <text x={10} y={y + 20} fontSize={14} className="fill-current">
              {t(`experiments.sugarlight.hands.${key}`)}
            </text>
            {screws.map((hand, k) => (
              <g
                key={k}
                transform={`translate(${26 + 34 * k} ${y + 52}) rotate(${LYING[k]}) scale(${hand} 1)`}
                fill="none"
                stroke={hue(hand > 0 ? 0 : 1)}
                strokeLinecap="round"
              >
                {THREAD.back.map((points) => (
                  <polyline key={points} points={points} strokeWidth={1.2} strokeOpacity={0.6} />
                ))}
                {THREAD.front.map((points) => (
                  <polyline key={points} points={points} strokeWidth={3} />
                ))}
              </g>
            ))}
            <rect
              x={TRICK.strip - 4}
              y={y + 26}
              width={TRICK.long + 8}
              height={2 * TRICK.half + 8}
              rx={4}
              fill={ROOM}
            />
            <Strip
              tube={{ ...tube, mirror_percent: mirror }}
              x={TRICK.strip}
              y={y + 30 + TRICK.half}
              width={TRICK.long}
              half={TRICK.half}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** The dispersion's axes: 400 to 700 nm, and up to 160 degrees a gram a millilitre and a decimetre. */
const NM = { from: 400, to: 700, most: 160 };
const nmAt = (nm: number) => across((nm - NM.from) / (NM.to - NM.from));
const specificAt = (v: number) => CHART.base - (v / NM.most) * (CHART.base - CHART.top);
const curve = (from: number, to: number, of: (nm: number) => number) =>
  line(
    Array.from({ length: 41 }, (_, k) => {
      const nm = from + ((to - from) * k) / 40;
      return [nmAt(nm), specificAt(of(nm))] as const;
    }),
  );

/**
 * Cane sugar's turn by colour: the page's curve, the three values of the sugar makers'
 * scale on it as dots, and dashed the fit of a published experiment, from the shortest
 * wavelength it measured on.
 */
export function DispersionView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.sugarlight.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sugarlight.view_dispersion")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={[400, 500, 600, 700].map((nm) => ({ at: nmAt(nm), text: formatNumber(nm, 0, locale) }))}
        y={[0, 40, 80, 120, 160].map((v) => ({ at: specificAt(v), text: formatNumber(v, 0, locale) }))}
        zero={CHART.base}
        along={s("axis_nm")}
        up={s("axis_specific")}
      />
      <polyline
        points={curve(NM.from, NM.to, (nm) => specific("cane", nm))}
        fill="none"
        stroke={hue(0)}
        strokeWidth={2.2}
      />
      <polyline
        points={curve(LAB_FROM_TO[0], NM.to, (nm) => LAB_A / (nm ** 2 - LAB_NM ** 2))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {SCALE.map(([nm, deg]) => (
        <circle key={nm} cx={nmAt(nm)} cy={specificAt((100 * deg) / (2 * NORMAL_G))} r={3.6} fill="currentColor" />
      ))}
      <g fontSize={9.5} className="fill-current">
        {(["model", "scale", "lab"] as const).map((key, k) => (
          <g key={key}>
            {key === "scale" ? (
              <circle cx={172} cy={35 + 14 * k} r={3.6} />
            ) : (
              <line
                x1={162}
                x2={182}
                y1={35 + 14 * k}
                y2={35 + 14 * k}
                stroke={hue(key === "model" ? 0 : 1)}
                strokeWidth={2.2}
                strokeDasharray={key === "lab" ? "5 4" : undefined}
              />
            )}
            <text x={187} y={38 + 14 * k}>
              {s(key)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
