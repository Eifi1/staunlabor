/**
 * The drawings of the milk that drives on: `LorryView`, `PushChart`, `MovedChart`, `ThreeTanks`.
 *
 * The page (`tanker-page.tsx`) holds the state and the play, `tanker-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every number drawn is the port's (`simulate/tanker.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, CELLS, figures, FRAME_S, G, LENGTH_M, RADIUS_M, rest, type Run, type Setup } from "./simulate/tanker";
import { STAGE, VIEW_FRAME } from "./stage";

const MILK_HUE = 0;
const PUSH_HUE = 1;

/** A tank in a drawing: its rear bottom corner and how many units a metre is. */
interface Place {
  x: number;
  bottom: number;
  scale: number;
}

const inTank = (level: number) => Math.min(Math.max(level, 0), 2 * RADIUS_M);

/** The milk of a tank from its levels, rear to front, a piece for each chamber. */
function Milk({ levels, chambers, place }: { levels: readonly number[]; chambers: number; place: Place }) {
  const hue = useChartHue();
  const count = levels.length / chambers;
  const piece = (LENGTH_M * place.scale) / levels.length;
  return (
    <g>
      {Array.from({ length: chambers }, (_, c) => {
        const own = levels.slice(c * count, (c + 1) * count);
        const left = place.x + c * count * piece;
        const right = left + count * piece;
        const y = (level: number) => (place.bottom - inTank(level) * place.scale).toFixed(1);
        const top = own.map((level, i) => `${(left + (i + 0.5) * piece).toFixed(1)},${y(level)}`);
        const points = [
          `${left},${place.bottom}`,
          `${left},${y(own[0])}`,
          ...top,
          `${right},${y(own[count - 1])}`,
          `${right},${place.bottom}`,
        ];
        return <polygon key={c} points={points.join(" ")} fill={hue(MILK_HUE)} fillOpacity={0.7} />;
      })}
    </g>
  );
}

/** The tank's outline and the walls between its chambers. */
function Shell({ chambers, place }: { chambers: number; place: Place }) {
  const [width, height] = [LENGTH_M * place.scale, 2 * RADIUS_M * place.scale];
  const top = place.bottom - height;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={2.5}>
      <rect x={place.x} y={top} width={width} height={height} />
      {Array.from({ length: chambers - 1 }, (_, k) => {
        const x = place.x + ((k + 1) * width) / chambers;
        return <line key={k} x1={x} y1={top} x2={x} y2={place.bottom} />;
      })}
    </g>
  );
}

/** Where the milk's centre stands, and dashed the tank's middle, where it stood before. */
function Centre({ shift, place }: { shift: number; place: Place }) {
  const middle = place.x + (LENGTH_M / 2) * place.scale;
  const height = 2 * RADIUS_M * place.scale;
  return (
    <g>
      <line
        x1={middle}
        y1={place.bottom - height}
        x2={middle}
        y2={place.bottom}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <circle
        cx={middle + shift * place.scale}
        cy={place.bottom - height / 2}
        r={6}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </g>
  );
}

/** The levels of the milk at rest in the braking lorry, rear to front. */
function tilted(setup: Setup): number[] {
  const { middle_m: middle } = rest(setup);
  const length = LENGTH_M / setup.chambers;
  const pieces = CELLS / setup.chambers;
  const own = Array.from({ length: pieces }, (_, i) =>
    inTank(middle + (setup.brake_m_s2 / G) * ((i + 0.5) / pieces - 0.5) * length),
  );
  return Array.from({ length: setup.chambers }, () => own).flat();
}

const SCENE = { width: 480, height: 232, road: 214, arrow: 54, longest: 150 };
const TANK: Place = { x: 14, bottom: 167, scale: 48 };
const WHEELS = [56, 100, 330, 426];
/** A mark on the road every so many metres. */
const MARK_M = 2;

/** An arrow from the tank's middle, forward or back; none that is shorter than its head. */
function PushArrow({ length, colour }: { length: number; colour: string }) {
  if (Math.abs(length) < 8) return null;
  const from = TANK.x + (LENGTH_M / 2) * TANK.scale;
  const [tip, way, y] = [from + length, Math.sign(length), SCENE.arrow];
  return (
    <g>
      <line x1={from} y1={y} x2={tip - 6 * way} y2={y} stroke={colour} strokeWidth={5} />
      <polygon points={`${tip},${y} ${tip - 11 * way},${y - 7} ${tip - 11 * way},${y + 7}`} fill={colour} />
    </g>
  );
}

