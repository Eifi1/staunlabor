/**
 * The drawings of the page on why the sun shines: `SceneView`, `CurveChart`, `DropChart`.
 *
 * Apart from `binding-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `binding-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/binding.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  boundMev,
  drop,
  figures,
  MOST,
  nameOf,
  parts,
  protons,
  VOLUME,
  type BindingFigures,
  type Nuclei,
} from "./simulate/binding";
import { STAGE, VIEW_FRAME } from "./stage";

/** Protons, neutrons and the energy keep one colour each on the whole page. */
const PROTON_HUE = 6;
const NEUTRON_HUE = 0;
const ENERGY_HUE = 4;
/** What the drop's surface takes off. */
const SURFACE_HUE = 1;

/** The scales in their own units: the pivot, the arms, the pans' rest height, the ground. */
const SCENE = { width: 620, height: 296, pivot: 310, arm: 150, beam: 224, pan: 194, ground: 250, half: 125 };
/** A nucleon's radius at most, and the big nucleus's radius otherwise. */
const NUCLEON = { most: 13, room: 42 };
/** The pan's way for the sun's 0.712 per cent, the least it moves; the way goes as the share's root. */
const TILT = { sun: 24, share: 0.00712, least: 3 };
const RAYS = 7;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

interface Dot {
  x: number;
  y: number;
}

/** `n` nucleons packed into a round nucleus about its middle, `r` each; two to four touch in a ring. */
function packed(n: number, r: number): Dot[] {
  if (n > 1 && n < 5) {
    const ring = r / Math.sin(Math.PI / n);
    const first = Math.PI / 2 - Math.PI / n;
    return Array.from({ length: n }, (_, k) => {
      const a = first + (2 * Math.PI * k) / n;
      return { x: ring * Math.cos(a), y: ring * Math.sin(a) };
    });
  }
  const dots = Array.from({ length: n }, (_, k) => {
    const from = r * 1.06 * Math.sqrt(n === 1 ? 0 : k + 0.5);
    return { x: from * Math.cos(k * GOLDEN), y: from * Math.sin(k * GOLDEN) };
  });
  const [x, y] = [dots.reduce((s, d) => s + d.x, 0) / n, dots.reduce((s, d) => s + d.y, 0) / n];
  return dots.map((d) => ({ x: d.x - x, y: d.y - y }));
}

/** The nucleus put down on the pan, so that its lowest nucleon touches it. */
function rested(dots: Dot[], r: number): Dot[] {
  const low = Math.max(...dots.map((dot) => dot.y)) + r;
  return dots.map((dot) => ({ x: dot.x, y: dot.y - low }));
}

/** Where every nucleon lies in the pieces and in the whole, the pan's middle at naught, and which are protons. */
function laidOut({ nucleons, pieces }: Nuclei) {
  const r = Math.min(NUCLEON.most, NUCLEON.room / Math.sqrt(nucleons));
  const radius = (n: number) => (n === 1 ? r : r * 1.06 * Math.sqrt(n) + r * 0.6);
  const sizes = parts(nucleons, pieces);
  const gap = 8;
  const width = sizes.reduce((s, n) => s + 2 * radius(n), 0) + gap * (pieces - 1);
  let left = -width / 2;
  const small: (Dot & { proton: boolean })[] = [];
  for (const n of sizes) {
    const [middle, z] = [left + radius(n), protons(n)];
    // The protons strewn among the neutrons. Not by the golden ratio, which goes with the packing's angle:
    // it put all protons on one side of the nucleus.
    const order = Array.from({ length: n }, (_, k) => ((k + 1) * 0.7548776662) % 1);
    const last = [...order].sort((a, b) => a - b)[z - 1];
    rested(packed(n, r), r).forEach((dot, k) => small.push({ x: middle + dot.x, y: dot.y, proton: order[k] <= last }));
    left += 2 * radius(n) + gap;
  }
  const big = rested(packed(nucleons, r), r).sort((a, b) => a.x - b.x);
  // Joined, some protons have become neutrons (or, split, the other way round).
  let turn = small.filter((dot) => dot.proton).length - protons(nucleons);
  const inBig = small.map(({ proton }) => {
    if (turn === 0 || proton !== turn > 0) return proton;
    turn -= Math.sign(turn);
    return !proton;
  });
  return { r, small, big, inBig, width, tall: 2 * radius(nucleons), smallTall: 2 * radius(sizes[0]) };
}

const eased = (t: number) => t * t * (3 - 2 * t);

