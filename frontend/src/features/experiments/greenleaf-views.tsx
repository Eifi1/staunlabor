/**
 * The drawings of the page `greenleaf`: `LeafView`, `SpectrumView`, `AmountView`.
 *
 * Apart from `greenleaf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `greenleaf-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/greenleaf.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  CAROTENOIDS,
  CHLOROPHYLL,
  figures,
  keptAt,
  type Band,
  type GreenleafFigures,
  type Setup,
} from "./simulate/greenleaf";
import { STAGE, VIEW_FRAME } from "./stage";

/** Light of one wavelength on the screen, at full strength. */
function lightColour(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

/** The scene in its own units: how wide a beam of 100 photons is, the leaf's height, where the beams begin and end. */
const SCENE = { width: 560, height: 262 };
const BEAM = { wide: 48, top: 32, middle: 172, up: 96, down: 232 };
const COLUMNS = [
  { key: "blue", x: 88, nm: 455 },
  { key: "green", x: 268, nm: 535 },
  { key: "red", x: 448, nm: 640 },
] as const;
const LEAF =
  "M10,172C46,150 90,146 160,146H400C470,146 514,150 550,172C514,194 470,198 400,198H160C90,198 46,194 10,172Z";

/** A beam as wide as its photons are many, ending in an arrow's head: `to` above `BEAM.middle` or below it. */
function Beam({ x, count, to, fill }: { x: number; count: number; to: number; fill: string }) {
  if (count === 0) return null;
  const wide = (BEAM.wide * count) / 100;
  const head = to < BEAM.middle ? -12 : 12;
  return (
    <path
      fill={fill}
      d={`M${x},${BEAM.middle}V${to}h-5l${wide / 2 + 5},${head}l${wide / 2 + 5},${-head}h-5V${BEAM.middle}z`}
    />
  );
}

/** One colour's 100 photons: down on the leaf, and what is thrown back and goes through. */
function Beams({ x, nm, name, band }: { x: number; nm: number; name: string; band: Band }) {
  const [back, through] = band.of_100;
  const fill = lightColour(nm);
  const falls = x - 4 - BEAM.wide;
  return (
    <g data-testid={`beams-${name}`}>
      <rect x={falls} y={BEAM.top} width={BEAM.wide} height={BEAM.middle - BEAM.top} fill={fill} />
      <path
        d={[56, 84, 112].map((y) => `M${falls + 14},${y}l10,8l10,-8`).join("")}
        fill="none"
        stroke="#101014"
        strokeOpacity={0.6}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Beam x={x + 8} count={back} to={BEAM.up} fill={fill} />
      <Beam x={falls + 5} count={through} to={BEAM.down} fill={fill} />
    </g>
  );
}

/** The same column's words: how many fall, come back, stay in the leaf (on a plate of their own) and go through. */
function Words({ x, name, band }: { x: number; name: string; band: Band }) {
  const { t } = useTranslation();
  const s = (key: string, n: number) => t(`experiments.greenleaf.scene.${key}`, { n: String(n) });
  const [back, through, kept] = band.of_100;
  return (
    <g className="fill-current" fontSize={15}>
      <text x={x - 4 - BEAM.wide / 2} y={22} textAnchor="middle">
        {t(`experiments.greenleaf.scene.${name}`)}
      </text>
      <text x={x + 3} y={76}>
        {s("back", back)}
      </text>
      <rect x={x - 54} y={159} width={108} height={26} rx={6} fill="var(--bg-surface)" />
      <text x={x} y={177} textAnchor="middle" fontWeight={600}>
        {s("kept", kept)}
      </text>
      <text x={x - 14} y={232}>
        {s("through", through)}
      </text>
    </g>
  );
}

/**
 * A leaf cut across, in the colour it has from its lit side, and on it 100 photons each of the sun's blue, green and red
 * light: beams as wide as their photons are many, down on the leaf, back up and out at its foot.
 */
export function LeafView({ shown }: { shown: GreenleafFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.greenleaf.view_leaf")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {COLUMNS.map(({ key, x, nm }) => (
        <Beams key={key} x={x} nm={nm} name={key} band={shown[key]} />
      ))}
      <path data-testid="leaf" d={LEAF} fill={css(shown.colour)} stroke="currentColor" strokeWidth={1.5} />
      {COLUMNS.map(({ key, x }) => (
        <Words key={key} x={x} name={key} band={shown[key]} />
      ))}
    </svg>
  );
}

/** The charts' frame, in its own units: a share of 1 at `top`, naught at `foot`. */
const CHART = { width: 320, height: 212, left: 34, right: 308, top: 22, foot: 158 };
const up = (share: number) => CHART.foot - share * (CHART.foot - CHART.top);

