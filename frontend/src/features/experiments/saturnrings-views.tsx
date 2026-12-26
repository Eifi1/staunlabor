/**
 * The drawings of the page of Saturn's rings: `RingView`, `SightChart`, `SheetView`, `KnockChart`.
 *
 * Apart from `saturnrings-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `saturnrings-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/saturnrings.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import {
  figures,
  heightShare,
  INNER_KM,
  OUTER_KM,
  PAPER_MM,
  SATURN_KM,
  speedKmS,
  turnedDeg,
  type Kind,
  type Setup,
} from "./simulate/saturnrings";
import { STAGE, VIEW_FRAME } from "./stage";

/** The painted line and the marked piece, in one colour on every drawing. */
const MARK = "#f97316";
const radians = (deg: number) => (deg * Math.PI) / 180;

/** Space in its own pixels, dark in both themes, Saturn in its middle; `perKm` pixels a kilometre. */
const SKY = { width: 360, height: 344, cx: 180, cy: 172, perKm: 164 / OUTER_KM, ground: "#0b1020" } as const;
/** The C, B and A ring, from and to, km (NASA's fact sheet), and how bright each is drawn. */
const BANDS = [
  { from: INNER_KM, to: 91_975, opacity: 0.22 },
  { from: 91_975, to: 117_507, opacity: 0.62 },
  { from: 122_340, to: OUTER_KM, opacity: 0.45 },
] as const;
/** Saturn's half axis at the poles, km (the same): from above it looks round, from the ring's plane flattened. */
const POLE_KM = 54_364;
/** The painted line runs through so many places, and starts so far round, degrees, on the near side. */
const LINE = { points: 180, start: -35 } as const;
const GRAINS = 260;

interface Place {
  x: number;
  y: number;
  /** Behind Saturn, seen from here. */
  far: boolean;
}

/** Where a place of the ring is seen; turned against the clock, looked down on at `look` degrees. */
function seen(radiusKm: number, deg: number, look: number): Place {
  const across = radiusKm * SKY.perKm * Math.cos(radians(deg));
  const away = radiusKm * SKY.perKm * Math.sin(radians(deg));
  return { x: SKY.cx + across, y: SKY.cy - away * Math.sin(radians(look)), far: away > 0 };
}

/** Half of a band, the one behind Saturn or the one before it. */
function halfBand(from: number, to: number, look: number, far: boolean): string {
  const [inner, outer] = [from * SKY.perKm, to * SKY.perKm];
  const flat = Math.sin(radians(look));
  const [there, back] = far ? [1, 0] : [0, 1];
  return (
    `M${SKY.cx - outer},${SKY.cy} A${outer},${outer * flat} 0 0 ${there} ${SKY.cx + outer},${SKY.cy} ` +
    `H${SKY.cx + inner} A${inner},${inner * flat} 0 0 ${back} ${SKY.cx - inner},${SKY.cy} Z`
  );
}

const at = ({ x, y }: Place) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** Some pieces of the B and the A ring, spread by the golden angle, as one path of dots. */
function grains(kind: Kind, hours: number, look: number, far: boolean): string {
  let path = "";
  for (let k = 0; k < GRAINS; k++) {
    const band = BANDS[k % 3 === 0 ? 2 : 1];
    const radius = band.from + (band.to - band.from) * ((k * 0.618034) % 1);
    const place = seen(radius, k * 137.508 + turnedDeg(kind, radius, hours), look);
    if (place.far === far) path += `M${at(place)}h.01`;
  }
  return path;
}

/** The line painted across the ring, where it has got to by now: the parts behind Saturn or those before it. */
function painted(kind: Kind, hours: number, look: number, far: boolean): string {
  let path = "";
  let last: Place | null = null;
  for (let k = 0; k <= LINE.points; k++) {
    const radius = INNER_KM + ((OUTER_KM - INNER_KM) * k) / LINE.points;
    const place = seen(radius, LINE.start + turnedDeg(kind, radius, hours), look);
    if (last && place.far === far) path += `M${at(last)}L${at(place)}`;
    last = place;
  }
  return path;
}

