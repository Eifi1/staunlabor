/**
 * The drawings of the page "How many children until a girl?": `VillageView`, the last families child by child and the two shares of
 * girls over the number of families; `BirthsView`, the girls and boys among the first births, the second births and so on.
 *
 * Apart from `firstgirl-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `firstgirl-sections.tsx` the text below it.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_FAMILIES, children, type Setup, type Village } from "./simulate/firstgirl";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the girls and boys, the share counted by child, the one counted by family. */
export const GIRL_HUE = 0;
export const BOY_HUE = 1;
export const CHILD_HUE = 2;
export const FAMILY_HUE = 3;

const WIDTH = 340;
/** A chart's ends across. */
const LEFT = 42;
const RIGHT = 328;

/** A child: a filled disc for a girl, an empty square for a boy, `r` half its width. */
function Child({ girl, x, y, r }: { girl: boolean; x: number; y: number; r: number }) {
  const hue = useChartHue();
  return girl ? (
    <circle data-testid="girl" cx={x} cy={y} r={r} fill={hue(GIRL_HUE)} />
  ) : (
    <rect
      data-testid="boy"
      x={x - r + 0.8}
      y={y - r + 0.8}
      width={2 * r - 1.6}
      height={2 * r - 1.6}
      fill="none"
      stroke={hue(BOY_HUE)}
      strokeWidth={1.6}
    />
  );
}

/** The families shown side by side, and where they stand: the ground, the room above it, the tallest pitch of a child. */
const ROW = { families: 14, left: 14, ground: 122, room: 96, pitch: 15 } as const;
/** The shares' chart, and the numbers of families under it. */
const SHARE = { top: 156, foot: 244 } as const;
/** Ten thousand has no room beside the end's number. */
const FAMILY_TICKS = [1, 10, 100, 1000, MOST_FAMILIES];

const shareY = (share: number) => SHARE.foot - (SHARE.foot - SHARE.top) * share;
const familiesX = (families: number) => LEFT + ((RIGHT - LEFT) * Math.log(families)) / Math.log(MOST_FAMILIES);

/** The last families, each a column of its children, the first-born at the foot. */
function Families({ setup }: { setup: Setup }) {
  const first = Math.max(1, setup.families - ROW.families + 1);
  const rows = Array.from({ length: setup.families - first + 1 }, (_, i) => children(setup, first + i));
  const pitch = Math.min(ROW.pitch, ROW.room / Math.max(...rows.map((row) => row.length)));
  const across = (WIDTH - 2 * ROW.left) / ROW.families;
  return (
    <>
      {rows.map((row, i) =>
        row.map((girl, j) => (
          <Child
            key={`${first + i}-${j}`}
            girl={girl}
            x={ROW.left + across * (i + 0.5)}
            y={ROW.ground - pitch * (j + 0.5)}
            r={0.42 * pitch}
          />
        )),
      )}
      <line x1={ROW.left} x2={WIDTH - ROW.left} y1={ROW.ground + 1} y2={ROW.ground + 1} stroke="currentColor" />
    </>
  );
}

/**
 * The village: its last families as columns, and under them the share of girls so far, counted over all children and as the average
 * of the families' own shares, over the number of families on a logarithmic track. The dotted line is the chance of a girl.
 */
export function VillageView({ setup, found }: { setup: Setup; found: Village }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.firstgirl.view.${key}`, values);
  const line = (which: 1 | 2) => found.trail.map((at) => `${familiesX(at[0])},${shareY(at[which])}`).join(" ");
  const [last, byChild, byFamily] = found.trail[found.trail.length - 1];
  const chance = shareY(setup.girl_pct / 100);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 282`}
      role="img"
      aria-label={v("village")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={17} fontSize={12} fill="var(--text-primary)" className="tabular-nums">
        {v("last", { family: formatNumber(setup.families, 0, locale) })}
      </text>
      <Families setup={setup} />
      <g fontSize={11} className="fill-current tabular-nums">
        <text x={10} y={SHARE.top - 11}>
          {v("share")}
        </text>
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={LEFT}
              x2={RIGHT}
              y1={shareY(share)}
              y2={shareY(share)}
              stroke="currentColor"
              strokeOpacity={share === 0 ? 1 : 0.2}
            />
            <text x={LEFT - 4} y={shareY(share) + 4} textAnchor="end">
              {`${100 * share}\u00a0%`}
            </text>
          </g>
        ))}
        {FAMILY_TICKS.map((families) => (
          <text
            key={families}
            x={familiesX(families)}
            y={SHARE.foot + 15}
            textAnchor={families === MOST_FAMILIES ? "end" : "middle"}
          >
            {formatNumber(families, 0, locale)}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={SHARE.foot + 31} textAnchor="middle">
          {v("families")}
        </text>
      </g>
      <line
        x1={LEFT}
        x2={RIGHT}
        y1={chance}
        y2={chance}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="2 4"
      />
      <polyline points={line(2)} fill="none" stroke={hue(FAMILY_HUE)} strokeWidth={2} strokeDasharray="6 3" />
      <polyline points={line(1)} fill="none" stroke={hue(CHILD_HUE)} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={familiesX(last)} cy={shareY(byFamily)} r={4} fill={hue(FAMILY_HUE)} />
      <circle cx={familiesX(last)} cy={shareY(byChild)} r={4} fill={hue(CHILD_HUE)} />
    </svg>
  );
}

/** The births' chart: its top and its foot. */
const BIRTH = { top: 34, foot: 160 } as const;

/** The girls and the boys among the first births of the families, the second ones and so on, as shares of the first births. */
export function BirthsView({ found }: { found: Village }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.firstgirl.view.${key}`);
  const highest = Math.max(...found.births.flat());
  const pitch = (RIGHT - 12) / found.births.length;
  const height = (count: number) => ((BIRTH.foot - BIRTH.top) * count) / highest;
  const label = (count: number) => {
    const share = (100 * count) / (found.births[0][0] + found.births[0][1]);
    return formatNumber(share, share > 0 && share < 10 ? 1 : 0, locale);
  };
  return (
    <svg
      viewBox={`0 0 ${WIDTH} 196`}
      role="img"
      aria-label={v("births")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={16} fontSize={11} className="fill-current">
        {v("births_share")}
      </text>
      {found.births.map(([girls, boys], i) => {
        const middle = 12 + pitch * (i + 0.5);
        const wide = 0.42 * pitch;
        return (
          <g key={i}>
            <rect
              x={middle - wide}
              y={BIRTH.foot - height(girls)}
              width={wide - 1}
              height={height(girls)}
              fill={hue(GIRL_HUE)}
            />
            {boys > 0 && (
              <rect
                x={middle + 1.8}
                y={BIRTH.foot - height(boys) + 0.8}
                width={wide - 2.6}
                height={Math.max(0, height(boys) - 0.8)}
                fill="none"
                stroke={hue(BOY_HUE)}
                strokeWidth={1.6}
              />
            )}
            <g fontSize={11} textAnchor="middle" className="fill-current tabular-nums">
              {girls + boys > 0 && (
                <text x={middle} y={BIRTH.foot - height(Math.max(girls, boys)) - 5}>
                  {label(girls + boys)}
                </text>
              )}
              <text x={middle} y={BIRTH.foot + 15}>
                {i + 1}
              </text>
            </g>
          </g>
        );
      })}
      <line x1={12} x2={RIGHT} y1={BIRTH.foot} y2={BIRTH.foot} stroke="currentColor" />
      <text x={WIDTH / 2} y={BIRTH.foot + 30} fontSize={11} textAnchor="middle" className="fill-current">
        {v("order")}
      </text>
    </svg>
  );
}
