/**
 * The drawings of the page of the shot that came back: `SceneView`, `ScreenView`,
 * `CountsChart`, `HillView`.
 *
 * Apart from `goldfoil-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `goldfoil-sections.tsx` the
 * text below it, and this file the drawings. Every path, angle and height drawn is the
 * port's (`simulate/goldfoil.ts`), to scale in femtometres.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BACK_DEG,
  COUNTED_DEG,
  ELEMENTS,
  law,
  MEASURED,
  measuredScale,
  potentialMev,
  type GoldfoilFigures,
  type Shot,
  type Track,
} from "./simulate/goldfoil";
import { STAGE, VIEW_FRAME } from "./stage";

const ALPHA_HUE = 0;
const CHARGE_HUE = 1;
const BACK_HUE = 4;

/** The scene in its own units: 1.6 to a femtometre, the nucleus in the middle. */
const SCENE = { width: 560, height: 340, cx: 290, cy: 165, perFm: 1.6 };
/** The scale's length, fm. */
const RULE_FM = 50;

const sceneX = (x: number) => SCENE.cx + SCENE.perFm * x;
const sceneY = (y: number) => SCENE.cy - SCENE.perFm * y;

/** Whether a place of a path lies in the scene, or a little beyond its edge. */
const inScene = ([x, y]: Track["points"][number]) =>
  Math.abs(sceneX(x) - SCENE.width / 2) < SCENE.width / 2 + 20 &&
  Math.abs(sceneY(y) - SCENE.height / 2) < SCENE.height / 2 + 20;

/** A path's part in the scene, up to `share` of the way through it. */
function shown(track: Track, share: number): Track["points"] {
  const seen = track.points.filter(inScene);
  return seen.slice(0, Math.max(1, Math.round(share * seen.length)));
}

/** A path as a line, every sixth of its steps. */
function line(points: Track["points"]): string {
  return points
    .filter((_, i) => i % 6 === 0 || i === points.length - 1)
    .map(([x, y]) => `${sceneX(x).toFixed(1)},${sceneY(y).toFixed(1)}`)
    .join(" ");
}