function RingHalf({ setup, hours, far }: { setup: Setup; hours: number; far: boolean }) {
  const { kind, look_deg: look, radius_km: radius } = setup;
  const piece = seen(radius, LINE.start + turnedDeg(kind, radius, hours), look);
  return (
    <g>
      {BANDS.map(({ from, to, opacity }) => (
        <path key={from} d={halfBand(from, to, look, far)} fill="#d6b98c" fillOpacity={opacity} />
      ))}
      {look > 0 && (
        <path d={grains(kind, hours, look, far)} stroke="#fff7e6" strokeWidth={2} strokeLinecap="round" fill="none" />
      )}
      <path d={painted(kind, hours, look, far)} stroke={MARK} strokeWidth={2.5} strokeLinecap="round" fill="none" />
      {piece.far === far && (
        <circle cx={piece.x} cy={piece.y} r={5.5} fill={MARK} stroke="#ffffff" strokeWidth={2} data-testid="piece" />
      )}
    </g>
  );
}

/** Saturn and its rings from as high above the ring as one looks down on it, the distances to scale, the pieces not. */
export function RingView({ setup, hours }: { setup: Setup; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const look = radians(setup.look_deg);
  const tall = Math.hypot(POLE_KM * Math.cos(look), SATURN_KM * Math.sin(look));
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.saturnrings.view_ring")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      style={{ background: SKY.ground, color: "#e2e8f0" }}
    >
      <RingHalf setup={setup} hours={hours} far />
      <ellipse cx={SKY.cx} cy={SKY.cy} rx={SATURN_KM * SKY.perKm} ry={tall * SKY.perKm} fill="#b98f57" />
      <RingHalf setup={setup} hours={hours} far={false} />
      <text x={10} y={22} fontSize={14} fill="currentColor">
        {`t = ${formatNumber(hours, 1, locale)} h`}
      </text>
    </svg>
  );
}

const CHART = { width: 360, height: 250, left: 40, right: 350, top: 30, bottom: 202, most: 26 } as const;
const chartX = (km: number) => (CHART.left + CHART.right) / 2 + (km / 145_000) * ((CHART.right - CHART.left) / 2);
const chartY = (speed: number) =>
  (CHART.top + CHART.bottom) / 2 - (speed / CHART.most) * ((CHART.bottom - CHART.top) / 2);