/** The cab, the frame, the wheels and the road, whose marks slide back as the lorry drives. */
function Lorry({ way }: { way: number }) {
  const step = MARK_M * TANK.scale;
  const first = step - ((way * TANK.scale) % step);
  return (
    <g>
      <path d="M386,172 V96 H428 L456,132 V172 Z" fill="currentColor" fillOpacity={0.35} stroke="currentColor" />
      <path d="M414,104 H425 L444,130 H414 Z" fill="var(--bg-surface-2)" />
      <rect x={14} y={170} width={442} height={10} fill="currentColor" fillOpacity={0.7} />
      {WHEELS.map((x) => (
        <circle
          key={x}
          cx={x}
          cy={SCENE.road - 18}
          r={18}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={6}
        />
      ))}
      <line x1={0} y1={SCENE.road} x2={SCENE.width} y2={SCENE.road} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 6 }, (_, k) => first + (k - 1) * step).map((x, k) => (
        <line key={k} x1={x} y1={SCENE.road} x2={x} y2={SCENE.road + 9} stroke="currentColor" strokeWidth={2} />
      ))}
    </g>
  );
}

/**
 * The lorry from the side, its tank cut open, the picture driving along: the milk, its centre, the push on the lorry as an arrow, and dashed,
 * while it brakes, the surface the milk would come to rest with.
 */
export function LorryView({ setup, done, clock }: { setup: Setup; done: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { stop_s: stop } = figures(setup);
  const now = at(done, clock);
  const braked = Math.min(clock, stop);
  const speed = setup.speed_km_h / 3.6;
  const settled = useMemo(() => tilted(setup), [setup]);
  const piece = (LENGTH_M * TANK.scale) / settled.length;
  const line = settled.map((level, i) => `${TANK.x + (i + 0.5) * piece},${TANK.bottom - level * TANK.scale}`);
  const words = "experiments.tanker.scene";
  const n = (v: number) => formatNumber(v, 0, locale);
  const kmh = Math.max(0, setup.speed_km_h - 3.6 * setup.brake_m_s2 * braked);
  const push = Math.round(now.push_kn);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tanker.view_lorry")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={14} y={20} fontSize={14} className="fill-current tabular-nums">
        {t(`${words}.lorry`, { speed: n(kmh) })}
      </text>
      <text x={14} y={39} fontSize={14} className="fill-current tabular-nums">
        {t(push < 0 ? `${words}.back` : `${words}.front`, { push: n(Math.abs(push)) })}
      </text>
      <PushArrow length={(SCENE.longest * now.push_kn) / done.peak_kn} colour={hue(PUSH_HUE)} />
      <Milk levels={now.levels_m} chambers={setup.chambers} place={TANK} />
      {clock > 0 && clock < stop && setup.fill < 1 && (
        <polyline points={line.join(" ")} fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="1.5 4" />
      )}
      <Lorry way={speed * braked - (setup.brake_m_s2 * braked ** 2) / 2} />
      <Shell chambers={setup.chambers} place={TANK} />
      <Centre shift={now.shift_m} place={TANK} />
    </svg>
  );
}

/** The charts' frame, in their own units; the words of the lines stand above it. */
const CHART = { width: 320, height: 216, left: 38, right: 308, top: 58, base: 184 };

interface Mark {
  at: number;
  text: string;
}