/** The ball the positive charge fills, its name beside it; the whole atom fills the scene. */
function ChargeBall({ shot, radius }: { shot: Shot; radius: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = radius * SCENE.perFm;
  const whole = shot.charge === "atom";
  const label = whole
    ? t("experiments.goldfoil.scene.whole")
    : `${t(`experiments.goldfoil.scene.${shot.charge}`)}, ${formatNumber(radius, 1, locale)} fm`;
  return (
    <>
      {whole ? (
        <rect width={SCENE.width} height={SCENE.height} fill={hue(CHARGE_HUE)} fillOpacity={0.14} />
      ) : (
        <circle
          cx={SCENE.cx}
          cy={SCENE.cy}
          r={r}
          fill={hue(CHARGE_HUE)}
          fillOpacity={shot.charge === "nucleus" ? 0.95 : 0.25}
          stroke={hue(CHARGE_HUE)}
        />
      )}
      <text x={SCENE.width - 10} y={SCENE.height - 12} textAnchor="end" fontSize={17} className="fill-current">
        {label}
      </text>
    </>
  );
}

/**
 * Round one nucleus: alphas come from the left, thin lines for a fan of aims, thick for the
 * reader's, up to where it is by now; dashed, the way it would fly with nothing there.
 */
export function SceneView({
  shot,
  radius,
  track,
  fan,
  share,
}: {
  shot: Shot;
  radius: number;
  track: Track;
  fan: readonly Track[];
  /** How far through the scene the alpha is, 0 to 1. */
  share: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const flown = shown(track, share);
  const [x, y] = flown[flown.length - 1];
  const aim = sceneY(shot.aim_fm);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.goldfoil.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChargeBall shot={shot} radius={radius} />
      {fan.map((path, i) => (
        <polyline
          key={i}
          points={line(shown(path, 1))}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeWidth={1}
        />
      ))}
      <line
        x1={0}
        y1={aim}
        x2={SCENE.width}
        y2={aim}
        stroke={hue(ALPHA_HUE)}
        strokeOpacity={0.6}
        strokeDasharray="5 5"
      />
      <polyline points={line(flown)} fill="none" stroke={hue(ALPHA_HUE)} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={sceneX(x)} cy={sceneY(y)} r={5} fill={hue(ALPHA_HUE)} stroke="currentColor" />
      <text x={10} y={24} fontSize={17} className="fill-current">
        {`${t("experiments.goldfoil.scene.alphas")} →`}
      </text>
      <line
        x1={12}
        y1={SCENE.height - 30}
        x2={12 + RULE_FM * SCENE.perFm}
        y2={SCENE.height - 30}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={12} y={SCENE.height - 9} fontSize={17} className="fill-current">
        {`${RULE_FM} fm`}
      </text>
    </svg>
  );
}

/** The ring of screen round the leaf in its own units. */
const RING = { width: 320, height: 236, cx: 160, cy: 118, r: 84 };
/** The most dots drawn: beyond, the last ones. */
const MOST_DOTS = 3000;

/**
 * The leaf from the side with a screen all round it: a dot for every shot turned by 10° and
 * more, larger for those that came back; the beam goes in at the left and, nearly whole, out
 * at the right.
 */
export function ScreenView({ shots, turned }: { shots: number; turned: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, cy, r } = RING;
  const n = (v: number) => formatNumber(v, 0, locale);
  const back = turned.filter((a) => Math.abs(a) >= BACK_DEG).length;
  const edge = (COUNTED_DEG * Math.PI) / 180;
  const words = (key: string, count: number) => `${t(`experiments.goldfoil.ring.${key}`)}: ${n(count)}`;
  const exit = { x: cx + r * Math.cos(edge), y: r * Math.sin(edge) };
  return (
    <svg
      viewBox={`0 0 ${RING.width} ${RING.height}`}
      role="img"
      aria-label={t("experiments.goldfoil.view_ring")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${cx},${cy - r} A${r},${r} 0 0 0 ${cx},${cy + r} Z`} fill={hue(BACK_HUE)} fillOpacity={0.1} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={9} />
      <line x1={0} y1={cy} x2={cx} y2={cy} stroke={hue(ALPHA_HUE)} strokeWidth={3} />
      {shots > 0 && (
        <path
          d={`M${cx},${cy} L${exit.x},${cy - exit.y} A${r},${r} 0 0 1 ${exit.x},${cy + exit.y} Z`}
          fill={hue(ALPHA_HUE)}
          fillOpacity={0.6}
        />
      )}
      <rect x={cx - 2} y={cy - 28} width={4} height={56} fill={hue(CHARGE_HUE)} />
      {turned.slice(-MOST_DOTS).map((angle, i) => {
        const a = (angle * Math.PI) / 180;
        const far = Math.abs(angle) >= BACK_DEG;
        const at = r + (((i * 37) % 11) - 5) * 0.75;
        return (
          <circle
            key={i}
            cx={cx + at * Math.cos(a)}
            cy={cy - at * Math.sin(a)}
            r={far ? 4 : 1.5}
            fill={hue(far ? BACK_HUE : ALPHA_HUE)}
          />
        );
      })}
      <text x={8} y={16} fontSize={11} className="fill-current">
        {words("back", back)}
      </text>
      <text x={RING.width - 8} y={16} fontSize={11} textAnchor="end" className="fill-current">
        {words("turned", turned.length - back)}
      </text>
      <text x={RING.width - 8} y={RING.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {words("straight", shots - turned.length)}
      </text>
    </svg>
  );
}

/** The chart of the counts: the angle to the right, powers of ten up. */
const COUNTS = { width: 320, height: 200, left: 34, right: 310, base: 172, top: 14, low: 1, high: 6 };

const countX = (angle: number) => COUNTS.left + (angle / 180) * (COUNTS.right - COUNTS.left);
const countY = (count: number) =>
  COUNTS.base - ((Math.log10(count) - COUNTS.low) / (COUNTS.high - COUNTS.low)) * (COUNTS.base - COUNTS.top);

/** Geiger and Marsden's counts of 1913 for gold and silver over the angle, and Rutherford's
 *  law fitted to each, on a scale of powers of ten. */
export function CountsChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const metals = [
    { key: "gold", column: 2, hue: CHARGE_HUE },
    { key: "silver", column: 1, hue: ALPHA_HUE },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${COUNTS.width} ${COUNTS.height}`}
      role="img"
      aria-label={t("experiments.goldfoil.view_counts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={COUNTS.left} y1={COUNTS.base} x2={COUNTS.right} y2={COUNTS.base} stroke="currentColor" />
      <line x1={COUNTS.left} y1={COUNTS.top} x2={COUNTS.left} y2={COUNTS.base} stroke="currentColor" />
      {[1, 2, 3, 4, 5, 6].map((power) => (
        <text
          key={power}
          x={COUNTS.left - 4}
          y={countY(10 ** power) + 3}
          fontSize={9}
          textAnchor="end"
          className="fill-current"
        >
          10
          <tspan dy={-4} fontSize={7}>
            {power}
          </tspan>
        </text>
      ))}
      {[0, 45, 90, 135, 180].map((angle) => (
        <text
          key={angle}
          x={countX(angle)}
          y={COUNTS.base + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {angle}°
        </text>
      ))}
      {metals.map(({ key, column, hue: colour }, i) => {
        const scale = measuredScale(column);
        const curve = Array.from({ length: 85 }, (_, k) => 12 + 2 * k)
          .map((angle) => `${countX(angle).toFixed(1)},${countY(scale * law(angle)).toFixed(1)}`)
          .join(" ");
        return (
          <g key={key}>
            <polyline points={curve} fill="none" stroke={hue(colour)} strokeWidth={1.5} />
            {MEASURED.map((row) => (
              <circle key={row[0]} cx={countX(row[0])} cy={countY(row[column])} r={3} fill={hue(colour)} />
            ))}
            <circle cx={200} cy={24 + 14 * i} r={3} fill={hue(colour)} />
            <text x={208} y={27 + 14 * i} fontSize={10} className="fill-current">
              {t(`experiments.goldfoil.play.${key}`)}
            </text>
          </g>
        );
      })}
      <text x={COUNTS.right} y={COUNTS.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.goldfoil.counts.axis")}
      </text>
    </svg>
  );
}

/** The hill's drawing: the place to the right, fm, the energy up, MeV. */
const HILL = { width: 320, height: 200, left: 30, right: 312, base: 174, top: 14, reach: 120, high: 50 };
/** A third ball, larger than any that sends an alpha back. */
const WIDE_FM = 100;

const hillX = (x: number) => HILL.left + ((x + HILL.reach) / (2 * HILL.reach)) * (HILL.right - HILL.left);
const hillY = (mev: number) => HILL.base - (mev / HILL.high) * (HILL.base - HILL.top);

/**
 * The hill a head-on alpha has to climb, its height the energy the push costs: the charge in
 * the nucleus, in the largest ball that still turns the alpha back, and in a ball of 100 fm;
 * dashed, the energy the alpha brings.
 */
export function HillView({ shot, shown: f }: { shot: Shot; shown: GoldfoilFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const charge = ELEMENTS[shot.element].charge;
  const fm = (v: number, digits: number) => `${formatNumber(v, digits, locale)} fm`;
  const hills = [
    {
      radius: f.radius_fm,
      words: `${t("experiments.goldfoil.scene.nucleus")}, ${fm(f.radius_fm, 1)}`,
      hue: CHARGE_HUE,
    },
    { radius: f.largest_fm, words: fm(f.largest_fm, 0), hue: BACK_HUE },
    { radius: WIDE_FM, words: fm(WIDE_FM, 0), hue: 2 },
  ];
  const energy = hillY(shot.energy_mev);
  return (
    <svg
      viewBox={`0 0 ${HILL.width} ${HILL.height}`}
      role="img"
      aria-label={t("experiments.goldfoil.view_hill")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={HILL.left} y1={HILL.base} x2={HILL.right} y2={HILL.base} stroke="currentColor" />
      <line x1={HILL.left} y1={HILL.top} x2={HILL.left} y2={HILL.base} stroke="currentColor" />
      {[0, 25, 50].map((mev) => (
        <text key={mev} x={HILL.left - 4} y={hillY(mev) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {mev}
        </text>
      ))}
      {[-100, 0, 100].map((x) => (
        <text key={x} x={hillX(x)} y={HILL.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(x, 0, locale)}
        </text>
      ))}
      <line
        x1={HILL.left}
        y1={energy}
        x2={HILL.right}
        y2={energy}
        stroke={hue(ALPHA_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      {hills.map(({ radius, words, hue: colour }, i) => (
        <g key={i}>
          <polyline
            points={Array.from({ length: 241 }, (_, k) => k - HILL.reach)
              .map((x) => `${hillX(x).toFixed(1)},${hillY(potentialMev(Math.abs(x), charge, radius)).toFixed(1)}`)
              .join(" ")}
            fill="none"
            stroke={hue(colour)}
            strokeWidth={2}
          />
          <line x1={196} y1={22 + 14 * i} x2={210} y2={22 + 14 * i} stroke={hue(colour)} strokeWidth={3} />
          <text x={215} y={25 + 14 * i} fontSize={10} className="fill-current">
            {words}
          </text>
        </g>
      ))}
      <text x={HILL.left + 6} y={energy - 6} fontSize={10} className="fill-current">
        {`${formatNumber(shot.energy_mev, 1, locale)} MeV`}
      </text>
      <text x={HILL.left + 6} y={HILL.top + 6} fontSize={9} className="fill-current">
        MeV
      </text>
      <text x={HILL.right} y={HILL.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.goldfoil.hill.axis")}
      </text>
    </svg>
  );
}