/** The ring's speed in the line of sight over the place, on both sides of Saturn. */
function sightPath(kind: Kind, share: number): string {
  return [-1, 1]
    .map((side) =>
      Array.from({ length: 31 }, (_, k) => {
        const radius = INNER_KM + ((OUTER_KM - INNER_KM) * k) / 30;
        const [x, y] = [chartX(side * radius), chartY(side * share * speedKmS(kind, radius))];
        return `${k ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(""),
    )
    .join("");
}

/** Keeler's drawing: how fast every place of ball and ring comes or goes, for a slit laid across; the other kind of ring dashed. */
export function SightChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const share = Math.cos(radians(setup.look_deg));
  const other: Kind = setup.kind === "pieces" ? "disc" : "pieces";
  const w = (key: string) => t(`experiments.saturnrings.chart.${key}`);
  const ball = (side: number) => `${chartX(side * SATURN_KM)},${chartY(side * shown.ball_km_s)}`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.saturnrings.view_sight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-20, -10, 0, 10, 20].map((speed) => (
        <g key={speed}>
          <path
            d={`M${CHART.left},${chartY(speed)} H${CHART.right}`}
            stroke="currentColor"
            strokeOpacity={speed ? 0.25 : 0.7}
          />
          <text x={CHART.left - 6} y={chartY(speed) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(speed, 0, locale)}
          </text>
        </g>
      ))}
      {[-100, 0, 100].map((far) => (
        <text key={far} x={chartX(1000 * far)} y={218} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(Math.abs(far), 0, locale)}
        </text>
      ))}
      <path d={`M${ball(-1)} L${ball(1)}`} stroke="currentColor" strokeWidth={2.5} />
      <path d={sightPath(other, share)} fill="none" stroke="currentColor" strokeDasharray="5 4" strokeWidth={1.5} />
      <path d={sightPath(setup.kind, share)} fill="none" stroke={MARK} strokeWidth={3} />
      {[-1, 1].map((side) => (
        <circle
          key={side}
          cx={chartX(side * setup.radius_km)}
          cy={chartY(side * shown.sight_km_s)}
          r={5}
          fill={MARK}
          stroke="#ffffff"
          strokeWidth={2}
        />
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {w("speed")}
      </text>
      <text x={CHART.right} y={CHART.height - 10} fontSize={12} textAnchor="end" className="fill-current">
        {w("place")}
      </text>
    </svg>
  );
}

/** A sheet of paper drawn 40 high; the thickest ring of the widest model is then 132 high. */
const SHEET = { width: 360, height: 216, ground: 158, perMm: 40 / PAPER_MM } as const;

/** The model's ring beside a sheet of paper, both from the edge, enlarged alike. */
export function SheetView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { model_mm } = figures(setup);
  const bars = [
    { key: "paper", x: 20, mm: PAPER_MM, digits: 1, fill: "#94a3b8" },
    { key: "ring", x: 190, mm: model_mm, digits: 3, fill: MARK },
  ];
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.saturnrings.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M10,${SHEET.ground} H350`} stroke="currentColor" />
      {bars.map(({ key, x, mm, digits, fill }) => (
        <g key={key}>
          <rect x={x} y={SHEET.ground - mm * SHEET.perMm} width={150} height={mm * SHEET.perMm} fill={fill} />
          <text x={x + 75} y={SHEET.ground + 20} fontSize={13} textAnchor="middle" className="fill-current">
            {t(`experiments.saturnrings.sheet.${key}`)}
          </text>
          <text x={x + 75} y={SHEET.ground + 40} fontSize={14} textAnchor="middle" className="fill-current">
            {`${formatNumber(mm, digits, locale)}\u00a0mm`}
          </text>
        </g>
      ))}
    </svg>
  );
}

const KNOCK = { width: 360, height: 220, left: 14, right: 346, middle: 104, high: 76, rounds: 2 } as const;
const knockX = (deg: number) => KNOCK.left + (deg / (360 * KNOCK.rounds)) * (KNOCK.right - KNOCK.left);

function knockPath(side: number): string {
  return Array.from({ length: 60 * KNOCK.rounds + 1 }, (_, k) => {
    const y = KNOCK.middle - side * KNOCK.high * heightShare(6 * k);
    return `${k ? "L" : "M"}${knockX(6 * k).toFixed(1)},${y.toFixed(1)}`;
  }).join("");
}

/** Two pieces with paths tilted to opposite sides, unrolled over two rounds: at every crossing they knock and lose height. */
export function KnockChart() {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.saturnrings.knock.${key}`);
  return (
    <svg
      viewBox={`0 0 ${KNOCK.width} ${KNOCK.height}`}
      role="img"
      aria-label={t("experiments.saturnrings.view_knock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${KNOCK.left},${KNOCK.middle} H${KNOCK.right}`} stroke="currentColor" strokeDasharray="5 4" />
      <path d={knockPath(1)} fill="none" stroke={MARK} strokeWidth={2.5} />
      <path d={knockPath(-1)} fill="none" stroke="#0ea5e9" strokeWidth={2.5} />
      {[1, 2, 3].map((k) => (
        <circle key={k} cx={knockX(180 * k)} cy={KNOCK.middle} r={4} className="fill-current" />
      ))}
      <text x={KNOCK.right} y={24} fontSize={12} textAnchor="end" className="fill-current">
        {w("height")}
      </text>
      {[1, 2].map((round) => (
        <path key={round} d={`M${knockX(360 * round)},186 v8`} stroke="currentColor" />
      ))}
      <path d={`M${KNOCK.left},190 H${KNOCK.right}`} stroke="currentColor" />
      <text x={knockX(360)} y={210} fontSize={12} textAnchor="middle" className="fill-current">
        {w("one")}
      </text>
      <text x={KNOCK.right} y={210} fontSize={12} textAnchor="end" className="fill-current">
        {w("two")}
      </text>
    </svg>
  );
}
