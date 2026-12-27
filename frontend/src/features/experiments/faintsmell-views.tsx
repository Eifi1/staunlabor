/**
 * The drawings of the faint smell's page: `CubeView`, `LadderView`. The page holds the state and the play,
 * `faintsmell-sections.tsx` the text below it. Every number is the port's (`simulate/faintsmell.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { amount, count, length, powerOfTen, written } from "./faintsmell-format";
import { rungs, SUBSTANCES, type Setup, type SmellFigures } from "./simulate/faintsmell";
import { STAGE, VIEW_FRAME } from "./stage";

const SMELL_HUE = 0;
const REST_HUE = 2;
/** Words over a line: the drawing's ground around each letter. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** Within twice and half the threshold it is said to stand at it. */
const EDGE = 2;

/** Whether an amount is smelled, by how often it holds the smallest that is. */
export function verdict(times: number): "smelled" | "edge" | "lost" {
  if (times > EDGE) return "smelled";
  return times < 1 / EDGE ? "lost" : "edge";
}

/** The cube: its front's corner and side, and how far its back is shifted. */
const CUBE = { width: 360, height: 244, x: 14, y: 74, side: 138, dx: 40, dy: -36 } as const;
/** The most molecules a cube holds: `FEWEST` of the engine times 2.5³. */
const MOST_DOTS = 313;
/** How far a molecule stands off its even place at most, as a share of the cube's side: without it the places line up in columns,
 *  which reads as a crystal and not as air. */
const OFF = 0.13;
/** A share of 0 to 1 that looks drawn by lot and is the same at each visit. */
const lot = (n: number) => (((Math.sin(n * 12.9898) * 43758.5453) % 1) + 1) % 1;
/** Evenly spread places in a cube, each a little off: the multiples of three irrational shares, their whole parts dropped. */
const PLACES = Array.from({ length: MOST_DOTS }, (_, i) =>
  [0.8191725134, 0.6710436067, 0.5497004779].map(
    (share, axis) => (0.5 + (i + 1) * share + OFF * lot(3 * i + axis + 1)) % 1,
  ),
);

/** The cube's three edges at the back, dashed, and its front with the top and the right side. */
function CubeEdges() {
  const { x, y, side, dx, dy } = CUBE;
  return (
    <g fill="none" stroke="currentColor" strokeWidth={1.2}>
      <path
        d={`M${x},${y + side} l${dx},${dy} v${-side} M${x + dx},${y + side + dy} h${side}`}
        strokeDasharray="3 4"
        strokeOpacity={0.6}
      />
      <path d={`M${x},${y} h${side} v${side} h${-side} Z l${dx},${dy} h${side} v${side} l${-dx},${-dy}`} />
      <path d={`M${x + side},${y} l${dx},${dy}`} />
    </g>
  );
}

/** A nose from the side, and the smell on its way into it where there is any. */
function Nose({ state, hue }: { state: ReturnType<typeof verdict>; hue: string }) {
  const strength = { smelled: 1, edge: 0.4, lost: 0 }[state];
  return (
    <>
      <path
        d="M318,82 C308,92 307,99 301,107 C290,121 270,133 264,143 C259,152 268,157 286,156 C288,161 283,167 282,172 C277,177 278,183 284,186 C281,192 287,198 300,200 L342,200 V82 Z"
        fill="currentColor"
        fillOpacity={0.18}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path d="M275,151 q6,-5 12,-1" fill="none" stroke="currentColor" strokeWidth={1.5} />
      {strength > 0 && (
        <g fill="none" stroke={hue} strokeWidth={2.5} strokeOpacity={strength} strokeLinecap="round">
          {[0, 11, 22].map((down) => (
            <path key={down} d={`M212,${158 + down} q7,-7 14,0 t14,0 t14,0`} />
          ))}
        </g>
      )}
    </>
  );
}

