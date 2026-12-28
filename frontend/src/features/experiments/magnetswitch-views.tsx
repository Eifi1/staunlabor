/**
 * The drawings of the switchable magnet's page: `SwitchView`, `PullChart` and `MomentChart`.
 *
 * Apart from `magnetswitch-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `magnetswitch-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/magnetswitch.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type MagnetswitchFigures, type Setup } from "./simulate/magnetswitch";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The north halves red (as the ring magnets' and the compass needles'), the south halves in the ink. */
const NORTH_HUE = 4;
const FLUX_HUE = 0;
const LOAD_HUE = 2;

/** The scene in its own units: the body cut open at the left, 4 to a millimetre, the two magnets from above at the right. */
const SCENE = { width: 360, height: 276, floor: 262 } as const;
const BODY = { left: 36, right: 180, top: 46, foot: 150, bore: 68, end: 148, mid: 108 } as const;
/** One magnet's height; where the upper and the lower one start. */
const MAGNET = { high: 40, upper: 58, lower: 98 } as const;
const PLATE = { left: 24, right: 192, high: 18 } as const;
const BOX = { wide: 64, high: 32, rope: 8 } as const;
const ABOVE = { cx: 282, r: 26, half: 47, slit: 5, upper: 84, lower: 208 } as const;
/** How many lines one magnet's whole flux is drawn as, at which depths in it, and how far each stands from the magnet in the shoe. */
const LINES = 4;
const ROWS = [4, 9, 31, 36] as const;
const inShoe = (k: number) => 4 + 3.4 * k;

/** A rounded-off flux line from shoe to shoe and back: `y` where it leaves the magnet, `turn` where it goes across again. */
const loop = (k: number, y: number, turn: number) =>
  `M${BODY.bore},${y} H${BODY.end + inShoe(k)} V${turn} H${BODY.bore - inShoe(k)} V${y} H${BODY.bore}`;

/** The two magnets' flux as lines: those that go round inside, and those that go through the plate (its top at `plate`). */
function FluxLines({ shown, plate }: { shown: MagnetswitchFigures; plate: number | null }) {
  const hue = useChartHue();
  const back = shown.turned_wb < 0;
  const inside = back ? Math.round((-LINES * shown.turned_wb) / shown.source_wb) : 0;
  const most = back ? LINES - inside : 2 * LINES;
  const through = plate === null ? 0 : Math.min(most, Math.round((LINES * shown.plate_wb) / shown.source_wb));
  // From the lower magnet's foot up, then the upper one's: the lines lie in one another and never cross.
  const start = (k: number) =>
    k < LINES ? MAGNET.lower + ROWS[LINES - 1 - k] : MAGNET.upper + ROWS[2 * LINES - 1 - k];
  return (
    <g fill="none" stroke={hue(FLUX_HUE)} strokeWidth={1.8} strokeLinejoin="round">
      {Array.from({ length: inside }, (_, k) => (
        <path
          key={`in-${k}`}
          data-testid="inside"
          d={loop(k, MAGNET.lower + ROWS[k], MAGNET.upper + ROWS[LINES - 1 - k])}
        />
      ))}
      {Array.from({ length: through }, (_, k) => (
        <path key={`out-${k}`} data-testid="through" d={loop(k, start(k), (plate ?? 0) + 3 + 1.6 * k)} />
      ))}
    </g>
  );
}

/** A magnet from the side: its north half, red, from `from` to `to`; a letter where a half is wide enough for one. */
function SideMagnet({ top, from, to }: { top: number; from: number; to: number }) {
  const hue = useChartHue();
  const parts = [
    { pole: "S", left: BODY.bore, right: from },
    { pole: "N", left: from, right: to },
    { pole: "S", left: to, right: BODY.end },
  ].filter(({ left, right }) => right - left > 0.01);
  return (
    <g>
      {parts.map(({ pole, left, right }) => (
        <rect
          key={left}
          x={left}
          y={top}
          width={right - left}
          height={MAGNET.high}
          fill={pole === "N" ? hue(NORTH_HUE) : "currentColor"}
          fillOpacity={pole === "N" ? 0.75 : 0.35}
        />
      ))}
      <rect x={BODY.bore} y={top} width={BODY.end - BODY.bore} height={MAGNET.high} fill="none" stroke="currentColor" />
      {parts
        .filter(({ left, right }) => right - left > 16)
        .map(({ pole, left, right }) => (
          <text
            key={left}
            x={(left + right) / 2}
            y={top + 25}
            fontSize={13}
            fontWeight={700}
            textAnchor="middle"
            fill="var(--text-primary)"
          >
            {pole}
          </text>
        ))}
    </g>
  );
}