type Point = readonly [number, number];
const points = (at: readonly Point[]) => at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The two lines both charts have: what the leaf keeps, drawn through, and what its matter would, crossed once, dashed. */
function Lines({ leaf, once }: { leaf: readonly Point[]; once: readonly Point[] }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.greenleaf.chart.${key}`);
  const samples = [
    { key: "leaf", y: CHART.foot + 35, dash: undefined },
    { key: "once", y: CHART.foot + 48, dash: "5 3" },
  ];
  return (
    <g stroke="currentColor" fill="none" strokeWidth={2}>
      <polyline data-testid="line-leaf" points={points(leaf)} />
      <polyline data-testid="line-once" points={points(once)} strokeDasharray="5 3" />
      {samples.map(({ key, y, dash }) => (
        <g key={key}>
          <path d={`M${CHART.left},${y - 3}h24`} strokeDasharray={dash} />
          <text x={CHART.left + 30} y={y} fontSize={9.5} className="fill-current" stroke="none">
            {c(key)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** A chart's axes: per cent upwards, and what lies along the foot. */
function Axes({
  title,
  along,
  ticks,
}: {
  title: string;
  along: string;
  ticks: readonly (readonly [number, number])[];
}) {
  return (
    <g fontSize={9.5} className="fill-current">
      <path d={`M${CHART.left},${CHART.top - 4}V${CHART.foot}H${CHART.right}`} fill="none" stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text key={percent} x={CHART.left - 5} y={up(percent / 100) + 3} textAnchor="end">
          {percent}
        </text>
      ))}
      {ticks.map(([value, x]) => (
        <text key={value} x={x} y={CHART.foot + 12} textAnchor="middle">
          {value}
        </text>
      ))}
      <text x={4} y={11}>
        {title}
      </text>
      <text x={CHART.right} y={CHART.foot + 23} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const SPECTRUM = Array.from({ length: 61 }, (_, k) => 400 + 5 * k);
const atNm = (nm: number) => CHART.left + ((nm - 400) / 300) * (CHART.right - CHART.left);

/** What the leaf keeps at every wavelength, filled with the light's own colours: the notch in the green is what one sees. */
export function SpectrumView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const kept = SPECTRUM.map((nm) => ({ nm, ...keptAt(setup, nm) }));
  const wide = (CHART.right - CHART.left) / (SPECTRUM.length - 1);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.greenleaf.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {kept.slice(0, -1).map(({ nm, leaf }, k) => {
        const mean = (leaf + kept[k + 1].leaf) / 2;
        return (
          <rect
            key={nm}
            x={atNm(nm)}
            y={up(mean)}
            width={wide + 0.3}
            height={CHART.foot - up(mean)}
            fill={lightColour(nm + 2.5)}
            fillOpacity={0.55}
          />
        );
      })}
      <Axes
        title={t("experiments.greenleaf.chart.kept")}
        along={t("experiments.greenleaf.chart.nm")}
        ticks={[400, 500, 600, 700].map((nm) => [nm, atNm(nm)] as const)}
      />
      <Lines
        leaf={kept.map(({ nm, leaf }) => [atNm(nm), up(leaf)] as const)}
        once={kept.map(({ nm, straight }) => [atNm(nm), up(straight)] as const)}
      />
    </svg>
  );
}

/** The chart of the amounts: every 4 µg/cm² of chlorophyll, with a quarter as much carotenoid, as the usual leaf has. */
const AMOUNTS = Array.from({ length: 26 }, (_, k) => 4 * k);
const USUAL = 40;
const atAmount = (amount: number) =>
  CHART.left + ((amount - CHLOROPHYLL[0]) / (CHLOROPHYLL[1] - CHLOROPHYLL[0])) * (CHART.right - CHART.left);

/** How much of the green light stays, by how much chlorophyll there is: in a leaf, and in the same matter crossed once. */
export function AmountView() {
  const { t } = useTranslation();
  const greens = useMemo(
    () =>
      AMOUNTS.map((amount) => ({
        amount,
        band: figures({ chlorophyll: amount, carotenoids: Math.min(CAROTENOIDS[1], amount / 4) }).green,
      })),
    [],
  );
  const usual = greens[USUAL / 4].band;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.greenleaf.view_amount")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        title={t("experiments.greenleaf.chart.kept_green")}
        along={t("experiments.greenleaf.chart.amount")}
        ticks={[0, 20, 40, 60, 80, 100].map((amount) => [amount, atAmount(amount)] as const)}
      />
      <Lines
        leaf={greens.map(({ amount, band }) => [atAmount(amount), up(band.kept)] as const)}
        once={greens.map(({ amount, band }) => [atAmount(amount), up(band.straight)] as const)}
      />
      <g className="fill-current" fontSize={10}>
        <circle cx={atAmount(USUAL)} cy={up(usual.kept)} r={3.5} />
        <circle cx={atAmount(USUAL)} cy={up(usual.straight)} r={3.5} />
        <text x={atAmount(USUAL)} y={up(usual.kept) - 8} textAnchor="middle">
          {Math.round(100 * usual.kept)}
        </text>
        <text x={atAmount(USUAL) + 6} y={up(usual.straight) + 14}>
          {Math.round(100 * usual.straight)}
        </text>
      </g>
    </svg>
  );
}
