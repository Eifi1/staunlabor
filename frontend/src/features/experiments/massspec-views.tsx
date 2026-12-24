/**
 * The drawings of the scales for atoms' page: `SceneView`, `PlateChart`,
 * `BalanceView`, and `flightOf`, where every atom is at a moment.
 *
 * Apart from `massspec-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `massspec-sections.tsx`
 * the text below it, and this file the drawings. Every place drawn is the
 * port's (`simulate/massspec.ts`); only the pace is the drawing's own, half a
 * million times slower than life at the start, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ELEMENTS,
  MOST_IONS,
  PLATE_M,
  counts,
  landingsMm,
  meanU,
  onPlate,
  profile,
  strongest,
  type Element,
  type Look,
} from "./simulate/massspec";
import { STAGE, VIEW_FRAME } from "./stage";

/** Atoms sent off a second, how long one falls through the voltage and how long the most frequent
 *  isotope's half circle is drawn, seconds. */
const RATE = 25;
const FALL_S = 0.4;
const TURN_S = 1.6;
/** When the last of a page's atoms has landed: the heaviest takes less than a quarter longer. */
export const FULL_S = MOST_IONS / RATE + FALL_S + 1.25 * TURN_S;

/** Words over lines: a rim in the ground's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** Each isotope's colour, the lightest first. */
const HUES = [2, 3, 4, 5, 1, 0] as const;

/** An atom on its way: its isotope, where in the slit (−½ to ½), how far it has fallen (0 to 1) and turned (rad). */
interface Flying {
  number: number;
  which: number;
  across: number;
  fallen: number;
  turned: number;
}

/** Where every atom is `clock` seconds after the first was sent off: those on their way, and how many
 *  of each isotope have done their half circle. A half circle takes as long as the atom is heavy. */
export function flightOf(element: Element, atoms: readonly (readonly [number, number])[], clock: number) {
  const isotopes = ELEMENTS[element];
  const usual = isotopes[strongest(element)][1];
  const flying: Flying[] = [];
  const done = isotopes.map(() => 0);
  for (let number = 0; number < atoms.length && number / RATE <= clock; number++) {
    const [which, across] = atoms[number];
    const since = clock - number / RATE;
    const turn = TURN_S * (isotopes[which][1] / usual);
    if (since >= FALL_S + turn) done[which] += 1;
    else {
      const turned = Math.max(0, ((since - FALL_S) / turn) * Math.PI);
      flying.push({ number, which, across, fallen: Math.min(1, since / FALL_S) ** 2, turned });
    }
  }
  return { flying, done };
}

/** The scene in its own units, 8 to a centimetre: the slit's middle, the plate's height, the chamber's
 *  roof and right wall, the source under the slit. */
const SCENE = { width: 560, height: 322, x: 46, base: 262, top: 12, left: 22, right: 542, source: 300, perCm: 8 };

/** A place on the half circle of `mm` across after `turned`, or none once it has left the chamber. */
function placeOf(mm: number, across: number, turned: number): readonly [number, number] | null {
  const r = (mm / 20) * SCENE.perCm;
  const roof = SCENE.base - SCENE.top;
  if (r > roof && turned > Math.asin(roof / r)) return null;
  const x = SCENE.x + across + r * (1 - Math.cos(turned));
  return x > SCENE.right ? null : [x, SCENE.base - r * Math.sin(turned)];
}

/** One isotope's half circle as far as the chamber reaches. */
function wayPoints(mm: number): string {
  const points = [];
  for (let k = 0; k <= 90; k++) {
    const at = placeOf(mm, 0, (k * Math.PI) / 90);
    if (!at) break;
    points.push(`${at[0].toFixed(1)},${at[1].toFixed(1)}`);
  }
  return points.join(" ");
}

