/**
 * The drawings of the page "The stripe across the screen": `FilmView` (a picture of the film, its lines as dark as the light they
 * lack), `TimeView` (the light over time and when each line is open) and `TrickView` (how dark the stripes are over the exposure).
 *
 * Apart from `rollingshutter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every line's light is the port's
 * (`simulate/rollingshutter.ts`); here are only the scene and the scales.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, phase, picture, type Light, type Setup } from "./simulate/rollingshutter";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the sky, the hills and the light, and of the two curves. */
const HUES = { sky: 0, far: 2, near: 4, light: 3, screen: 0, lamp: 1 } as const;
/** So many lines are drawn: a camera has a thousand and more, but no stripe is thinner than seven of these. */
const LINES = 120;

/** The lines of a picture over whatever lies under them: black, as far as a line lacks light against the brightest. */
function Lines({
  light,
  most,
  box,
}: {
  light: readonly number[];
  most: number;
  box: readonly [number, number, number, number];
}) {
  const [x, y, width, height] = box;
  const tall = height / light.length;
  return (
    <g shapeRendering="crispEdges">
      {light.map((share, line) => (
        <rect
          key={line}
          data-testid="line"
          x={x}
          y={y + line * tall}
          width={width}
          height={tall}
          fill="#000"
          opacity={Math.min(1, Math.max(0, 1 - share / most))}
        />
      ))}
    </g>
  );
}

const FILM = { width: 400, height: 225 } as const;

