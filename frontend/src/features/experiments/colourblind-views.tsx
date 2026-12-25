/**
 * The drawings of what others do not see: `PlateView`, `ConesView`, `ColoursView`, `PeopleView`, `LinesView`,
 * `PlatesView`.
 *
 * Apart from `colourblind-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `colourblind-sections.tsx` the text below it, and this file the drawings. The dots' colours are the
 * port's (`simulate/colourblind.ts`), as near as the reader's own screen comes to them. What the drawings themselves
 * mean by a colour is a blue, an orange and a grey of different lightness, which every eye here tells apart.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  CONES,
  LACKS,
  moved,
  MOST,
  paint,
  plate,
  seen,
  type ColourblindFigures,
  type Cone,
  type Eye,
  type Setup,
  type Triple,
} from "./simulate/colourblind";
import { css } from "./simulate/colour";
import { STAGE, VIEW_FRAME } from "./stage";

/** The card the dots stand on, the same in the light and the dark appearance. */
const CARD = "rgb(240 240 236)";
const RING = "rgb(20 20 20)";
const EYES = Object.keys(LACKS) as Eye[];

function Dots({ setup, at, radius, ringed }: { setup: Setup; at: number; radius: number; ringed: boolean }) {
  return (
    <g data-eye={setup.eye}>
      <circle cx={at} cy={radius + 6} r={radius + 5} fill={CARD} />
      {plate(setup.seed).dots.map((dot, k) => (
        <circle
          key={k}
          cx={at + radius * dot.x}
          cy={radius + 6 + radius * dot.y}
          r={radius * dot.r}
          fill={css(paint(setup, dot.number, dot.light))}
          stroke={ringed && dot.number ? RING : "none"}
          strokeWidth={2}
          data-number={dot.number || undefined}
        />
      ))}
    </g>
  );
}

