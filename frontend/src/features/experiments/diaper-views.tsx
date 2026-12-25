/**
 * The drawings of the gel's page: `GlassView`, `NetView`, `TrickView`.
 *
 * Apart from `diaper-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `diaper-sections.tsx` the text below it. Every number drawn is the port's (`simulate/diaper.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  course,
  GELS,
  SALT_G_L,
  uptake,
  WEIGHED_G_L,
  type Gel,
  type Glass,
  type GlassFigures,
} from "./simulate/diaper";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const GEL_HUE = 0;
const SALT_HUE = 4;
const FIXED_HUE = 5;
const GEL_HUES: Record<Gel, number> = { loose: 0, medium: 1, tight: 4 };

/** The glass in its own units: its middle, about which it turns, its inside, and millilitres to a unit of height. */
const SCENE = { width: 560, height: 330, x: 280, y: 118, wide: 104, tall: 172, mlTall: 1.95 } as const;
/** The bowl under it, and how much of the turn is over when the water starts and has done running out. */
const BOWL = { x: 160, y: 246, wide: 240, deep: 58, ml: 330 } as const;
const POUR = { from: 0.3, to: 1 } as const;

const share = (turn: number) => Math.min(1, Math.max(0, (turn - POUR.from) / (POUR.to - POUR.from)));

/** A coloured square with two lines of words beside it. */
function Tag({ x, hue, name, value }: { x: number; hue: string; name: string; value: string }) {
  return (
    <g>
      <rect x={x} y={92} width={12} height={12} fill={hue} opacity={0.7} />
      <text x={x + 19} y={103} fontSize={15} className="fill-current">
        {name}
      </text>
      <text x={x + 19} y={124} fontSize={17} fontWeight={600} className="fill-current">
        {value}
      </text>
    </g>
  );
}

/**
 * The glass, `turn` of the way over (0 upright to 1 on its head), with the gel at its bottom, the water the gel does not
 * hold above it, and the bowl that catches this once the glass is turned.
 */