/** A cube cut out of the room or the wine with the substance's molecules in it, and whether the nose notices. */
export function CubeView({ setup, shown }: { setup: Setup; shown: SmellFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue()(SMELL_HUE);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.faintsmell.scene.${key}`, values);
  const { width, height, x, y, side, dx, dy } = CUBE;
  const state = verdict(shown.times);
  const mass = written(amount(shown.mass_g), locale);
  const place = SUBSTANCES[setup.substance].wine
    ? s("in_bottle", { mass })
    : s("in_room", { mass, room: formatNumber(setup.room_m3, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.faintsmell.view_cube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current">
        <text x={x} y={22} fontSize={14} fontWeight={600}>
          {place}
        </text>
        <text x={x + side / 2} y={y + side + 20} fontSize={13} textAnchor="middle">
          {written(length(shown.cube_um), locale)}
        </text>
        <text x={280} y={46} fontSize={12} textAnchor="middle">
          {s("one_in")}
        </text>
        <text x={280} y={65} fontSize={14} fontWeight={700} textAnchor="middle">
          {count(1 / shown.share, locale)}
        </text>
        <text x={280} y={y + side + 20} fontSize={13} fontWeight={600} textAnchor="middle">
          {s(state)}
        </text>
      </g>
      <CubeEdges />
      {PLACES.slice(0, Math.round(shown.cube_count)).map(([right, down, deep], i) => (
        <circle
          key={i}
          cx={x + 4 + (side - 8) * right + dx * deep}
          cy={y + 4 + (side - 8) * down + dy * deep}
          r={3 - deep}
          fill={hue}
          fillOpacity={1 - 0.5 * deep}
        />
      ))}
      <Nose state={state} hue={hue} />
    </svg>
  );
}

const LADDER = { width: 360, height: 252, left: 124, right: 346, top: 30, row: 24, most: 24 } as const;
const across = (steps: number) => LADDER.left + ((LADDER.right - LADDER.left) * steps) / LADDER.most;

/** The seven substances, each bar as many steps of a tenth long as trained noses follow it. With `share` where the page's
 *  own amount stands now, and its substance in bold; without it the steps left to one molecule in a sniff or a sip. */
export function LadderView({ now }: { now?: { setup: Setup; share: number } }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, row } = LADDER;
  const rows = rungs();
  const base = top + row * rows.length;
  const here = now && across(-Math.log10(now.share));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t(`experiments.faintsmell.${now ? "view_ladder" : "view_last"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {[0, 6, 12, 18, 24].map((steps) => (
          <g key={steps}>
            <line x1={across(steps)} y1={top} x2={across(steps)} y2={base} stroke="currentColor" strokeOpacity={0.2} />
            <text x={across(steps)} y={base + 17} textAnchor={steps === 24 ? "end" : "middle"}>
              {steps === 0 ? "1" : powerOfTen(steps)}
            </text>
          </g>
        ))}
        <text x={width / 2} y={height - 9} textAnchor="middle">
          {t("experiments.faintsmell.ladder.axis")}
        </text>
      </g>
      {rows.map(({ substance, nose, last }, i) => {
        const y = top + row * i;
        return (
          <g key={substance}>
            <text
              x={left - 6}
              y={y + 16}
              fontSize={12}
              fontWeight={now?.setup.substance === substance ? 700 : 400}
              textAnchor="end"
              className="fill-current"
            >
              {t(`experiments.faintsmell.substances.${substance}`)}
            </text>
            {!now && (
              <rect
                x={across(nose)}
                y={y + 5}
                width={across(last) - across(nose)}
                height={row - 10}
                fill={hue(REST_HUE)}
                fillOpacity={0.35}
              />
            )}
            <rect x={left} y={y + 5} width={across(nose) - left} height={row - 10} fill={hue(SMELL_HUE)} />
          </g>
        );
      })}
      {here !== undefined && (
        <line x1={here} y1={top - 6} x2={here} y2={base} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />
      )}
      {rows.map(({ substance, nose }, i) => (
        <text
          key={substance}
          x={across(nose) + 5}
          y={top + row * i + 16}
          fontSize={12}
          className="fill-current"
          style={now ? HALO : undefined}
        >
          {formatNumber(nose, 1, locale)}
        </text>
      ))}
      {here !== undefined && (
        <text
          x={Math.min(right - 30, Math.max(left + 30, here))}
          y={16}
          fontSize={12}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {t("experiments.faintsmell.ladder.now")}
        </text>
      )}
    </svg>
  );
}