/** The plate as the chosen eye sees it; with `ringed`, a ring round every dot of the number. */
export function PlateView({ setup, ringed }: { setup: Setup; ringed: boolean }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 360 360"
      role="img"
      aria-label={t("experiments.colourblind.view_plate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Dots setup={setup} at={180} radius={174} ringed={ringed} />
    </svg>
  );
}

/** One plate for two eyes, for the overview: all three kinds of cones, and without the kind that tells the number. */
export function PlatesView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 520 290"
      role="img"
      aria-label={t("experiments.colourblind.view_plate")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["all", "no_l"] as const).map((eye, k) => (
        <g key={eye}>
          <Dots setup={{ ...setup, eye }} at={132 + 256 * k} radius={120} ringed={false} />
          <text x={132 + 256 * k} y={276} fontSize={15} textAnchor="middle" className="fill-current">
            {t(`experiments.colourblind.play.eyes.${eye}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const BARS = { width: 360, height: 156, base: 112, scale: 2, bar: 36 };

/** What each kind of cone answers to the number's colour, left, and to the ground's, right. */
export function ConesView({ setup, shown }: { setup: Setup; shown: ColourblindFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, base, scale, bar } = BARS;
  const pairs = [
    { key: "number", answers: shown.number, ink: css(paint(setup, true, 0)) },
    { key: "ground", answers: shown.ground, ink: css(paint(setup, false, 0)) },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.colourblind.view_cones")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={16} y1={base} x2={width - 16} y2={base} stroke="currentColor" />
      {CONES.map((cone, k) => {
        const x = 70 + 110 * k;
        return (
          <g key={cone} textAnchor="middle" className="fill-current">
            {LACKS[setup.eye] === k ? (
              <>
                <rect
                  x={x - bar - 2}
                  y={base - 60}
                  width={2 * bar + 4}
                  height={60}
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="4 4"
                />
                <text x={x} y={base - 26} fontSize={12}>
                  {t("experiments.colourblind.cones.missing")}
                </text>
              </>
            ) : (
              pairs.map(({ key, answers, ink }, side) => {
                const high = scale * answers[k];
                const from = x - bar - 2 + side * (bar + 4);
                return (
                  <g key={key}>
                    <rect x={from} y={base - high} width={bar} height={high} fill={ink} stroke="currentColor" />
                    <text x={from + bar / 2} y={base - high - 5} fontSize={11}>
                      {formatNumber(answers[k], 1, locale)}
                    </text>
                  </g>
                );
              })
            )}
            <text x={x} y={base + 17} fontSize={13} fontWeight={600}>
              {cone}
            </text>
            <text x={x} y={base + 32} fontSize={10}>
              {t(`experiments.colourblind.cones.${cone}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The screen's own colours at full strength: red, yellow, green, cyan, blue, magenta, white. */
const FULL: readonly Triple[] = [
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
  [0, 1, 1],
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
];
const CELL = { left: 19, wide: 46 };

function Row({ y, high, label, colours }: { y: number; high: number; label: string; colours: readonly Triple[] }) {
  return (
    <g>
      <text x={CELL.left} y={y - 5} fontSize={11} className="fill-current">
        {label}
      </text>
      {colours.map((colour, k) => (
        <rect
          key={k}
          x={CELL.left + CELL.wide * k}
          y={y}
          width={CELL.wide}
          height={high}
          fill={css(colour)}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
    </g>
  );
}

/** Seven colours of the screen for the three eyes, with the levels a computer stores for red and green, and for blue. */
export function ColoursView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 360 196"
      role="img"
      aria-label={t("experiments.colourblind.view_colours")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {EYES.map((eye, row) => {
        const colours = FULL.map((light) => seen(light, eye));
        const y = [20, 70, 136][row];
        return (
          <g key={eye}>
            <Row y={y} high={28} label={t(`experiments.colourblind.play.eyes.${eye}`)} colours={colours} />
            {eye !== "all" && (
              <g fontSize={10} textAnchor="middle" className="fill-current">
                {colours.map(([red, , blue], k) => (
                  <text key={k} x={CELL.left + CELL.wide * (k + 0.5)} y={y + 41}>
                    {`${Math.round(255 * red)}/${Math.round(255 * blue)}`}
                  </text>
                ))}
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const CROWD = { columns: 40, cell: 4, count: 1000, top: 40 };
const INKS = {
  affected: "rgb(38 98 196)",
  crossed: "rgb(238 150 30)",
  carrier: "rgb(140 175 228)",
  none: "rgb(150 150 150 / 0.45)",
} as const;
type Kind = keyof typeof INKS;

/** The squares of `count` people from the `from`th on, as one path. */
function squares(left: number, from: number, count: number): string {
  const { columns, cell, top } = CROWD;
  return Array.from({ length: count }, (_, k) => {
    const place = from + k;
    return `M${left + cell * (place % columns)},${top + cell * Math.trunc(place / columns)}h3v3h-3z`;
  }).join("");
}

/** A thousand men and a thousand women, those affected and those who carry a fault without noticing it. */
export function PeopleView({ shown }: { shown: ColourblindFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, count?: number) =>
    t(`experiments.colourblind.people.${key}`, count === undefined ? {} : { n: formatNumber(count, 0, locale) });
  const of = (share: number) => Math.round(CROWD.count * share);
  const crowds: { key: "men" | "women"; left: number; kinds: [Kind, number][] }[] = [
    { key: "men", left: 12, kinds: [["affected", of(shown.men)]] },
    {
      key: "women",
      left: 188,
      kinds: [
        ["affected", of(shown.women)],
        ["crossed", of(shown.crossed)],
        ["carrier", of(shown.carriers)],
      ],
    },
  ];
  return (
    <svg
      viewBox="0 0 360 206"
      role="img"
      aria-label={t("experiments.colourblind.view_people")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {crowds.map(({ key, left, kinds }) => {
        const marked = kinds.reduce((sum, [, count]) => sum + count, 0);
        const paths = [...kinds, ["none", CROWD.count - marked] as [Kind, number]];
        const before = (k: number) => paths.slice(0, k).reduce((sum, [, count]) => sum + count, 0);
        return (
          <g key={key}>
            <text x={left} y={17} fontSize={13} fontWeight={600} className="fill-current">
              {say(key)}
            </text>
            <text x={left} y={33} fontSize={12} className="fill-current">
              {say("count", kinds[0][1])}
            </text>
            {paths.map(([kind, count], k) => (
              <path
                key={kind}
                d={squares(left, before(k), count)}
                fill={INKS[kind]}
                data-kind={kind}
                data-count={count}
              />
            ))}
          </g>
        );
      })}
      {(["affected", "crossed", "carrier"] as const).map((kind, k) => (
        <g key={kind}>
          <rect x={12} y={152 + 17 * k} width={9} height={9} fill={INKS[kind]} />
          <text x={27} y={160.5 + 17 * k} fontSize={10} className="fill-current">
            {say(kind)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Seven steps along a confusion line, from the ground's side to the number's. */
const STEPS = [-3, -2, -1, 0, 1, 2, 3].map((k) => k / 3);
const LINES: readonly { cone: Cone; eye: Eye }[] = [
  { cone: "L", eye: "no_l" },
  { cone: "M", eye: "no_m" },
];

/** The trick: seven colours that differ in one cone's answer only, and what an eye without that cone makes of them. */
export function LinesView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 360 206"
      role="img"
      aria-label={t("experiments.colourblind.view_lines")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {LINES.map(({ cone, eye }, k) => {
        const lights = STEPS.map((step) => moved(cone, step * MOST[cone]));
        const rows: Eye[] = ["all", eye];
        return rows.map((who, row) => (
          <Row
            key={`${cone}${who}`}
            y={20 + 102 * k + 46 * row}
            high={26}
            label={t(`experiments.colourblind.play.eyes.${who}`)}
            colours={lights.map((light) => seen(light, who))}
          />
        ));
      })}
    </svg>
  );
}