/** The chamber, its field out of the page, the plate with its centimetres, the source and the slit. */
function Chamber({ look }: { look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, base, top, left, right, source, perCm } = SCENE;
  const slit = Math.max(1.5, (look.slit_mm / 10) * perCm);
  const end = x + PLATE_M * 100 * perCm;
  return (
    <g>
      <rect x={left} y={top} width={right - left} height={base - top} fill="none" stroke="currentColor" />
      {Array.from({ length: 8 }, (_, k) => 86 + 60 * k).flatMap((cx) =>
        [58, 118, 178, 238].map((cy) => (
          <g key={`${cx}-${cy}`} opacity={0.28}>
            <circle cx={cx} cy={cy} r={4.5} fill="none" stroke="currentColor" />
            <circle cx={cx} cy={cy} r={1.2} className="fill-current" />
          </g>
        )),
      )}
      <line x1={left} y1={base} x2={x - slit / 2} y2={base} stroke="currentColor" strokeWidth={4} />
      <line x1={x + slit / 2} y1={base} x2={end} y2={base} stroke="currentColor" strokeWidth={4} />
      {[10, 20, 30, 40, 50, 60].map((cm) => (
        <g key={cm}>
          <line
            x1={x + cm * perCm}
            y1={base + 9}
            x2={x + cm * perCm}
            y2={base + 14}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <text x={x + cm * perCm} y={base + 27} fontSize={12} textAnchor="middle" className="fill-current">
            {cm === 60 ? `${cm} cm` : cm}
          </text>
        </g>
      ))}
      <rect x={x - 18} y={source} width={36} height={14} rx={3} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={x + 26} y={source + 12} fontSize={13} fontWeight={600} className="fill-current">
        {`${t(`experiments.massspec.element.${look.element}`)}, ${formatNumber(look.volts, 0, locale)} V`}
      </text>
    </g>
  );
}

/**
 * The instrument from the side: atoms that lack an electron leave the source at
 * the lower left, fall upwards through the voltage, pass the slit and run half
 * circles in the magnet's field (rings with a dot: out of the page) down on to
 * the plate, where every isotope leaves its line. What flies too wide hits the
 * chamber's wall.
 */
export function SceneView({ look, flying, done }: { look: Look; flying: readonly Flying[]; done: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, base, source, perCm, right } = SCENE;
  const landings = landingsMm(look);
  const landed = done.slice(0, onPlate(look)).reduce((sum, n) => sum + n, 0);
  const width = (look.slit_mm / 10) * perCm;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.massspec.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chamber look={look} />
      {landings.map((mm, k) => (
        <polyline
          key={k}
          points={wayPoints(mm)}
          fill="none"
          stroke={hue(HUES[k])}
          strokeWidth={Math.max(1, width)}
          strokeOpacity={0.3}
        />
      ))}
      {landings
        .slice(0, onPlate(look))
        .map(
          (mm, k) =>
            done[k] > 0 && (
              <rect
                key={k}
                x={x + (mm / 10) * perCm - Math.max(1.2, width) / 2}
                y={base - 3}
                width={Math.max(1.2, width)}
                height={11}
                fill={hue(HUES[k])}
                fillOpacity={0.85}
              />
            ),
        )}
      {flying.map(({ number, which, across, fallen, turned }) => {
        const at =
          turned > 0
            ? placeOf(landings[which], across * width, turned)
            : ([x + across * width * fallen, source - fallen * (source - base)] as const);
        return at && <circle key={number} cx={at[0]} cy={at[1]} r={2.6} fill={hue(HUES[which])} />;
      })}
      <text x={right - 8} y={30} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current" {...HALO}>
        {t("experiments.massspec.scene.field", { tesla: formatNumber(look.tesla, 2, locale) })}
      </text>
      <text x={right} y={source + 12} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.massspec.scene.landed", {
          n: formatNumber(landed, 0, locale),
          all: formatNumber(MOST_IONS, 0, locale),
        })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units; labels nearer than `apart` to a stronger line's are left out. */
const CHART = { width: 320, height: 206, left: 34, right: 310, top: 58, base: 168, apart: 17 };

/** The stretch of the plate the chart shows, mm: every line on it, and some room at both sides. */
function rangeOf(look: Look): readonly [number, number] {
  const places = landingsMm(look).slice(0, onPlate(look));
  const room = Math.max(look.slit_mm, 0.25 * (places[places.length - 1] - places[0]), 1);
  return [places[0] - room, places[places.length - 1] + room];
}

/** Which isotopes get their words: the most frequent first, none too near one that has them. */
function labelled(look: Look, x: (mm: number) => number): number[] {
  const places = landingsMm(look).slice(0, onPlate(look));
  const isotopes = ELEMENTS[look.element];
  const chosen: number[] = [];
  for (const k of places.map((_, at) => at).sort((a, b) => isotopes[b][2] - isotopes[a][2])) {
    if (chosen.every((other) => Math.abs(x(places[k]) - x(places[other])) >= CHART.apart)) chosen.push(k);
  }
  return chosen;
}

