/**
 * The drawings of the glugging bottle's page: `RaceView`, `LevelChart`, `CoreChart`. The page (`glugging-page.tsx`) holds
 * the state and the play, `glugging-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/glugging.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CORE_PERCENT, figures, glugs, levelM, type Bottle, type GluggingFigures } from "./simulate/glugging";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const SWIRL_HUE = 2;

/** The race in its own units: two halves, a bottle in the middle of each, its opening at `mouth`, the jet down to `foot`. */
const SCENE = { width: 560, height: 324, left: 140, right: 420, mouth: 268, foot: 316, tall: 212, wide: 170 };
/** The bubbles still on their way up that are drawn, and the least room between two. */
const BUBBLES = 6;
const LEAST_GAP = 15;
/** The dots that go round in the swirled water: their distance from the axis, a share of the wall's, and their depth. */
const DOTS = Array.from({ length: 12 }, (_, k) => ({
  out: 0.6 + (0.35 * ((k * 5) % 12)) / 11,
  deep: (k + 0.5) / 12,
  at: k * 2.4,
}));

/** A bottle as it is drawn: its middle, and the lengths in the scene's units. */
interface Drawn {
  x: number;
  top: number;
  base: number;
  half: number;
  opening: number;
  scale: number;
}

function drawnAt(bottle: Bottle, x: number): Drawn {
  const scale = Math.min(SCENE.tall / (bottle.height_cm + bottle.neck_cm), SCENE.wide / bottle.width_cm);
  const base = SCENE.mouth - bottle.neck_cm * scale;
  return {
    x,
    top: base - bottle.height_cm * scale,
    base,
    half: (bottle.width_cm * scale) / 2,
    opening: (bottle.opening_mm / 20) * scale,
    scale,
  };
}