/** A magnet from above between its two shoes, turned by `angle` degrees, its north to the right at naught. */
function FromAbove({ cy, angle, label }: { cy: number; angle: number; label: string }) {
  const hue = useChartHue();
  const { cx, r, half, slit } = ABOVE;
  const shoe = (side: 1 | -1) =>
    `M${cx + side * slit},${cy - half} H${cx + side * half} V${cy + half} H${cx + side * slit} Z`;
  const turn = (angle * Math.PI) / 180;
  const letter = (side: 1 | -1) => ({
    x: cx + side * 14 * Math.cos(turn),
    y: cy + side * 14 * Math.sin(turn) + 4.5,
  });
  return (
    <g>
      <text x={cx} y={cy - half - 8} fontSize={13} textAnchor="middle" fill="var(--text-primary)">
        {label}
      </text>
      <path d={`${shoe(1)} ${shoe(-1)}`} fill="currentColor" fillOpacity={0.15} stroke="currentColor" />
      <circle cx={cx} cy={cy} r={r + 1.5} fill="var(--bg-surface-2)" />
      <g transform={`rotate(${angle} ${cx} ${cy})`}>
        <path d={`M${cx},${cy - r} A${r},${r} 0 0 1 ${cx},${cy + r} Z`} fill={hue(NORTH_HUE)} fillOpacity={0.75} />
        <path d={`M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r} Z`} fill="currentColor" fillOpacity={0.35} />
      </g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" />
      <g fontSize={13} fontWeight={700} textAnchor="middle" fill="var(--text-primary)">
        <text {...letter(1)}>N</text>
        <text {...letter(-1)}>S</text>
      </g>
    </g>
  );
}