/** The lines enlarged: the steps that have landed, filled, and dashed what all thousand will give. */
function PlateLines({ look, done, x }: { look: Look; done: readonly number[]; x: (mm: number) => number }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { top, base } = CHART;
  const all = profile(look, counts(look.element, MOST_IONS));
  const most = Math.max(...all.map(([, , n]) => n));
  // A handful of atoms among a thousand still shows as a stroke.
  const y = (n: number) => (n === 0 ? base : Math.min(base - 2, base - (n / most) * (base - top)));
  const bars = (steps: [number, number, number][], landed: boolean) =>
    steps.map(([from, to, n]) => (
      <rect
        key={`${landed}-${from}`}
        x={x(from)}
        y={y(n)}
        width={x(to) - x(from)}
        height={base - y(n)}
        fill={landed ? hue(HUES[0]) : "none"}
        fillOpacity={0.75}
        stroke={landed ? "none" : "currentColor"}
        strokeDasharray="3 3"
      />
    ));
  const places = landingsMm(look);
  return (
    <g>
      {bars(profile(look, done), true)}
      {bars(all, false)}
      {labelled(look, x).map((k) => {
        const here = all.find(([from, to]) => from < places[k] && places[k] < to);
        const over = y(here ? here[2] : 0);
        return (
          <g key={k}>
            <text
              x={x(places[k])}
              y={over - 15}
              fontSize={12}
              fontWeight={600}
              textAnchor="middle"
              fill={hue(HUES[k])}
              {...HALO}
            >
              {ELEMENTS[look.element][k][0]}
            </text>
            <text x={x(places[k])} y={over - 4} fontSize={9} textAnchor="middle" className="fill-current" {...HALO}>
              {formatNumber(done[k], 0, locale)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The plate enlarged where the lines are: how many atoms lie at every place,
 * filled what has landed, dashed what a thousand will give, over each line its
 * isotope's mass number and its atoms so far; and dashed upright the place where
 * an atom of the element's mean weight would land.
 */
export function PlateChart({ look, done }: { look: Look; done: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.massspec.chart.${key}`, values);
  const { left, right, base } = CHART;
  const empty = onPlate(look) === 0;
  const [from, to] = empty ? [0, 1000 * PLATE_M] : rangeOf(look);
  const x = (mm: number) => left + ((mm - from) / (to - from)) * (right - left);
  const isotopes = ELEMENTS[look.element];
  const at = strongest(look.element);
  const mean = meanU(look.element);
  const meanX = x(landingsMm(look)[at] * Math.sqrt(mean / isotopes[at][1]));
  const words = (mm: number) => formatNumber(mm / 10, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.massspec.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {/* Under the lines and their words: krypton's mean lies within a stroke of its most frequent isotope. */}
      {!empty && isotopes.length > 1 && meanX < right && (
        <g>
          <line x1={meanX} y1={20} x2={meanX} y2={base} stroke="currentColor" strokeWidth={1.4} strokeDasharray="5 3" />
          <text x={(left + right) / 2} y={14} fontSize={10} textAnchor="middle" className="fill-current">
            {c("mean", { mean: formatNumber(mean, 2, locale) })}
          </text>
        </g>
      )}
      {empty ? (
        <text x={(left + right) / 2} y={100} fontSize={12} textAnchor="middle" className="fill-current">
          {c("empty")}
        </text>
      ) : (
        <PlateLines look={look} done={done} x={x} />
      )}
      <text x={left} y={base + 14} fontSize={10} className="fill-current">
        {words(from)}
      </text>
      <text x={right} y={base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {words(to)}
      </text>
      <text x={(left + right) / 2} y={base + 29} fontSize={10} textAnchor="middle" className="fill-current">
        {c("place")}
      </text>
    </svg>
  );
}

/** The trick's frame, in its own units: the beam, where 20 stands on it and the way to the next mass number. */
const BALANCE = { width: 330, height: 146, beam: 96, first: 84, step: 90, largest: 27 };

/** Neon as a balance: on the beam a ball for every isotope, as large as its share, and the beam rests on
 *  its mean weight, where no atom lies. */
export function BalanceView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, beam, first, step, largest } = BALANCE;
  const [light] = ELEMENTS.neon[0];
  const x = (mass: number) => first + (mass - light) * step;
  const mean = meanU("neon");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.massspec.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={40} y1={beam} x2={x(22) + 26} y2={beam} stroke="currentColor" strokeWidth={3} />
      {ELEMENTS.neon.map(([number, mass, share], k) => {
        const r = Math.max(1.8, largest * Math.sqrt(share));
        return (
          <g key={number}>
            <circle cx={x(mass)} cy={beam - 2 - r} r={r} fill={hue(HUES[k])} />
            <text
              x={x(mass)}
              y={beam - 2 * r - 9}
              fontSize={13}
              fontWeight={600}
              textAnchor="middle"
              fill={hue(HUES[k])}
            >
              {number}
            </text>
          </g>
        );
      })}
      <path d={`M${x(mean)},${beam + 2} l9,16 h-18 Z`} className="fill-current" />
      <text x={x(mean)} y={beam + 34} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {formatNumber(mean, 2, locale)}
      </text>
    </svg>
  );
}