/** The bottle's wall: the body, its flat shoulder and the neck, open at the foot. */
function Wall({ at }: { at: Drawn }) {
  const { x, top, base, half, opening } = at;
  return (
    <path
      d={`M${x - opening},${SCENE.mouth} V${base} H${x - half} V${top} H${x + half} V${base} H${x + opening} V${SCENE.mouth}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinejoin="round"
    />
  );
}

/** The stopper before the start. */
function Stopper({ at }: { at: Drawn }) {
  return <rect x={at.x - at.opening - 3} y={SCENE.mouth} width={2 * at.opening + 6} height={7} fill="currentColor" />;
}

/** The glugging bottle: water and air in turns in the neck, a bubble for every glug. Where each stands is schematic. */
function Glugging({ bottle, now, shown }: { bottle: Bottle; now: number; shown: GluggingFigures }) {
  const hue = useChartHue();
  const at = drawnAt(bottle, SCENE.left);
  const water = levelM(bottle, now, false);
  const surface = at.base - water * 100 * at.scale;
  const flows = now > 0 && water > 0;
  const phase = glugs(bottle, Math.min(bottle.height_cm / 100, bottle.height_cm / 100 - water));
  const pours = flows && phase % 1 < 0.5;
  const ball = Math.min(at.half - 2, (Math.cbrt((6 * shown.gulp_ml) / Math.PI) * at.scale) / 2);
  const gap = Math.max(LEAST_GAP, 2.3 * ball);
  const bubbles = Array.from({ length: BUBBLES }, (_, k) => Math.floor(phase + 0.5) - k)
    .filter((n) => n > 0)
    .map((n) => ({ n, y: at.base - ball - (phase + 0.5 - n) * gap }))
    .filter(({ y }) => flows && y - ball > surface);
  const fill = { fill: hue(WATER_HUE), fillOpacity: 0.4 };
  return (
    <g>
      {water > 0 && (
        <rect x={at.x - at.half} y={surface} width={2 * at.half} height={Math.max(0, at.base - surface)} {...fill} />
      )}
      {water > 0 && (!flows || pours) && (
        <rect x={at.x - at.opening} y={at.base} width={2 * at.opening} height={SCENE.mouth - at.base} {...fill} />
      )}
      {pours && (
        <rect
          x={at.x - 0.8 * at.opening}
          y={SCENE.mouth}
          width={1.6 * at.opening}
          height={SCENE.foot - SCENE.mouth}
          {...fill}
        />
      )}
      {bubbles.map(({ n, y }) => (
        <circle
          key={n}
          cx={at.x + (n % 2 ? 0.12 : -0.12) * (at.half - ball)}
          cy={y}
          r={ball}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
      <Wall at={at} />
      {now === 0 && <Stopper at={at} />}
    </g>
  );
}

/** Half the air core's width at the depth `deep`, a share of the water's: as wide at the foot as the reader set it, and
 *  wider towards the surface, `∝ 1/√depth`, as a free vortex dips it. */
const coreAt = (foot: number, deep: number) => foot / Math.sqrt(Math.max(1e-6, deep));

/** The swirled bottle: the air's core from the surface to the opening, the water round it, a few dots going round. */
function Swirled({ bottle, now, shown }: { bottle: Bottle; now: number; shown: GluggingFigures }) {
  const hue = useChartHue();
  const at = drawnAt(bottle, SCENE.right);
  const water = levelM(bottle, now, true);
  const surface = at.base - water * 100 * at.scale;
  const deep = at.base - surface;
  const foot = at.opening * (bottle.core_percent / 100);
  const wall = (foot / at.half) ** 2;
  // Closer together towards the surface, where the funnel opens.
  const steps = Array.from({ length: 25 }, (_, k) => wall ** (1 - k / 24));
  const side = (sign: number) =>
    steps.map((s) => `${(at.x + sign * coreAt(foot, s)).toFixed(1)},${(surface + s * deep).toFixed(1)}`);
  const flows = now > 0 && water > 0;
  // The swirl fades as the water's speed does: with the root of its height. Its angle is that rate summed.
  const left = Math.max(0, 1 - now / shown.swirl_s);
  const turned = (shown.turns_s * shown.swirl_s * (1 - left ** 2)) / 2;
  const fill = { fill: hue(SWIRL_HUE), fillOpacity: 0.4 };
  const strip = (sign: number) => {
    const inside = at.x + sign * foot;
    const outside = at.x + sign * at.opening;
    return `${side(sign).join(" ")} ${inside},${SCENE.mouth} ${outside},${SCENE.mouth} ${outside},${at.base} ${at.x + sign * at.half},${at.base}`;
  };
  // Shut, there is no core yet; open, a dot is only drawn where there is water.
  const dots = DOTS.map((dot) => {
    const angle = dot.at + (2 * Math.PI * turned) / dot.out ** 2;
    const share = 0.1 + 0.85 * dot.deep;
    return { key: dot.deep, share, across: dot.out * (at.half - 4) * Math.cos(angle), front: Math.sin(angle) > 0 };
  }).filter(({ share, across }) => water > 0 && (now === 0 || Math.abs(across) > coreAt(foot, share) + 2));
  return (
    <g>
      {now === 0 && (
        <>
          <rect x={at.x - at.half} y={surface} width={2 * at.half} height={deep} {...fill} />
          <rect x={at.x - at.opening} y={at.base} width={2 * at.opening} height={SCENE.mouth - at.base} {...fill} />
        </>
      )}
      {flows && [-1, 1].map((sign) => <polygon key={sign} points={strip(sign)} {...fill} />)}
      {flows &&
        [-1, 1].map((sign) => (
          <polygon
            key={sign}
            points={`${at.x + sign * foot},${SCENE.mouth} ${at.x + sign * at.opening},${SCENE.mouth} ${at.x + sign * (at.opening + 9)},${SCENE.foot} ${at.x + sign * (foot + 9)},${SCENE.foot}`}
            {...fill}
          />
        ))}
      {dots.map(({ key, share, across, front }) => (
        <circle
          key={key}
          cx={at.x + across}
          cy={surface + share * deep}
          r={2.2}
          fill={hue(SWIRL_HUE)}
          fillOpacity={front ? 1 : 0.35}
        />
      ))}
      <Wall at={at} />
      {now === 0 && <Stopper at={at} />}
    </g>
  );
}

/** Both bottles upside down at the time `now`: at the left air and water in turns, at the right side by side. */
export function RaceView({ bottle, shown, now }: { bottle: Bottle; shown: GluggingFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.glugging.scene.${key}`, o);
  const left = (swirled: boolean) => {
    const water = levelM(bottle, now, swirled) / (bottle.height_cm / 100);
    if (water > 0) return s("left", { percent: formatNumber(100 * water, 0, locale) });
    return s("empty", { s: formatNumber(swirled ? shown.swirl_s : shown.glug_s, 1, locale) });
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.glugging.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Glugging bottle={bottle} now={now} shown={shown} />
      <Swirled bottle={bottle} now={now} shown={shown} />
      {[false, true].map((swirled) => (
        <g key={String(swirled)} textAnchor="middle" className="fill-current">
          <text x={swirled ? SCENE.right : SCENE.left} y={19} fontSize={14} fontWeight={600}>
            {s(swirled ? "swirled" : "glugging")}
          </text>
          <text x={swirled ? SCENE.right : SCENE.left} y={37} fontSize={13}>
            {left(swirled)}
          </text>
        </g>
      ))}
      <text x={SCENE.width / 2} y={SCENE.height - 10} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(now, 1, locale)} s`}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 196, left: 34, right: 306, top: 36, base: 158 };

/** A round step that cuts `most` into three to seven parts. */
function roundStep(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most));
  return [0.2, 0.5, 1, 2].map((k) => k * ten).find((step) => most / step <= 7) ?? 5 * ten;
}

const ticksTo = (most: number) => {
  const step = roundStep(most);
  return Array.from({ length: Math.floor(most / step + 1e-9) + 1 }, (_, k) => k * step);
};

/** The two axes with their figures; `y` names the vertical one, above it, and `x` the other, below its right end. */
function Axes({ x, y, across, up }: { x: string; y: string; across: [number, string][]; up: [number, string][] }) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {across.map(([at, word]) => (
        <text key={word} x={at} y={CHART.base + 13} textAnchor="middle">
          {word}
        </text>
      ))}
      {up.map(([at, word]) => (
        <text key={word} x={CHART.left - 8} y={at + 3} textAnchor="end">
          {word}
        </text>
      ))}
      <text x={4} y={12}>
        {y}
      </text>
      <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
        {x}
      </text>
    </g>
  );
}

/** The water left over the time, glugging a straight line, swirled a curve that flattens, and where both are now. */
export function LevelChart({ bottle, shown, now }: { bottle: Bottle; shown: GluggingFigures; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.glugging.chart.${key}`);
  const most = Math.max(shown.glug_s, shown.swirl_s);
  const x = (time: number) => CHART.left + (time / most) * (CHART.right - CHART.left);
  const y = (time: number, swirled: boolean) =>
    CHART.base - (levelM(bottle, time, swirled) / (bottle.height_cm / 100)) * (CHART.base - CHART.top);
  const digits = roundStep(most) < 1 ? 1 : 0;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glugging.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={c("time")}
        y={c("water")}
        across={ticksTo(most).map((time) => [x(time), formatNumber(time, digits, locale)])}
        up={[0, 50, 100].map((p) => [CHART.base - (p / 100) * (CHART.base - CHART.top), String(p)])}
      />
      {[false, true].map((swirled) => {
        const end = swirled ? shown.swirl_s : shown.glug_s;
        const colour = hue(swirled ? SWIRL_HUE : WATER_HUE);
        const points = Array.from({ length: 41 }, (_, k) => (k / 40) * end)
          .map((time) => `${x(time).toFixed(1)},${y(time, swirled).toFixed(1)}`)
          .join(" ");
        const from = swirled ? 178 : 40;
        return (
          <g key={String(swirled)}>
            <polyline
              points={points}
              fill="none"
              stroke={colour}
              strokeWidth={2}
              strokeDasharray={swirled ? "6 3" : undefined}
            />
            <circle cx={x(Math.min(now, end))} cy={y(Math.min(now, end), swirled)} r={4.5} fill={colour} />
            <line
              x1={from}
              y1={24}
              x2={from + 18}
              y2={24}
              stroke={colour}
              strokeWidth={2}
              strokeDasharray={swirled ? "6 3" : undefined}
            />
            <text x={from + 23} y={27} fontSize={9} className="fill-current">
              {t(`experiments.glugging.scene.${swirled ? "swirled" : "glugging"}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart reaches this many times the glugging bottle's time. */
const CORE_MOST = 1.5;

/** How long the swirled bottle takes over the width of its air core, and the glugging one's time as a line. */
export function CoreChart({ bottle }: { bottle: Bottle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.glugging.chart.${key}`, o);
  const { glug_s: glugging, swirl_s: here } = useMemo(() => figures(bottle), [bottle]);
  const most = CORE_MOST * glugging;
  const curve = useMemo(
    () =>
      Array.from({ length: CORE_PERCENT[1] - CORE_PERCENT[0] + 1 }, (_, k) => CORE_PERCENT[0] + k)
        .map((core): [number, number] => [core, figures({ ...bottle, core_percent: core }).swirl_s])
        .filter(([, time]) => time <= most),
    [bottle, most],
  );
  const x = (core: number) => CHART.left + (core / 100) * (CHART.right - CHART.left);
  const y = (time: number) => CHART.base - (time / most) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glugging.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        x={c("core")}
        y={c("empty")}
        across={[0, 20, 40, 60, 80, 100].map((core) => [x(core), String(core)])}
        up={ticksTo(most).map((time) => [y(time), formatNumber(time, 0, locale)])}
      />
      <line
        x1={CHART.left}
        y1={y(glugging)}
        x2={CHART.right}
        y2={y(glugging)}
        stroke={hue(WATER_HUE)}
        strokeWidth={2}
      />
      <text x={x(45)} y={y(glugging) - 5} fontSize={9} textAnchor="middle" className="fill-current">
        {c("glugging_line", { s: formatNumber(glugging, 1, locale) })}
      </text>
      <polyline
        points={curve.map(([core, time]) => `${x(core).toFixed(1)},${y(time).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(SWIRL_HUE)}
        strokeWidth={2}
        strokeDasharray="6 3"
      />
      {here <= most && <circle cx={x(bottle.core_percent)} cy={y(here)} r={4.5} fill={hue(SWIRL_HUE)} />}
    </svg>
  );
}
