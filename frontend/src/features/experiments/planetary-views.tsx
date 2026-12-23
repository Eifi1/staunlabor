/**
 * The drawings of the hub gear's page: `GearView`, `WaysChart`, `RollView`.
 *
 * Apart from `planetary-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `planetary-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/planetary.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { angles, figures, places, type Gear, type Part, type PlanetaryFigures } from "./simulate/planetary";
import { STAGE, VIEW_FRAME } from "./stage";

/** The parts' colours, the same in every view. */
const HUES: Readonly<Record<Part, number>> = { sun: 3, carrier: 2, ring: 0 };

/** The view in its own units: the gear's middle, the ring's outside and its rim, the dials. */
const VIEW = { width: 460, height: 300, cx: 142, cy: 140, outside: 128, rim: 14 };
const DIALS = { x: 372, r: 38, driver: 76, output: 212 };
/** A tooth in modules over and under its pitch circle, and its half widths at tip and root in pitches. */
const TOOTH = { tip: 0.95, root: 1.2, tipWide: 0.13, rootWide: 0.33 };

const point = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`;
const degrees = (a: number) => ((a * 180) / Math.PI).toFixed(3);

/** A wheel of `z` plain wedges, one at angle naught, in units of `m` a module; `inside` for the ring's. */
function wheelPath(z: number, m: number, inside = false): string {
  const pitch = (2 * Math.PI) / z;
  const way = inside ? -1 : 1;
  const tip = (z / 2 + way * TOOTH.tip) * m;
  const root = (z / 2 - way * TOOTH.root) * m;
  const corners = Array.from({ length: z }, (_, k) => {
    const a = k * pitch;
    return [
      point(root, a - TOOTH.rootWide * pitch),
      point(tip, a - TOOTH.tipWide * pitch),
      point(tip, a + TOOTH.tipWide * pitch),
      point(root, a + TOOTH.rootWide * pitch),
    ].join(" L");
  });
  return `M${corners.join(" L")} Z`;
}

const circlePath = (r: number) => `M${r},0 A${r},${r} 0 1 0 ${-r},0 A${r},${r} 0 1 0 ${r},0 Z`;

/** What holds the held part: an angular axle in the sun, blocks at the ring, a strut to the carrier. */
function Brake({ held, sunR, carrierR }: { held: Part; sunR: number; carrierR: number }) {
  const { outside } = VIEW;
  if (held === "sun") {
    const half = Math.min(9, sunR * 0.4);
    return <rect x={-half} y={-half} width={2 * half} height={2 * half} rx={1} className="fill-current" />;
  }
  if (held === "ring") {
    return (
      <>
        {[-1, 1].map((side) => (
          <rect key={side} x={-16} y={side * (outside + 4.5) - 4.5} width={32} height={9} className="fill-current" />
        ))}
      </>
    );
  }
  return (
    <>
      <line x1={carrierR} y1={0} x2={outside + 4} y2={0} stroke="currentColor" strokeWidth={5} />
      <rect x={outside} y={-16} width={9} height={32} className="fill-current" />
    </>
  );
}

/** The wheels, turned a quarter so that every mark starts at the top. */
function Wheels({ gear, ring, turns }: { gear: Gear; ring: number; turns: number }) {
  const hue = useChartHue();
  const { sun, planet, held } = gear;
  const m = (VIEW.outside - VIEW.rim) / (ring / 2 + TOOTH.root);
  const paths = useMemo(
    () => ({
      sun: wheelPath(sun, m),
      planet: wheelPath(planet, m),
      ring: `${circlePath(VIEW.outside)} ${wheelPath(ring, m, true)}`,
    }),
    [sun, planet, ring, m],
  );
  const at = angles(gear, turns);
  const [sunR, planetR, carrierR] = [(sun / 2) * m, (planet / 2) * m, ((sun + planet) / 2) * m];
  const mark = "var(--bg-surface-2)";
  return (
    <g transform={`translate(${VIEW.cx},${VIEW.cy}) rotate(-90)`}>
      <g transform={`rotate(${degrees(at.ring)})`}>
        <path d={paths.ring} fill={hue(HUES.ring)} fillRule="evenodd" />
        <circle cx={VIEW.outside - VIEW.rim / 2} cy={0} r={4.5} fill={mark} />
      </g>
      <g transform={`rotate(${degrees(at.sun)})`}>
        <path d={paths.sun} fill={hue(HUES.sun)} />
        {held !== "sun" && <circle r={sunR * 0.3} fill={mark} />}
        <circle cx={sunR * 0.68} cy={0} r={Math.min(4.5, sunR * 0.17)} fill={mark} />
      </g>
      {places(gear).map((place, k) => {
        const a = at.carrier + (2 * Math.PI * place) / (sun + ring);
        const centre = [carrierR * Math.cos(a), carrierR * Math.sin(a)];
        return (
          <g key={k} transform={`translate(${centre.map((v) => v.toFixed(2)).join(",")})`}>
            <g transform={`rotate(${degrees(at.planets[k])})`}>
              <path d={paths.planet} className="fill-current" fillOpacity={0.55} />
              <circle cx={planetR * 0.7} cy={0} r={Math.min(3.5, planetR * 0.16)} fill={mark} />
            </g>
          </g>
        );
      })}
      <g transform={`rotate(${degrees(at.carrier)})`}>
        <circle r={carrierR} fill="none" stroke={hue(HUES.carrier)} strokeWidth={5} />
        {places(gear).map((place, k) => {
          const a = (2 * Math.PI * place) / (sun + ring);
          const r = Math.max(4, planetR * (k === 0 ? 0.42 : 0.3));
          return (
            <circle
              key={k}
              cx={carrierR * Math.cos(a)}
              cy={carrierR * Math.sin(a)}
              r={r}
              fill={hue(HUES.carrier)}
              stroke={mark}
              strokeWidth={1}
            />
          );
        })}
        <circle cx={carrierR} cy={0} r={Math.max(2, planetR * 0.16)} fill={mark} />
      </g>
      <Brake held={held} sunR={sunR} carrierR={carrierR} />
    </g>
  );
}

/** A dial that counts a part's turns: its hand starts at the top, its number under it. */
function Dial({ y, role, part, turned }: { y: number; role: string; part: Part; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, r } = DIALS;
  return (
    <g>
      <text x={x} y={y - r - 12} textAnchor="middle" fontSize={13} className="fill-current">
        {`${role}: ${t(`experiments.planetary.parts.${part}`)}`}
      </text>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line x1={x} y1={y - r} x2={x} y2={y - r + 7} stroke="currentColor" strokeWidth={2} />
      <line
        x1={x}
        y1={y}
        x2={x}
        y2={y - r + 9}
        stroke={hue(HUES[part])}
        strokeWidth={5}
        strokeLinecap="round"
        transform={`rotate(${((turned % 1) * 360).toFixed(2)} ${x} ${y})`}
      />
      <circle cx={x} cy={y} r={4} fill={hue(HUES[part])} />
      <text x={x} y={y + r + 18} textAnchor="middle" fontSize={14} fontWeight={600} className="fill-current">
        {t("experiments.planetary.play.turned", { turns: formatNumber(turned, 2, locale) })}
      </text>
    </g>
  );
}

/**
 * The gear from the front: the sun in the middle, the planets on their carrier, the
 * ring round them, each with a light mark that starts at the top; the held part with
 * what holds it; beside it a dial for the driver and one for the output.
 */
export function GearView({ gear, shown, turns }: { gear: Gear; shown: PlanetaryFigures; turns: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.planetary.play.${key}`);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.planetary.view_gear")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wheels gear={gear} ring={shown.ring} turns={turns} />
      <text x={VIEW.cx} y={VIEW.height - 8} textAnchor="middle" fontSize={13} className="fill-current">
        {`${p("held")}: ${t(`experiments.planetary.parts.${gear.held}`)}`}
      </text>
      <Dial y={DIALS.driver} role={p("driver")} part={gear.driver} turned={turns} />
      <Dial y={DIALS.output} role={p("output")} part={gear.output} turned={turns * shown.ratio} />
    </svg>
  );
}