/** One picture of the film: a landscape and the stripes over it. */
export function FilmView({ setup, frame }: { setup: Setup; frame: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const light = picture(setup, frame, LINES);
  const { brightest } = figures(setup);
  return (
    <svg
      viewBox={`0 0 ${FILM.width} ${FILM.height}`}
      role="img"
      aria-label={t("experiments.rollingshutter.view_film")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={FILM.width} height={FILM.height} fill="#fff" />
      <rect width={FILM.width} height={FILM.height} fill={hue(HUES.sky)} opacity={0.3} />
      <circle cx={300} cy={62} r={26} fill={hue(HUES.light)} />
      <path
        d="M0 150 L70 92 L118 128 L190 66 L262 132 L320 100 L400 152 V225 H0 Z"
        fill={hue(HUES.far)}
        opacity={0.7}
      />
      <path d="M0 178 Q110 138 220 172 T400 164 V225 H0 Z" fill={hue(HUES.near)} />
      <path d="M78 152 h44 v34 h-44 Z M70 154 L100 128 L130 154 Z" fill="#fff" />
      <Lines light={light} most={brightest} box={[0, 0, FILM.width, FILM.height]} />
    </svg>
  );
}

/** The diagram: the frame of the time, two pictures long, and beside it the picture's lines. */
const TIME = { width: 400, height: 250, left: 30, right: 330, top: 28, foot: 208, bar: [346, 46] } as const;
/** The strongest tint of the light, and in how many steps a lamp's rise and fall is drawn. */
const TINT = 0.6;
const STEPS = 12;

/** One period of the light, as wide as the pattern: a screen's on and off, or a lamp's swell. */
function Period({ light, duty, wide, fill }: { light: Light; duty: number; wide: number; fill: string }) {
  const tall = TIME.foot - TIME.top;
  if (light === "screen") return <rect width={duty * wide} height={tall} fill={fill} opacity={TINT} />;
  return (
    <>
      {Array.from({ length: STEPS }, (_, i) => (
        <rect
          key={i}
          x={(i * wide) / STEPS}
          width={wide / STEPS}
          height={tall}
          fill={fill}
          opacity={TINT * Math.sin((Math.PI * (i + 0.5)) / STEPS) ** 2}
        />
      ))}
    </>
  );
}

/** The light over time, two pictures long, and slanting across it the time each line is open; at the right what the lines gather. */
export function TimeView({ setup, frame }: { setup: Setup; frame: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId().replace(/:/g, "");
  const s = (key: string) => t(`experiments.rollingshutter.time.${key}`);
  const turn = 1000 / setup.fps;
  const atX = (ms: number) => TIME.left + (ms / (2 * turn)) * (TIME.right - TIME.left);
  const wide = atX(1000 / setup.light_hz) - TIME.left;
  const tall = TIME.foot - TIME.top;
  const open = (start: number) => {
    const end = start + setup.readout_ms;
    const corners = [
      [start, TIME.top],
      [start + setup.exposure_ms, TIME.top],
      [end + setup.exposure_ms, TIME.foot],
      [end, TIME.foot],
    ];
    return `M${corners.map(([ms, y]) => `${atX(ms).toFixed(2)} ${y}`).join("L")}Z`;
  };
  const [barX, barWide] = TIME.bar;
  return (
    <svg
      viewBox={`0 0 ${TIME.width} ${TIME.height}`}
      role="img"
      aria-label={t("experiments.rollingshutter.view_time")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern
          id={`${id}light`}
          patternUnits="userSpaceOnUse"
          x={TIME.left - phase(setup, frame) * wide}
          y={TIME.top}
          width={wide}
          height={tall}
        >
          <Period light={setup.light} duty={setup.duty} wide={wide} fill={hue(HUES.light)} />
        </pattern>
        <clipPath id={`${id}frame`}>
          <rect x={TIME.left} y={TIME.top} width={TIME.right - TIME.left} height={tall} />
        </clipPath>
      </defs>
      <rect x={TIME.left} y={TIME.top} width={TIME.right - TIME.left} height={tall} fill="var(--bg-surface)" />
      <rect x={TIME.left} y={TIME.top} width={TIME.right - TIME.left} height={tall} fill={`url(#${id}light)`} />
      <g clipPath={`url(#${id}frame)`}>
        {[0, turn].map((start) => (
          <path
            key={start}
            data-testid="open"
            d={open(start)}
            fill="currentColor"
            fillOpacity={0.25}
            stroke="currentColor"
            strokeWidth={2}
          />
        ))}
      </g>
      <rect
        x={TIME.left}
        y={TIME.top}
        width={TIME.right - TIME.left}
        height={tall}
        fill="none"
        stroke="currentColor"
        opacity={0.5}
      />
      <rect x={barX} y={TIME.top} width={barWide} height={tall} fill="#fff" />
      <Lines
        light={picture(setup, frame, LINES)}
        most={figures(setup).brightest}
        box={[barX, TIME.top, barWide, tall]}
      />
      <rect x={barX} y={TIME.top} width={barWide} height={tall} fill="none" stroke="currentColor" opacity={0.5} />
      <g fontSize={13} className="fill-current">
        <text transform={`translate(19 ${(TIME.top + TIME.foot) / 2}) rotate(-90)`} textAnchor="middle">
          {s("lines")}
        </text>
        <text x={TIME.left} y={19}>
          {s("light")}
        </text>
        <text x={barX + barWide} y={19} textAnchor="end">
          {s("picture")}
        </text>
        {[0, turn, 2 * turn].map((ms) => (
          <g key={ms}>
            <line x1={atX(ms)} x2={atX(ms)} y1={TIME.foot} y2={TIME.foot + 4} stroke="currentColor" />
            <text x={atX(ms)} y={TIME.foot + 18} textAnchor="middle">
              {formatNumber(ms, ms === 0 ? 0 : 1, locale)}
            </text>
          </g>
        ))}
        <text x={TIME.right} y={TIME.foot + 36} textAnchor="end">
          {s("axis")}
        </text>
      </g>
    </svg>
  );
}

/** The chart: its frame in the picture, the ends of its two axes and their ticks. */
const PLOT = { width: 400, height: 250, left: 40, right: 386, top: 28, foot: 202 } as const;
const EXPOSURES = { most: 33.25, step: 0.25, ticks: [0, 10, 20, 30] } as const;
const SHARES = [0, 25, 50, 75, 100] as const;
const plotX = (ms: number) => PLOT.left + (ms / EXPOSURES.most) * (PLOT.right - PLOT.left);
const plotY = (percent: number) => PLOT.foot - (percent / 100) * (PLOT.foot - PLOT.top);
/** The two lights of the chart, each a hundred times a second, the screen on for half the time. */
const over = (light: Light, exposure_ms: number): Setup => ({
  light,
  light_hz: 100,
  duty: 0.5,
  fps: 30,
  readout_ms: 20,
  exposure_ms,
});
const curve = (light: Light) => {
  const times = Array.from({ length: EXPOSURES.most / EXPOSURES.step }, (_, i) => (i + 1) * EXPOSURES.step);
  const places = times.map(
    (ms) => `${plotX(ms).toFixed(2)} ${plotY(100 * figures(over(light, ms)).lacking).toFixed(2)}`,
  );
  return `M${places.join("L")}`;
};

/** How much light the darkest stripe lacks over the exposure, for a screen and a lamp that come a hundred times a second. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.rollingshutter.trick.${key}`);
  const curves = useMemo(() => ({ screen: curve("screen"), lamp: curve("lamp") }), []);
  const keys = [
    { light: "screen", y: PLOT.top + 26 },
    { light: "lamp", y: PLOT.top + 46 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.rollingshutter.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <text x={6} y={16}>
          {s("lacking")}
        </text>
        {SHARES.map((share) => (
          <g key={share}>
            <line
              x1={PLOT.left}
              x2={PLOT.right}
              y1={plotY(share)}
              y2={plotY(share)}
              stroke="currentColor"
              opacity={share === 0 ? 1 : 0.2}
            />
            <text x={PLOT.left - 6} y={plotY(share) + 4} textAnchor="end">
              {formatNumber(share, 0, locale)}
            </text>
          </g>
        ))}
        {EXPOSURES.ticks.map((ms) => (
          <g key={ms}>
            <line x1={plotX(ms)} x2={plotX(ms)} y1={PLOT.foot} y2={PLOT.foot + 5} stroke="currentColor" />
            <text x={plotX(ms)} y={PLOT.foot + 19} textAnchor="middle">
              {formatNumber(ms, 0, locale)}
            </text>
          </g>
        ))}
        <text x={PLOT.right} y={PLOT.foot + 38} textAnchor="end">
          {s("exposure")}
        </text>
        {keys.map(({ light, y }) => (
          <g key={light}>
            <line x1={190} x2={208} y1={y - 4} y2={y - 4} stroke={hue(HUES[light])} strokeWidth={3} />
            <text x={214} y={y}>
              {s(light)}
            </text>
          </g>
        ))}
      </g>
      <path d={curves.screen} fill="none" stroke={hue(HUES.screen)} strokeWidth={2.5} />
      <path d={curves.lamp} fill="none" stroke={hue(HUES.lamp)} strokeWidth={2.5} />
      {[10, 20, 30].map((ms) => (
        <circle key={ms} cx={plotX(ms)} cy={plotY(0)} r={4} fill="currentColor" />
      ))}
    </svg>
  );
}