export function GlassView({ now, turn }: { now: GlassFigures; turn: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, wide, tall, mlTall } = SCENE;
  const [left, bottom] = [x - wide / 2, y + tall / 2];
  const poured = now.free_ml * share(turn);
  // The dry powder's own room, under a hundredth of a litre, is drawn with the water it holds.
  const gel = now.held_ml / mlTall;
  const water = (now.free_ml - poured) / mlTall;
  const caught = (poured / BOWL.ml) * BOWL.deep;
  const falling = share(turn) > 0 && turn < 1 && now.free_ml > 1;
  const ml = (value: number) => `${formatNumber(value, 0, locale)} mL`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.diaper.view_glass")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {falling && (
        <rect
          x={x - 7}
          y={y + tall / 2 - 20}
          width={14}
          height={BOWL.y + BOWL.deep - y - tall / 2 + 18}
          fill={hue(WATER_HUE)}
          opacity={0.45}
        />
      )}
      <g transform={`rotate(${(180 * turn).toFixed(2)} ${x} ${y})`}>
        <rect x={left} y={bottom - gel} width={wide} height={gel} fill={hue(GEL_HUE)} opacity={0.5} />
        <rect x={left} y={bottom - gel - water} width={wide} height={water} fill={hue(WATER_HUE)} opacity={0.4} />
        <polyline
          points={`${left},${y - tall / 2} ${left},${bottom} ${left + wide},${bottom} ${left + wide},${y - tall / 2}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </g>
      <rect
        x={BOWL.x}
        y={BOWL.y + BOWL.deep - caught}
        width={BOWL.wide}
        height={caught}
        fill={hue(WATER_HUE)}
        opacity={0.4}
      />
      <polyline
        points={[
          [BOWL.x, BOWL.y],
          [BOWL.x, BOWL.y + BOWL.deep],
          [BOWL.x + BOWL.wide, BOWL.y + BOWL.deep],
          [BOWL.x + BOWL.wide, BOWL.y],
        ].join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <Tag x={14} hue={hue(GEL_HUE)} name={t("experiments.diaper.scene.gel")} value={ml(now.held_ml)} />
      <Tag x={410} hue={hue(WATER_HUE)} name={t("experiments.diaper.scene.free")} value={ml(now.free_ml)} />
    </svg>
  );
}

/** The piece of net: its drawing, the net's middle, meshes a side, and a mesh's width for each dry width. */
const NET = { width: 320, height: 254, tall: 204, x: 160, y: 102, meshes: 3, cell: 7.8 } as const;
/** Pairs of salt ions drawn at the saltiest, spread evenly by the plastic number's sequence. */
const SALT_SPOTS = Array.from({ length: 70 }, (_, k) => [
  12 + 296 * ((0.5 + 0.7548776662 * (k + 1)) % 1),
  12 + 180 * ((0.5 + 0.569840291 * (k + 1)) % 1),
]);

function Ion({ x, y, colour, sign }: { x: number; y: number; colour: string; sign: "+" | "−" }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4} fill={colour} />
      <line x1={x - 2} y1={y} x2={x + 2} y2={y} stroke="#ffffff" strokeWidth={1.1} />
      {sign === "+" && <line x1={x} y1={y - 2} x2={x} y2={y + 2} stroke="#ffffff" strokeWidth={1.1} />}
    </g>
  );
}

/**
 * A piece of the gel's net, wider the more it has swollen: on each knot a charge that cannot leave, beside it the sodium
 * that keeps it company, and table salt inside and outside as dense as the figures say. The counts are a picture only.
 */
export function NetView({ glass, now }: { glass: Glass; now: GlassFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const cell = NET.cell * Math.cbrt(now.swollen);
  const half = (NET.meshes * cell) / 2;
  const lines = Array.from({ length: NET.meshes + 1 }, (_, k) => k * cell - half);
  const salt = SALT_SPOTS.filter(([x, y], k) => {
    const within = Math.abs(x - NET.x) < half + 6 && Math.abs(y - NET.y) < half + 6;
    if (!within && now.all_held) return false;
    return (k + 0.5) / SALT_SPOTS.length < (within ? now.inside_g_l : now.outside_g_l) / SALT_G_L[1];
  });
  const legend = [
    ["fixed", FIXED_HUE, "−"],
    ["sodium", GEL_HUE, "+"],
    ["salt", SALT_HUE, null],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${NET.width} ${NET.height}`}
      role="img"
      aria-label={t("experiments.diaper.view_net")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {!now.all_held && <rect x={0} y={0} width={NET.width} height={NET.tall} fill={hue(WATER_HUE)} opacity={0.12} />}
      <rect x={NET.x - half} y={NET.y - half} width={2 * half} height={2 * half} fill={hue(WATER_HUE)} opacity={0.14} />
      {lines.map((at) => (
        <g key={at} stroke="currentColor" strokeWidth={1.5}>
          <line x1={NET.x - half} y1={NET.y + at} x2={NET.x + half} y2={NET.y + at} />
          <line x1={NET.x + at} y1={NET.y - half} x2={NET.x + at} y2={NET.y + half} />
        </g>
      ))}
      {glass.salt_g_l > 0 &&
        salt.map(([x, y]) => (
          <g key={x}>
            <circle cx={x - 2} cy={y} r={2} fill={hue(SALT_HUE)} />
            <circle cx={x + 2} cy={y} r={2} fill={hue(SALT_HUE)} opacity={0.55} />
          </g>
        ))}
      {lines.flatMap((down) =>
        lines.map((across) => (
          <Ion key={`${down},${across}`} x={NET.x + across} y={NET.y + down} colour={hue(FIXED_HUE)} sign="−" />
        )),
      )}
      {lines.flatMap((down, i) =>
        lines.map((across, k) => (
          <Ion
            key={`${down},${across}`}
            // Beside its knot and always inside the net: the last row's and column's look back.
            x={NET.x + across + (k < NET.meshes ? 0.42 : -0.24) * cell}
            y={NET.y + down + (i < NET.meshes ? 0.45 : -0.24) * cell}
            colour={hue(GEL_HUE)}
            sign="+"
          />
        )),
      )}
      {legend.map(([key, colour, sign], k) => (
        <g key={key}>
          {sign ? (
            <Ion x={16} y={NET.tall + 11 + 15 * k} colour={hue(colour)} sign={sign} />
          ) : (
            <circle cx={16} cy={NET.tall + 11 + 15 * k} r={2.5} fill={hue(colour)} />
          )}
          <text x={27} y={NET.tall + 14.5 + 15 * k} fontSize={10.5} className="fill-current">
            {t(`experiments.diaper.net.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 320, height: 226, left: 34, right: 308, top: 20, base: 176, least: 5, most: 500 } as const;
const GEL_KEYS: Gel[] = ["loose", "medium", "tight"];
/** Where the paper swelled its gels besides its two weighings, g/L; there its fitted line is drawn as open dots. */
const MEASURED_AT = [1, 3, 35] as const;

const chartX = (salt: number) => CHART.left + (salt / SALT_G_L[1]) * (CHART.right - CHART.left);
const chartY = (q: number) =>
  CHART.base - (Math.log(q / CHART.least) / Math.log(CHART.most / CHART.least)) * (CHART.base - CHART.top);

/** What a gram of each gel takes up over the salt in the water: the model's lines, the measurements' dots, the visitor's glass. */
export function TrickView({ glass, now }: { glass: Glass | null; now: GlassFigures | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Closer together near naught, where the lines fall steeply.
  const salts = Array.from({ length: 41 }, (_, k) => SALT_G_L[1] * (k / 40) ** 2);
  const curve = (gel: Gel) =>
    salts.map((salt) => `${chartX(salt).toFixed(1)},${chartY(uptake(gel, salt)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.diaper.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.diaper.trick.up")}
      </text>
      <line x1={CHART.left} y1={CHART.top - 4} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {[5, 10, 50, 100, 500].map((q) => (
        <g key={q}>
          <line x1={CHART.left - 4} y1={chartY(q)} x2={CHART.left} y2={chartY(q)} stroke="currentColor" />
          <text x={CHART.left - 7} y={chartY(q) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(q, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 9, 18, 27, 36].map((salt) => (
        <text key={salt} x={chartX(salt)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(salt, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.diaper.trick.along")}
      </text>
      {GEL_KEYS.map((gel, k) => (
        <g key={gel}>
          <polyline points={curve(gel)} fill="none" stroke={hue(GEL_HUES[gel])} strokeWidth={2} />
          {[
            [0, GELS[gel].pure],
            [WEIGHED_G_L, GELS[gel].salted],
          ].map(([salt, q]) => (
            <circle key={salt} cx={chartX(salt)} cy={chartY(q)} r={3} fill={hue(GEL_HUES[gel])} />
          ))}
          {MEASURED_AT.map((salt) => (
            <circle
              key={salt}
              cx={chartX(salt)}
              cy={chartY(course(gel, salt))}
              r={3}
              fill="var(--bg-surface-2)"
              stroke={hue(GEL_HUES[gel])}
              strokeWidth={1.5}
            />
          ))}
          <rect x={CHART.left + 90 * k} y={CHART.height - 15} width={8} height={8} fill={hue(GEL_HUES[gel])} />
          <text x={CHART.left + 90 * k + 12} y={CHART.height - 7.5} fontSize={9} className="fill-current">
            {t(`experiments.diaper.gels.${gel}`)}
          </text>
        </g>
      ))}
      {glass && now && (
        <path
          d={`M${chartX(glass.salt_g_l)} ${chartY(now.per_gram) - 6}l6 6l-6 6l-6 -6z`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
    </svg>
  );
}