/** The iron body with its knob: two shoes, the lid and the floor between them of a metal that is no way for the flux. */
function Body() {
  const { left, right, top, foot, bore, end, mid } = BODY;
  return (
    <g stroke="currentColor">
      <path
        d={`M${left},${top} H${bore} V${foot} H${left} Z M${end},${top} H${right} V${foot} H${end} Z`}
        fill="currentColor"
        fillOpacity={0.15}
      />
      <path d={`M${bore},${top} H${end} M${bore},${foot} H${end}`} strokeDasharray="3 3" />
      <rect x={mid - 4} y={34} width={8} height={24} fill="currentColor" fillOpacity={0.5} />
      <rect x={mid - 30} y={22} width={60} height={14} rx={4} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** The device cut open, holding its plate or not, and beside it its two magnets from above. */
export function SwitchView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.magnetswitch.scene.${key}`, values);
  // The turned magnet's red half as one sees it from the front: the edge between the halves comes round with the angle.
  const edge = ((BODY.end - BODY.bore) / 2) * Math.sin((setup.angle_deg * Math.PI) / 180);
  const north =
    setup.angle_deg <= 90 ? { from: BODY.mid - edge, to: BODY.end } : { from: BODY.bore, to: BODY.mid + edge };
  // Drawn wider than it is: 2 to 10 units for 0.05 to 3 mm.
  const held = BODY.foot + 2 + (8 * setup.gap_mm) / 3;
  const plate = shown.holds ? held : SCENE.floor - BOX.high - BOX.rope - PLATE.high;
  const box = plate + PLATE.high + BOX.rope;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.magnetswitch.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Body />
      <SideMagnet top={MAGNET.upper} {...north} />
      <SideMagnet top={MAGNET.lower} from={BODY.mid} to={BODY.end} />
      <path d={`M12,${SCENE.floor} H204`} stroke="currentColor" strokeWidth={2} />
      <g data-testid="plate" data-held={shown.holds} stroke="currentColor">
        <rect
          x={PLATE.left}
          y={plate}
          width={PLATE.right - PLATE.left}
          height={PLATE.high}
          fill="currentColor"
          fillOpacity={0.3}
        />
        <path d={`M${BODY.mid},${plate + PLATE.high} v${BOX.rope}`} strokeWidth={2} />
        <rect
          x={BODY.mid - BOX.wide / 2}
          y={box}
          width={BOX.wide}
          height={BOX.high}
          rx={3}
          fill="var(--bg-surface-2)"
        />
      </g>
      <FluxLines shown={shown} plate={shown.holds ? plate : null} />
      <text
        x={BODY.mid}
        y={box + 21}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        fill="var(--text-primary)"
      >{`${formatNumber(setup.load_kg, 0, locale)}${NBSP}kg`}</text>
      <FromAbove
        cy={ABOVE.upper}
        angle={setup.angle_deg}
        label={s("upper", { angle: formatNumber(setup.angle_deg, 0, locale) })}
      />
      <FromAbove cy={ABOVE.lower} angle={0} label={s("lower")} />
    </svg>
  );
}

/** A chart over the knob's angle: its legend stands in two lines above the frame. */
const CHART = { width: 360, height: 262, left: 58, right: 344, top: 54, base: 212 } as const;
const TURNS = [0, 45, 90, 135, 180] as const;
/** The curves are drawn through a point every two degrees. */
const STEPS = 90;

const along = (degrees: number) => CHART.left + (degrees / 180) * (CHART.right - CHART.left);
const up = (share: number) => CHART.base - share * (CHART.base - CHART.top);

interface Curve {
  name: string;
  colour: string;
  dash?: string;
  /** Its height at an angle, as a share of the frame's. */
  at: (degrees: number) => number;
  /** Whether it carries the dot of the knob as it stands. */
  dot: boolean;
}

function AngleChart({
  label,
  curves,
  ticks,
  angle,
}: {
  label: string;
  curves: readonly Curve[];
  ticks: readonly { share: number; text: string }[];
  angle: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {curves.map(({ name, colour, dash }, k) => (
          <g key={name}>
            <path d={`M14,${16 + 19 * k} h26`} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
            <text x={48} y={20 + 19 * k}>
              {name}
            </text>
          </g>
        ))}
        {ticks.map(({ share, text }) => (
          <g key={share}>
            <path d={`M${CHART.left},${up(share)} H${CHART.right}`} stroke="currentColor" strokeOpacity={0.2} />
            <text x={CHART.left - 6} y={up(share) + 4} fontSize={12} textAnchor="end">
              {text}
            </text>
          </g>
        ))}
        {TURNS.map((degrees) => (
          <text key={degrees} x={along(degrees)} y={CHART.base + 18} fontSize={12} textAnchor="middle">
            {`${degrees}°`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 39} textAnchor="middle">
          {t("experiments.magnetswitch.chart.along")}
        </text>
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {curves.map(({ name, colour, dash, at, dot }) => (
        <g key={name}>
          <path
            d={Array.from({ length: STEPS + 1 }, (_, k) => {
              const degrees = (180 * k) / STEPS;
              return `${k ? "L" : "M"}${along(degrees).toFixed(1)},${up(at(degrees)).toFixed(1)}`;
            }).join("")}
            fill="none"
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          {dot && <circle cx={along(angle)} cy={up(at(angle))} r={5} fill={colour} stroke="var(--text-primary)" />}
        </g>
      ))}
    </svg>
  );
}

/** The pull over the angle, as a share of the pull fully on, with the load where it is no heavier than that. */
export function PullChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { weight_n, most_pull_n } = figures(setup);
  const load = weight_n / most_pull_n;
  const pull: Curve = {
    name: t("experiments.magnetswitch.chart.pull"),
    colour: hue(FLUX_HUE),
    at: (angle_deg) => figures({ ...setup, angle_deg }).pull_n / most_pull_n,
    dot: true,
  };
  const weight: Curve = {
    name: t("experiments.magnetswitch.chart.load"),
    colour: hue(LOAD_HUE),
    dash: "6 4",
    at: () => load,
    dot: false,
  };
  return (
    <AngleChart
      label={t("experiments.magnetswitch.view_pull")}
      curves={load <= 1 ? [pull, weight] : [pull]}
      ticks={[0, 0.25, 0.5, 0.75, 1].map((share) => ({
        share,
        text: `${formatNumber(100 * share, 0, locale)}${NBSP}%`,
      }))}
      angle={setup.angle_deg}
    />
  );
}

/** How hard the knob pushes back, on the plate and in the air. */
export function MomentChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { air_peak_nm } = figures(setup);
  const at = (degrees: number) => figures({ ...setup, angle_deg: degrees });
  const digits = air_peak_nm < 0.1 ? 3 : 2;
  return (
    <AngleChart
      label={t("experiments.magnetswitch.view_moment")}
      curves={[
        {
          name: t("experiments.magnetswitch.chart.air"),
          colour: hue(LOAD_HUE),
          dash: "6 4",
          at: (degrees) => at(degrees).air_moment_nm / air_peak_nm,
          dot: true,
        },
        {
          name: t("experiments.magnetswitch.chart.plate"),
          colour: hue(FLUX_HUE),
          at: (degrees) => at(degrees).moment_nm / air_peak_nm,
          dot: true,
        },
      ]}
      ticks={[0, 0.5, 1].map((share) => ({
        share,
        text: formatNumber(share * air_peak_nm, share ? digits : 0, locale),
      }))}
      angle={setup.angle_deg}
    />
  );
}