/** How far the nuclei's pan has gone down (up: below naught), once all has happened. */
function tiltOf(shown: BindingFigures): number {
  const way = Math.max(TILT.least, Math.min(1, Math.sqrt(Math.abs(shown.share) / TILT.share)) * TILT.sun);
  return shown.energy_mev > 0 ? -way : way;
}

/** Waves going out over the nuclei where energy comes free, arrows pointing in where it is needed. */
function Rays({ rx, ry, cy, out, colour }: { rx: number; ry: number; cy: number; out: boolean; colour: string }) {
  const paths = Array.from({ length: RAYS }, (_, k) => {
    const a = (Math.PI * (22 + (k * 136) / (RAYS - 1))) / 180;
    const [cos, sin] = [Math.cos(a), -Math.sin(a)];
    const at = (along: number, side: number) =>
      `${(rx * cos + along * cos - side * sin).toFixed(1)},${(cy + ry * sin + along * sin + side * cos).toFixed(1)}`;
    if (!out) return `M${at(28, 0)}L${at(2, 0)}M${at(9, -5)}L${at(2, 0)}L${at(9, 5)}`;
    const wave = Array.from({ length: 25 }, (_, i) => at(i * 1.15, 3.4 * Math.sin((i / 24) * 6 * Math.PI)));
    return `M${wave.join("L")}`;
  });
  return (
    <path
      d={paths.join("")}
      fill="none"
      stroke={colour}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** The balance itself: its foot, its beam, a pan on a post at each end, the weights on the right one. */
function Balance({ low }: { low: number }) {
  const { pivot, arm, beam, pan, ground, half } = SCENE;
  const [left, right] = [pivot - arm, pivot + arm];
  return (
    <g stroke="currentColor" strokeWidth={3} strokeLinecap="round" fill="none">
      <path d={`M${pivot - 26},${ground}L${pivot},${beam}L${pivot + 26},${ground}Z`} fill="currentColor" />
      <path d={`M${pivot - 90},${ground}H${pivot + 90}`} />
      <path d={`M${left},${beam + low}L${right},${beam - low}`} strokeWidth={5} />
      <path d={`M${left},${beam + low}V${pan + low}M${left - half},${pan + low}H${left + half}`} />
      <path d={`M${right},${beam - low}V${pan - low}M${right - 62},${pan - low}H${right + 62}`} />
      <g strokeWidth={2} transform={`translate(${right},${pan - low})`}>
        <path d="M-30,-2L-23,-46H23L30,-2Z" fill="currentColor" fillOpacity={0.22} />
        <path d="M-8,-46V-54H8V-46" fill="currentColor" fillOpacity={0.22} />
      </g>
    </g>
  );
}

/** What the balance reads, over the pans: the mass now, what went out or in; the weights, what is missing. */
function Readings({ shown, done }: { shown: BindingFigures; done: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.binding.scene.${key}`, o);
  const u = (value: number) => `${formatNumber(value, 5, locale)} u`;
  const out = shown.energy_mev > 0;
  const mev = formatNumber(Math.abs(shown.energy_mev), 2, locale);
  return (
    <g fontSize={17} className="fill-current">
      <text x={14} y={24}>
        {s("now", { u: u(done ? shown.after_u : shown.before_u) })}
      </text>
      <text x={SCENE.width - 14} y={24} textAnchor="end">
        {s("weights", { u: u(shown.before_u) })}
      </text>
      {done && (
        <>
          <text x={SCENE.pivot} y={47} fontWeight={700} textAnchor="middle">
            {s(out ? "out" : "in", { mev })}
          </text>
          <text x={SCENE.width - 14} y={47} textAnchor="end">
            {s(out ? "less" : "more", { u: u(Math.abs(shown.after_u - shown.before_u)) })}
          </text>
        </>
      )}
    </g>
  );
}

/** Which balls are the protons, which the neutrons; in the drawing, since the reader's palette chooses the colours. */
function Kinds() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const kinds = [
    { key: "protons", y: SCENE.height - 36, colour: hue(PROTON_HUE) },
    { key: "neutrons", y: SCENE.height - 14, colour: hue(NEUTRON_HUE) },
  ];
  return (
    <g fontSize={16} className="fill-current">
      {kinds.map(({ key, y, colour }) => (
        <g key={key}>
          <circle cx={21} cy={y - 5.5} r={7} fill={colour} />
          <text x={34} y={y}>
            {t(`experiments.binding.scene.${key}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The pieces' names, equal ones counted: 2 × ⁵⁶Fe. */
function piecesOf({ nucleons, pieces }: Nuclei): string {
  const sizes = parts(nucleons, pieces);
  return [...new Set(sizes)]
    .map((n) => {
      const count = sizes.filter((size) => size === n).length;
      return count > 1 ? `${count} × ${nameOf(n)}` : nameOf(n);
    })
    .join(" + ");
}

/** The whole event in one line: 4 × ¹H → ⁴He. */
export function eventOf(nuclei: Nuclei): string {
  const [small, big] = [piecesOf(nuclei), nameOf(nuclei.nucleons)];
  return nuclei.way === "join" ? `${small} → ${big}` : `${big} → ${small}`;
}

/**
 * The scales no one could build: on the left the nuclei, their protons and neutrons
 * as balls, on the right weights that held them level before anything happened. As
 * `go` runs from 0 to 1 the pieces become one nucleus, or one falls apart; energy
 * leaves in waves and the pan rises, or energy has to come in and it sinks.
 */
export function SceneView({ nuclei, go }: { nuclei: Nuclei; go: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = figures(nuclei);
  const { r, small, big, inBig, width, tall, smallTall } = laidOut(nuclei);
  const one = nuclei.way === "join" ? eased(go) : 1 - eased(go);
  const after = Math.max(0, (go - 0.6) / 0.4);
  const low = tiltOf(shown) * eased(after);
  const ends = nuclei.way === "join" ? [tall, tall] : [width, smallTall];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.binding.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Balance low={low} />
      <g transform={`translate(${SCENE.pivot - SCENE.arm},${(SCENE.pan + low - 1.5).toFixed(1)})`}>
        {small.map((from, k) => (
          <circle
            key={k}
            cx={(from.x + (big[k].x - from.x) * one).toFixed(1)}
            cy={(from.y + (big[k].y - from.y) * one).toFixed(1)}
            r={r.toFixed(2)}
            fill={hue((one > 0.5 ? inBig[k] : from.proton) ? PROTON_HUE : NEUTRON_HUE)}
            stroke="var(--bg-surface)"
            strokeWidth={r > 6 ? 1 : 0.5}
          />
        ))}
        {after > 0 && (
          <g opacity={after}>
            <Rays
              rx={ends[0] / 2 + 9}
              ry={ends[1] / 2 + 9}
              cy={-ends[1] / 2}
              out={shown.energy_mev > 0}
              colour={hue(ENERGY_HUE)}
            />
          </g>
        )}
      </g>
      <Readings shown={shown} done={go === 1} />
      <Kinds />
      <text x={SCENE.pivot} y={SCENE.height - 14} fontSize={19} textAnchor="middle" className="fill-current">
        {eventOf(nuclei)}
      </text>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 340, height: 214, left: 28, right: 326, base: 176, top: 24 };
const acrossOf = (a: number) => CHART.left + (a / 240) * (CHART.right - CHART.left);
const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Every mass number of the table. */
const ALL = Array.from({ length: MOST }, (_, k) => k + 1);

/** The two axes with their numbers and words; `high` numbers up the side, the last at `y`'s top. */
function Axes({ y, high }: { y: (mev: number) => number; high: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.binding.chart.${key}`);
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 50, 100, 150, 200].map((a) => (
        <text key={a} x={acrossOf(a)} y={CHART.base + 12} textAnchor="middle">
          {formatNumber(a, 0, locale)}
        </text>
      ))}
      {high.map((mev) => (
        <text key={mev} x={CHART.left - 4} y={y(mev) + 3} textAnchor="end">
          {formatNumber(mev, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 10} textAnchor="end">
        {c("axis_nucleons")}
      </text>
      <text x={4} y={12}>
        {c("axis_bound")}
      </text>
    </g>
  );
}

/**
 * Where a nucleus's name stands clear of the curve: beside its steep rise, over its
 * flat part, and at the jagged start between them below it or over the summit's height.
 */
function nameAt(at: Dot, nucleons: number, mev: number, side: "above" | "below") {
  if (mev < 5) return { x: at.x + 10, y: at.y - 3, textAnchor: "start" } as const;
  if (nucleons >= 30) return { x: at.x, y: at.y - 8, textAnchor: "middle" } as const;
  return side === "below"
    ? ({ x: at.x + 13, y: at.y + 24, textAnchor: "start" } as const)
    : ({ x: at.x - 2, y: CHART.top + 14, textAnchor: "start" } as const);
}

/**
 * How firmly a nucleon is bound, over the nucleus's size, measured: steep up to
 * helium, highest at nickel and iron, slowly down to uranium. The two dots are the
 * reader's pieces and the whole, the arrow the way taken: uphill it gives energy.
 */
export function CurveChart({ nuclei }: { nuclei: Nuclei }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = figures(nuclei);
  const y = (mev: number) => CHART.base - (mev / 10.4) * (CHART.base - CHART.top);
  const small = { x: acrossOf(nuclei.nucleons / nuclei.pieces), y: y(shown.small_mev) };
  const big = { x: acrossOf(nuclei.nucleons), y: y(shown.big_mev) };
  const [from, to] = nuclei.way === "join" ? [small, big] : [big, small];
  const smallName = nameAt(small, nuclei.nucleons / nuclei.pieces, shown.small_mev, "below");
  const bigName = nameAt(big, nuclei.nucleons, shown.big_mev, "above");
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  // A short way is drawn beside the curve too, so the arrow keeps clear of it below.
  const bend = `${((from.x + to.x) / 2 + (far < 30 ? 14 : 0)).toFixed(1)},${((from.y + to.y) / 2 + 26).toFixed(1)}`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.binding.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="binding-head" viewBox="0 0 8 8" refX={11} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(ENERGY_HUE)} />
        </marker>
      </defs>
      <Axes y={y} high={[0, 2, 4, 6, 8]} />
      <polyline
        points={points(ALL.map((a) => [acrossOf(a), y(boundMev(a))]))}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <path
        d={`M${from.x.toFixed(1)},${from.y.toFixed(1)}Q${bend} ${to.x.toFixed(1)},${to.y.toFixed(1)}`}
        fill="none"
        stroke={hue(ENERGY_HUE)}
        strokeWidth={2.2}
        markerEnd="url(#binding-head)"
      />
      <circle cx={small.x} cy={small.y} r={4.4} fill="none" stroke={hue(ENERGY_HUE)} strokeWidth={2} />
      <circle cx={big.x} cy={big.y} r={4.4} fill={hue(ENERGY_HUE)} />
      <g fontSize={10} className="fill-current">
        <text {...smallName}>{[...new Set(parts(nuclei.nucleons, nuclei.pieces))].map(nameOf).join(", ")}</text>
        <text {...bigName}>{nameOf(nuclei.nucleons)}</text>
      </g>
    </svg>
  );
}

/** From here on the drop is drawn: below, its surface is all there is. */
const DROP_FROM = 12;

/**
 * Why the curve has a summit, by the drop: from the same 15.8 MeV for every nucleon
 * the surface takes off much in small nuclei and little in big ones, the protons'
 * repulsion little in small and much in big ones, and the surplus of neutrons a
 * little. What is left runs along the measured dots.
 */
export function DropChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const d = (key: string) => t(`experiments.binding.drop.${key}`);
  const y = (mev: number) => CHART.base - (mev / 17.4) * (CHART.base - CHART.top);
  const sizes = ALL.filter((a) => a >= DROP_FROM);
  const terms = sizes.map((a) => drop(a, protons(a)));
  const line = (left: (k: number) => number) => sizes.map((a, k) => [acrossOf(a), y(left(k))] as const);
  const surface = line((k) => VOLUME - terms[k].surface);
  const repulsion = line((k) => VOLUME - terms[k].surface - terms[k].repulsion);
  const rest = line((k) => VOLUME - terms[k].surface - terms[k].repulsion - terms[k].unequal + terms[k].pairs);
  const top = line(() => VOLUME);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.binding.view_drop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={points([...repulsion, ...[...rest].reverse()])} fill="currentColor" fillOpacity={0.35} />
      <Axes y={y} high={[0, 4, 8, 12, 16]} />
      <g fill="none" strokeWidth={1.4}>
        <polyline points={points(top)} stroke="currentColor" strokeDasharray="4 3" />
        <polyline points={points(surface)} stroke={hue(SURFACE_HUE)} />
        <polyline points={points(repulsion)} stroke={hue(PROTON_HUE)} />
        <polyline points={points(rest)} stroke="currentColor" strokeWidth={2} />
      </g>
      {sizes
        .filter((a) => a % 8 === 0)
        .map((a) => (
          <circle key={a} cx={acrossOf(a)} cy={y(boundMev(a))} r={2.4} fill={hue(ENERGY_HUE)} />
        ))}
      <g fontSize={10} className="fill-current">
        <text x={CHART.right} y={y(VOLUME) - 5} textAnchor="end">
          {d("volume")}
        </text>
        <text x={acrossOf(16)} y={y(14.1)}>
          {d("surface")}
        </text>
        <text x={CHART.right - 4} y={y(10.6)} textAnchor="end">
          {d("repulsion")}
        </text>
        <text x={CHART.right} y={y(6.1)} textAnchor="end">
          {d("unequal")}
        </text>
        <text x={acrossOf(20)} y={y(5.2)}>
          {d("rest")}
        </text>
      </g>
    </svg>
  );
}