/** The chart's frame in its own units, and the ways through the gearing: held, driver, output. */
const WAYS = { width: 400, left: 188, right: 340, top: 30, row: 22, most: 8 };
const THROUGH: readonly (readonly [Part, Part, Part])[] = [
  ["sun", "ring", "carrier"],
  ["sun", "carrier", "ring"],
  ["ring", "sun", "carrier"],
  ["ring", "carrier", "sun"],
  ["carrier", "sun", "ring"],
  ["carrier", "ring", "sun"],
];
const ON_HUE = 1;
const BACK_HUE = 4;

/**
 * The six ways through the same gear, for the teeth set: how often the output turns for
 * one turn of the driver, as a bar from "as fast" to the left (slower) or right (faster),
 * on a logarithmic scale; backwards in another colour with a minus; the way chosen marked.
 */
export function WaysChart({ gear }: { gear: Gear }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const name = (part: Part) => t(`experiments.planetary.parts.${part}`);
  const w = (key: string) => t(`experiments.planetary.ways.${key}`);
  const height = WAYS.top + THROUGH.length * WAYS.row + 6;
  const middle = (WAYS.left + WAYS.right) / 2;
  const x = (v: number) => middle + (Math.log(v) / Math.log(WAYS.most)) * ((WAYS.right - WAYS.left) / 2);
  return (
    <svg
      viewBox={`0 0 ${WAYS.width} ${height}`}
      role="img"
      aria-label={t("experiments.planetary.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={middle - 6} y={16} textAnchor="end" fontSize={11} className="fill-current">
        {w("slower")}
      </text>
      <text x={middle + 6} y={16} fontSize={11} className="fill-current">
        {w("faster")}
      </text>
      <line x1={middle} y1={8} x2={middle} y2={height - 6} stroke="currentColor" />
      {THROUGH.map(([held, driver, output], k) => {
        const { ratio } = figures({ ...gear, held, driver, output });
        const y = WAYS.top + k * WAYS.row;
        const end = x(Math.abs(ratio));
        const chosen = held === gear.held && driver === gear.driver && output === gear.output;
        return (
          <g key={k}>
            {chosen && (
              <rect
                x={3}
                y={y - 1}
                width={WAYS.width - 6}
                height={WAYS.row - 2}
                rx={4}
                fill="none"
                stroke="currentColor"
              />
            )}
            <text x={8} y={y + 13} fontSize={11} fontWeight={chosen ? 700 : 400} className="fill-current">
              {`${name(held)} | ${name(driver)} → ${name(output)}`}
            </text>
            <rect
              x={Math.min(end, middle)}
              y={y + 4}
              width={Math.abs(end - middle)}
              height={10}
              fill={hue(ratio < 0 ? BACK_HUE : ON_HUE)}
            />
            <text x={WAYS.width - 8} y={y + 13} textAnchor="end" fontSize={11} className="fill-current">
              {`${formatNumber(ratio, 2, locale)}×`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's drawing in its own units: the planet's middle and radius, the longest arrow, the words. */
const ROLL = { width: 440, height: 196, cx: 120, cy: 98, r: 58, arrow: 100, words: 236 };

/**
 * One planet between sun and ring, the two laid out flat: how fast its foot (at the sun),
 * its middle (on the carrier) and its head (at the ring) move, as arrows whose tips lie on
 * one straight line; beside each the part's teeth times its turns, whose middle is the mean.
 */
export function RollView({ gear }: { gear: Gear }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = figures(gear);
  const { cx, cy, r } = ROLL;
  const rows: { part: Part; y: number; teeth: number; turns: number }[] = [
    { part: "ring", y: cy - r, teeth: f.ring, turns: f.ring_turns },
    { part: "carrier", y: cy, teeth: gear.sun + gear.planet, turns: f.carrier_turns },
    { part: "sun", y: cy + r, teeth: gear.sun, turns: f.sun_turns },
  ];
  const most = Math.max(...rows.map((row) => Math.abs(row.teeth * row.turns)));
  const tip = (row: { teeth: number; turns: number }) => cx + (ROLL.arrow * row.teeth * row.turns) / most;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${ROLL.width} ${ROLL.height}`}
      role="img"
      aria-label={t("experiments.planetary.view_roll")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={8} y={cy - r - 14} width={216} height={12} fill={hue(HUES.ring)} />
      <rect x={8} y={cy + r + 2} width={216} height={12} fill={hue(HUES.sun)} />
      <circle cx={cx} cy={cy} r={r} className="fill-current" fillOpacity={0.12} stroke="currentColor" strokeWidth={2} />
      <line
        x1={tip(rows[0])}
        y1={rows[0].y}
        x2={tip(rows[2])}
        y2={rows[2].y}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke="currentColor" strokeOpacity={0.5} />
      {rows.map((row) => {
        const end = tip(row);
        const way = Math.sign(end - cx);
        const colour = hue(HUES[row.part]);
        return (
          <g key={row.part}>
            {way === 0 ? (
              <circle cx={cx} cy={row.y} r={5} fill={colour} />
            ) : (
              <>
                <line x1={cx} y1={row.y} x2={end - way * 7} y2={row.y} stroke={colour} strokeWidth={4} />
                <path d={`M${end},${row.y} l${-way * 10},-6 l0,12 Z`} fill={colour} />
              </>
            )}
            <text x={ROLL.words} y={row.y - 3} fontSize={12} fontWeight={600} className="fill-current">
              {t(`experiments.planetary.parts.${row.part}`)}
            </text>
            <text x={ROLL.words} y={row.y + 12} fontSize={12} className="fill-current">
              {`${row.teeth} × ${n(row.turns, 2)} = ${n(row.teeth * row.turns, 1)}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