/** The lines' names above a chart, one under the other, each with a piece of its line. */
function Names({ lines }: { lines: readonly { name: string; colour: string; dashed?: boolean }[] }) {
  return (
    <g>
      {lines.map(({ name, colour, dashed }, i) => (
        <g key={name}>
          <line
            x1={6}
            y1={9 + 13 * i}
            x2={26}
            y2={9 + 13 * i}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dashed ? "5 3" : undefined}
          />
          <text x={32} y={12.5 + 13 * i} fontSize={10.5} className="fill-current">
            {name}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A chart's two axes with their marks, and what is written along them. */
function Axes({ up, along, name, high }: { up: readonly Mark[]; along: readonly Mark[]; name: string; high: string }) {
  return (
    <g>
      <text x={4} y={CHART.top - 9} fontSize={10.5} className="fill-current">
        {high}
      </text>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {up.map(({ at: y, text }) => (
        <g key={text}>
          <line x1={CHART.left - 3} y1={y} x2={CHART.left} y2={y} stroke="currentColor" />
          <text x={CHART.left - 5} y={y + 3.5} fontSize={10.5} textAnchor="end" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      {along.map(({ at: x, text }) => (
        <g key={text}>
          <line x1={x} y1={CHART.base} x2={x} y2={CHART.base + 3} stroke="currentColor" />
          <text x={x} y={CHART.base + 14} fontSize={10.5} textAnchor="middle" className="fill-current">
            {text}
          </text>
        </g>
      ))}
      <text x={CHART.right} y={CHART.base + 27} fontSize={10.5} textAnchor="end" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** The smallest of the round steps that cuts `span` into no more than `most` pieces. */
const stepFor = (span: number, most: number) =>
  [0.5, 1, 2, 5, 10, 20, 50, 100].find((step) => span / step <= most) ?? 200;

/** Every multiple of `step` from `low` to `high`. */
const multiples = (low: number, high: number, step: number) => {
  const first = Math.ceil(low / step);
  return Array.from({ length: Math.floor(high / step) - first + 1 }, (_, k) => (first + k) * step);
};

/** The milk's push on the lorry over the run, forward up, and dashed what as heavy a load that cannot move would push with. */
export function PushChart({ setup, done, clock }: { setup: Setup; done: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { solid_kn: solid, stop_s: stop, end_s: end } = figures(setup);
  const high = Math.max(solid, done.peak_kn);
  const low = Math.min(0, ...done.frames.map((frame) => frame.push_kn));
  const x = (s: number) => CHART.left + (Math.min(s, end) / end) * (CHART.right - CHART.left);
  const y = (kn: number) => CHART.base - 3 - ((kn - low) / (high - low)) * (CHART.base - CHART.top - 6);
  // Each push is the mean of the tenth of a second before its picture: it stands in the middle of it.
  const points = done.frames.map(
    (frame, k) => `${x(Math.max(0, k - 0.5) * FRAME_S).toFixed(1)},${y(frame.push_kn).toFixed(1)}`,
  );
  const words = "experiments.tanker.chart";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tanker.view_push")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={[
          { name: t(`${words}.milk`), colour: hue(PUSH_HUE) },
          { name: t(`${words}.solid`), colour: "currentColor", dashed: true },
        ]}
      />
      <Axes
        up={multiples(low, high, stepFor(high - low, 6)).map((kn) => ({
          at: y(kn),
          text: formatNumber(kn, 0, locale),
        }))}
        along={multiples(0, end, stepFor(end, 8)).map((s) => ({ at: x(s), text: formatNumber(s, 0, locale) }))}
        name={t(`${words}.time`)}
        high={t(`${words}.push`)}
      />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.4} />
      <path
        d={`M${x(0)},${y(solid)} H${x(stop)} V${y(0)} H${x(end)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2.5} />
      <line x1={x(clock)} y1={CHART.top} x2={x(clock)} y2={CHART.base} stroke="currentColor" strokeWidth={1.5} />
    </svg>
  );
}

/** The fillings the curve goes through: nothing in the tank and nothing free in it move nothing. */
const FILLS = Array.from({ length: 18 }, (_, k) => (k + 2) / 20);

/** What the braking moves, by the filling: the reader's tank, dashed the same without chambers, and a dot for the reader's filling. */
export function MovedChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { brake_m_s2: brake, speed_km_h: speed, chambers } = setup;
  const [own, open] = useMemo(() => {
    const curve = (walls: number) =>
      FILLS.map((fill) => rest({ fill, brake_m_s2: brake, speed_km_h: speed, chambers: walls }).moved_tm);
    return [curve(chambers), curve(1)];
  }, [brake, speed, chambers]);
  const high = Math.max(...open);
  const x = (fill: number) => CHART.left + fill * (CHART.right - CHART.left);
  const y = (moved: number) => CHART.base - (moved / high) * (CHART.base - CHART.top - 6);
  const line = (curve: number[]) =>
    [`${x(0)},${y(0)}`, ...curve.map((v, k) => `${x(FILLS[k]).toFixed(1)},${y(v).toFixed(1)}`), `${x(1)},${y(0)}`].join(
      " ",
    );
  const words = "experiments.tanker.chart";
  const lines = [{ name: t(`${words}.own`), colour: hue(MILK_HUE) }];
  const step = stepFor(high, 5);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tanker.view_moved")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Names
        lines={chambers > 1 ? [...lines, { name: t(`${words}.open`), colour: "currentColor", dashed: true }] : lines}
      />
      <Axes
        up={multiples(0, high, step).map((v) => ({ at: y(v), text: formatNumber(v, step < 1 ? 1 : 0, locale) }))}
        along={[0, 0.25, 0.5, 0.75, 1].map((fill) => ({ at: x(fill), text: formatNumber(100 * fill, 0, locale) }))}
        name={t(`${words}.fill`)}
        high={t(`${words}.moved`)}
      />
      {chambers > 1 && (
        <polyline points={line(open)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 3" />
      )}
      <polyline points={line(own)} fill="none" stroke={hue(MILK_HUE)} strokeWidth={2.5} />
      <circle
        cx={x(setup.fill)}
        cy={y(rest(setup).moved_tm)}
        r={4.5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

const ROW = { width: 320, scale: 40, tall: 118, fills: [0.1, 0.5, 0.9] };

/** The trick: three tanks in the same braking, their milk at rest, and mass times way for each. */
export function ThreeTanks({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${ROW.tall * ROW.fills.length}`}
      role="img"
      aria-label={t("experiments.tanker.view_three")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROW.fills.map((fill, k) => {
        const own: Setup = { ...setup, fill, chambers: 1 };
        const { shift_m: shift, moved_tm: moved } = rest(own);
        const place: Place = { x: 9, bottom: ROW.tall * k + 109, scale: ROW.scale };
        return (
          <g key={fill}>
            <text x={9} y={ROW.tall * k + 19} fontSize={12} className="fill-current">
              {t("experiments.tanker.scene.sum", {
                fill: n(100 * fill, 0),
                mass: n(figures(own).mass_t, 2),
                way: n(shift, 2),
                moved: n(moved, 1),
              })}
            </text>
            <Milk levels={tilted(own)} chambers={1} place={place} />
            <Shell chambers={1} place={place} />
            <Centre shift={shift} place={place} />
          </g>
        );
      })}
    </svg>
  );
}
