/**
 * The drawings of the brownian exhibit's page: `MicroscopeView`.
 *
 * Apart from `brownian-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `brownian-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { DRAWN, FIELD_UM, walk } from "./simulate/brownian";
import { STAGE, VIEW_FRAME } from "./stage";

/** The drawing: a square of 300 units, the field's circle 280 wide, so the
 *  field's 40 µm are 7 units each. */
const VIEW = 300;
const CIRCLE = 140;
const PER_UM = (2 * CIRCLE) / FIELD_UM;
/** The scale bar's length. */
const BAR_UM = 5;

export const DROPLET_HUE = 2;
const TRACK_HUE = 0;

/** Where a droplet is drawn: its place in the field wrapped into the field's
 *  square, so a droplet that leaves on one side comes back on the other. */
function wrapped(um: number): number {
  return ((um % FIELD_UM) + FIELD_UM) % FIELD_UM;
}

/** The field of view: the droplets at the picture `step`, the first one from
 *  the middle with its track, and a scale bar. */
export function MicroscopeView({
  run,
  radiusUm,
  spanUm,
  step,
}: {
  run: ReturnType<typeof walk>;
  radiusUm: number;
  /** One step's spread, µm: the walk's unit. */
  spanUm: number;
  step: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const c = VIEW / 2;
  const r = Math.max(1.2, radiusUm * PER_UM);
  const droplets = [];
  for (let i = 1; i < DRAWN; i++) {
    const [sx, sy] = run.starts[i];
    const x = wrapped(sx * FIELD_UM + run.xs[i][step] * spanUm);
    const y = wrapped(sy * FIELD_UM + run.ys[i][step] * spanUm);
    droplets.push(
      <circle
        key={i}
        cx={c + (x - FIELD_UM / 2) * PER_UM}
        cy={c + (y - FIELD_UM / 2) * PER_UM}
        r={r}
        fill={hue(DROPLET_HUE)}
        fillOpacity={0.55}
        stroke={hue(DROPLET_HUE)}
        strokeWidth={0.8}
      />,
    );
  }
  // The first droplet, unwrapped, from the middle: its way as a line.
  const track = run.xs[0]
    .slice(0, step + 1)
    .map((x, j) => `${j === 0 ? "M" : "L"}${c + x * spanUm * PER_UM},${c + run.ys[0][j] * spanUm * PER_UM}`)
    .join(" ");
  const bar = BAR_UM * PER_UM;
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.brownian.view")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx={c} cy={c} r={CIRCLE} />
        </clipPath>
      </defs>
      {/* The dark round the field, as an eyepiece shows it. */}
      <path
        d={`M0,0 H${VIEW} V${VIEW} H0 Z M${c - CIRCLE},${c} a${CIRCLE},${CIRCLE} 0 1,0 ${2 * CIRCLE},0 a${CIRCLE},${CIRCLE} 0 1,0 ${-2 * CIRCLE},0 Z`}
        fillRule="evenodd"
        className="fill-current"
        fillOpacity={0.35}
      />
      <g clipPath={`url(#${clip})`}>
        {droplets}
        <path d={track} fill="none" stroke={hue(TRACK_HUE)} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />
        <circle
          cx={c + run.xs[0][step] * spanUm * PER_UM}
          cy={c + run.ys[0][step] * spanUm * PER_UM}
          r={r}
          fill={hue(TRACK_HUE)}
          fillOpacity={0.8}
        />
      </g>
      <circle cx={c} cy={c} r={CIRCLE} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
      {/* The scale bar, under the field. */}
      <line x1={c - bar / 2} y1={VIEW - 14} x2={c + bar / 2} y2={VIEW - 14} stroke="currentColor" strokeWidth={2} />
      <text x={c} y={VIEW - 18} textAnchor="middle" fontSize={10} className="fill-current">
        {t("experiments.brownian.play.scale", { length: BAR_UM })}
      </text>
    </svg>
  );
}
