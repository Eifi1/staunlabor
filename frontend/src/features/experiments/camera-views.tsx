/**
 * The drawings of the camera's page: `PictureView`, `LightView`, `StopChart`, `ConeView`.
 *
 * `camera-page.tsx` holds the state and the play, `camera-sections.tsx` the text below it.
 * Every width of a spot is the port's (`simulate/camera.ts`); the people, the houses and
 * how brightly a spot of light is painted are the page's own.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { STAGE, VIEW_FRAME } from "./stage";
import {
  airyMm,
  blurMm,
  figures,
  FRAME_MM,
  rayBlurMm,
  SMALLER,
  STOPS,
  type CameraFigures,
  type Shot,
} from "./simulate/camera";

/** The f-numbers and the times as a lens and a dial are marked: rounded, from the first stop on. */
const MARKED = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22, 32, 45, 64, 90, 128, 180, 256];
const PARTS = [1000, 500, 250, 125, 60, 30, 15, 8, 4];

/** Which time the picture gets: as long as its hole needs, or always the widest hole's. */
export type Timing = "right" | "same";

export const markOf = (stop: number, locale: string) => {
  const mark = MARKED[stop - 1];
  return `f/${formatNumber(mark, Number.isInteger(mark) ? 0 : 1, locale)}`;
};

/** The exposure of a stop as a dial has it: 1/500, then 0.5 and whole seconds. */
export function timeOf(stop: number, timeS: number, locale: string): string {
  return stop <= PARTS.length ? `1/${PARTS[stop - 1]}` : formatNumber(timeS, timeS < 1 ? 1 : 0, locale);
}

/** The digits a spot's width in mm is written with. */
export const spotDigits = (mm: number) => (mm >= 10 ? 0 : mm >= 1 ? 1 : mm >= 0.1 ? 2 : 3);

/** Who is who, in the order of the port's spots. */
const WHO = ["front", "face", "back", "lamps"] as const;

const PICTURE = { width: 540, height: 360, foot: 50, ruler: { left: 214, right: 524, y: 383 } } as const;
const SKY = "#26345a";
const LAMP_M = 0.07;
/** Where the lamps hang and the houses stand, 30 m away: across and up, as shares of the distance. */
const LAMPS = [
  [-0.34, 0.035],
  [-0.27, 0.058],
  [-0.2, 0.04],
  [-0.145, 0.064],
  [-0.09, 0.05],
  [-0.05, 0.088],
  [0.03, 0.094],
  [0.065, 0.052],
  [0.105, 0.082],
  [0.15, 0.056],
  [0.2, 0.07],
  [0.26, 0.044],
  [0.33, 0.06],
] as const;
const HOUSES = [
  [-0.42, 0.13, 0.15],
  [-0.26, 0.11, 0.1],
  [-0.13, 0.09, 0.16],
  [0.02, 0.13, 0.12],
  [0.17, 0.1, 0.17],
  [0.3, 0.14, 0.11],
] as const;
/** Each person's coat and hair. */
const PEOPLE = {
  front: { coat: "#1f8a8a", hair: "#3b2417" },
  face: { coat: "#b8433a", hair: "#5a3820" },
  back: { coat: "#d9a441", hair: "#1c1a1d" },
} as const;

/** One person in metres from between the eyes, in a striped coat. */
function Person({ coat, hair }: { coat: string; hair: string }) {
  return (
    <>
      <path
        d="M-.05,.08 L-.05,.17 C-.12,.2 -.2,.2 -.22,.3 L-.25,1.6 H.25 L.22,.3 C.2,.2 .12,.2 .05,.17 L.05,.08 Z"
        fill={coat}
      />
      {[0.3, 0.4, 0.5, 0.6, 0.7].map((y) => (
        <rect key={y} x={-0.21} y={y} width={0.42} height={0.03} fill="#f4efe4" />
      ))}
      <rect x={-0.045} y={0.07} width={0.09} height={0.11} fill="#d49a76" />
      <ellipse cx={0} cy={-0.02} rx={0.092} ry={0.125} fill={hair} />
      <ellipse cx={0} cy={0.012} rx={0.075} ry={0.105} fill="#e8b591" />
      <path d="M-.076,0 C-.07,-.09 .07,-.09 .076,0 C.05,-.05 -.02,-.055 -.076,0 Z" fill={hair} />
      <circle cx={-0.031} cy={0} r={0.0095} fill="#241a16" />
      <circle cx={0.031} cy={0} r={0.0095} fill="#241a16" />
      <path d="M-.047,-.021 H-.017 M.017,-.021 H.047" stroke={hair} strokeWidth={0.006} />
      <path d="M0,.008 L-.009,.038 H.004" stroke="#b3745a" strokeWidth={0.005} fill="none" />
      <path d="M-.028,.064 Q0,.082 .028,.064" stroke="#a03f3a" strokeWidth={0.008} fill="none" />
    </>
  );
}

/** A bell as wide as the disc: of the same spread, a quarter of the disc's width. */
function Blur({ id, wide }: { id: string; wide: number }) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" x={-180} y={-120} width={900} height={600}>
      <feGaussianBlur stdDeviation={(wide / 4).toFixed(2)} />
    </filter>
  );
}

/** What stands 30 m away: the houses, blurred, and every lamp as its own disc, the fainter the wider. */
function Far({ filter, unit, wide }: { filter: string; unit: number; wide: number }) {
  const own = (LAMP_M / 30) * unit;
  const radius = own + wide / 2;
  const bright = Math.min(1, Math.max(0.1, (2.4 * own) / radius));
  return (
    <>
      <g filter={filter}>
        <rect x={-180} y={-120} width={900} height={600} fill={SKY} />
        {HOUSES.map(([x, across, high]) => (
          <g key={x} transform={`translate(${270 + x * unit},180)`}>
            <rect x={0} y={-high * unit} width={across * unit} height={(high + 0.06) * unit} fill="#46506e" />
            {[0.2, 0.6].map((k) => (
              <rect
                key={k}
                x={k * across * unit}
                y={-0.75 * high * unit}
                width={0.2 * across * unit}
                height={0.022 * unit}
                fill="#e7c878"
              />
            ))}
          </g>
        ))}
        <rect x={-180} y={180 + 0.05 * unit} width={900} height={600} fill="#5d5a55" />
      </g>
      {LAMPS.map(([x, y]) => (
        <circle key={x} cx={270 + x * unit} cy={180 - y * unit} r={radius} fill="#ffcf6b" fillOpacity={bright} />
      ))}
    </>
  );
}

/** Under the picture: its f-number and time, and the distances with what counts as sharp. */
function Foot({ shot, shown, timing }: { shot: Shot; shown: CameraFigures; timing: Timing }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, y } = PICTURE.ruler;
  const x = (m: number) =>
    left + ((right - left) * Math.log(Math.min(100, Math.max(0.7, m)) / 0.7)) / Math.log(100 / 0.7);
  const time = timing === "right" ? timeOf(shot.stop, shown.time_s, locale) : "1/1000";
  // No band where nothing is quite sharp: without glass, or with a hole too small.
  const near = shown.airy_mm > shown.sharp_mm ? null : shown.near_m;
  return (
    <>
      <text x={14} y={y + 5} fontSize={16} className="fill-current">
        {`${markOf(shot.stop, locale)}, ${time} s`}
      </text>
      <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" />
      {near !== null && (
        <rect
          x={x(near)}
          y={y - 7}
          width={Math.max(3, x(shown.far_m ?? 100) - x(near))}
          height={14}
          fill={hue(1)}
          fillOpacity={0.45}
        >
          <title>{t("experiments.camera.play.band")}</title>
        </rect>
      )}
      {shown.spots.map((spot, i) => (
        <circle key={WHO[i]} cx={x(spot.distance_m)} cy={y} r={4} fill={hue(i)} stroke="var(--bg-surface-2)" />
      ))}
      <g fontSize={13} textAnchor="middle" className="fill-current">
        {[1, 2, 5, 10, 30].map((m) => (
          <text key={m} x={x(m)} y={y + 21}>
            {`${m} m`}
          </text>
        ))}
      </g>
    </>
  );
}

/**
 * The picture the camera takes, the right way up: each of the four as large as the lens draws them
 * from where they stand, and each blurred by its own spot.
 */
export function PictureView({ shot, shown, timing }: { shot: Shot; shown: CameraFigures; timing: Timing }) {
  const { t } = useTranslation();
  const id = useId();
  // Drawing units a millimetre on the sensor, and for a thing as large as its distance.
  const scale = (PICTURE.width * SMALLER[shot.camera]) / FRAME_MM[0];
  const unit = shown.image_mm * scale;
  const [front, face, back, lamps] = shown.spots;
  const people = [
    { who: "front" as const, spot: front, across: -0.21 / front.distance_m },
    { who: "face" as const, spot: face, across: 0 },
    { who: "back" as const, spot: back, across: 0.14 },
  ].sort((a, b) => b.spot.distance_m - a.spot.distance_m);
  const dark = timing === "same" ? 1 - shown.light ** (1 / 2.2) : 0;
  return (
    <svg
      viewBox={`0 0 ${PICTURE.width} ${PICTURE.height + PICTURE.foot}`}
      role="img"
      aria-label={t("experiments.camera.view_picture")}
      className={`${VIEW_FRAME} ${STAGE.wide} overflow-hidden`}
    >
      <defs>
        <clipPath id={`${id}c`}>
          <rect width={PICTURE.width} height={PICTURE.height} />
        </clipPath>
        <Blur id={`${id}lamps`} wide={lamps.blur_mm * scale} />
        {people.map(({ who, spot }) => (
          <Blur key={who} id={`${id}${who}`} wide={spot.blur_mm * scale} />
        ))}
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width={PICTURE.width} height={PICTURE.height} fill={SKY} />
        <Far filter={`url(#${id}lamps)`} unit={unit} wide={lamps.blur_mm * scale} />
        {people.map(({ who, spot, across }) => (
          <g key={who} filter={`url(#${id}${who})`} data-who={who}>
            <g transform={`translate(${270 + across * unit},180) scale(${unit / spot.distance_m})`}>
              <Person {...PEOPLE[who]} />
            </g>
          </g>
        ))}
        {dark > 0 && <rect width={PICTURE.width} height={PICTURE.height} fill="#000000" fillOpacity={dark} />}
      </g>
      <Foot shot={shot} shown={shown} timing={timing} />
    </svg>
  );
}

const LANES = { width: 560, height: 232, top: 28, lane: 50, left: 168, right: 474, half: 21 } as const;

/** One lane's light: from the lens to where it meets and on, or from the open hole straight on. */
function lanePath(shown: CameraFigures, i: number) {
  const { left, right, half, top, lane } = LANES;
  const y = top + lane * (i + 0.5);
  // The widest hole fills the lane; every other keeps its share of it.
  const share = half * (Math.SQRT2 / shown.number);
  const spot = shown.spots[i];
  if (spot.meets_mm === null) {
    const sensor = right - 12;
    const wide = share * 0.9;
    const end = (wide * spot.ray_mm) / shown.hole_mm;
    const d = `M${left + 12},${y - wide} L${sensor},${y - end} V${y + end} L${left + 12},${y + wide} Z`;
    return { y, sensor, end, d };
  }
  const furthest = Math.max(...shown.spots.map((s) => Math.abs(s.meets_mm ?? 0)));
  const reach = 1.15 * furthest;
  const sensor = (left + right) / 2;
  const across = (mm: number) => sensor + ((right - left) / 2) * (mm / reach);
  const high = (mm: number) => (share * ((spot.meets_mm ?? 0) - mm)) / (reach + furthest);
  const d =
    `M${left},${y - high(-reach)} L${across(spot.meets_mm)},${y} L${right},${y - high(reach)}` +
    ` V${y + high(reach)} L${across(spot.meets_mm)},${y} L${left},${y + high(-reach)} Z`;
  return { y, sensor, end: Math.abs(high(0)), d };
}

/**
 * The light of a point of each of the four, just before the sensor and past it: where it meets on the
 * sensor there is a point, elsewhere a disc, as wide as the bar. Without glass, from the hole on.
 */
export function LightView({ shot, shown }: { shot: Shot; shown: CameraFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, lane } = LANES;
  const glass = shot.glass === "in";
  const lanes = WHO.map((who, i) => ({ who, spot: shown.spots[i], ...lanePath(shown, i) }));
  const sensor = lanes[0].sensor;
  const hole = LANES.half * 0.9 * (Math.SQRT2 / shown.number);
  const l = (key: string, values?: Record<string, string>) => t(`experiments.camera.light.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.camera.view_light")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {lanes.map(({ who, d }, i) => (
        <path key={who} d={d} fill={hue(i)} fillOpacity={0.5} stroke={hue(i)} strokeWidth={1} />
      ))}
      {/* Past the sensor the light goes on only in thought. */}
      <rect
        x={sensor}
        y={top}
        width={right + 2 - sensor}
        height={4 * lane}
        fill="var(--bg-surface-2)"
        fillOpacity={0.7}
      />
      <line x1={sensor} y1={top} x2={sensor} y2={top + 4 * lane} stroke="currentColor" strokeWidth={2} />
      {lanes.map(({ who, spot, y, end }, i) => (
        <g key={who}>
          {!glass && (
            <path
              d={`M${left + 12},${y - lane / 2} V${y - hole} M${left + 12},${y + hole} V${y + lane / 2}`}
              stroke="currentColor"
              strokeWidth={4}
            />
          )}
          <line x1={sensor} y1={y - end - 1} x2={sensor} y2={y + end + 1} stroke={hue(i)} strokeWidth={6} />
          <text x={12} y={y + 5} fontSize={14} className="fill-current">
            {l(who, { m: formatNumber(spot.distance_m, 1, locale) })}
          </text>
          <text x={width - 8} y={y + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(spot.blur_mm, spotDigits(spot.blur_mm), locale)} mm`}
          </text>
        </g>
      ))}
      <g fontSize={13} className="fill-current">
        <text x={left} y={18}>
          {l(glass ? "from_lens" : "hole")}
        </text>
        <text x={sensor} y={18} textAnchor="middle">
          {l("sensor")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 190, left: 48, right: 334, top: 24, base: 148 } as const;
const STOP_LIST = Array.from({ length: STOPS[1] }, (_, i) => i + 1);

/**
 * How wide a point of the one behind becomes at every stop, both scales by factors: by rays ever
 * smaller, by the spreading at the hole ever wider, and both together, with the smallest in between.
 */
export function StopChart({ shot, shown }: { shot: Shot; shown: CameraFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { left, right, top, base } = CHART;
  const at = (of: (s: Shot, m: number) => number) => STOP_LIST.map((stop) => of({ ...shot, stop }, shot.back_m));
  const [both, rays, spread] = [at(blurMm), at(rayBlurMm), at(airyMm)];
  const high = 1.4 * Math.max(...both);
  const low = Math.min(...both, shown.sharp_mm, spread[0]) / 1.4;
  const x = (stop: number) => left + ((stop - 1) / (STOPS[1] - 1)) * (right - left);
  const y = (mm: number) => base - (Math.log(mm / low) / Math.log(high / low)) * (base - top);
  // At the focus itself the rays leave no spot at all, which has no place on this scale.
  const path = (curve: number[]) =>
    `M${curve.map((mm, i) => `${x(i + 1).toFixed(1)},${y(Math.max(mm, low / 10)).toFixed(1)}`).join(" L")}`;
  const decades = [-3, -2, -1, 0, 1].filter((k) => 10 ** k > low && 10 ** k < high);
  const c = (key: string) => t(`experiments.camera.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.camera.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        <clipPath id={id}>
          <rect x={left} y={top - 4} width={right - left} height={base - top + 4} />
        </clipPath>
      </defs>
      <path d={`M${left},${top - 4} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g clipPath={`url(#${id})`} fill="none">
        <path d={path(rays)} stroke={hue(2)} strokeWidth={1.6} strokeDasharray="6 4" />
        <path d={path(spread)} stroke={hue(3)} strokeWidth={1.6} strokeDasharray="2 3" />
        <path d={path(both)} stroke="currentColor" strokeWidth={2.2} />
        <line x1={left} y1={y(shown.sharp_mm)} x2={right} y2={y(shown.sharp_mm)} stroke={hue(1)} strokeWidth={1.6} />
      </g>
      <circle
        cx={x(shot.stop)}
        cy={y(both[shot.stop - 1])}
        r={5}
        className="fill-current"
        stroke="var(--bg-surface-2)"
      />
      <g fontSize={11} className="fill-current">
        <text x={8} y={13}>
          {`${c("spot")}, mm`}
        </text>
        {decades.map((k) => (
          <text key={k} x={left - 5} y={y(10 ** k) + 4} textAnchor="end">
            {formatNumber(10 ** k, Math.max(0, -k), locale)}
          </text>
        ))}
        {[1, 4, 7, 10, 13, 16].map((stop) => (
          <text key={stop} x={x(stop)} y={base + 15} textAnchor="middle">
            {markOf(stop, locale)}
          </text>
        ))}
        <text x={right} y={CHART.height - 9} textAnchor="end">
          {c("smaller")}
        </text>
      </g>
    </svg>
  );
}

const CONE = { width: 560, height: 222, hole: 60, metre: 88, middle: 108, half: 58 } as const;

/**
 * Why the lens's hole decides: the light of a point behind and of a lamp far away on its way to the
 * hole, cut where the face is. Along the way to scale, across enlarged; as wide as it is there, so
 * wide its disc stands beside the face in the picture.
 */
export function ConeView({ shot }: { shot: Shot }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, hole, metre, middle, half } = CONE;
  const shown = figures(shot);
  const [, face, back, lamps] = shown.spots;
  const x = (m: number) => hole + m * metre;
  // Half the light's width on its way from `far`, at `m` metres from the hole.
  const wide = (far: number, m: number) => half * (1 - m / far);
  const edge = (width - hole) / metre;
  const plane = x(face.distance_m);
  const [behind, away] = [wide(back.distance_m, face.distance_m), wide(lamps.distance_m, face.distance_m)];
  const mm = (halfWidth: number) => formatNumber((shown.hole_mm * halfWidth) / half, 1, locale);
  const c = (key: string, values?: Record<string, string>) => t(`experiments.camera.trick.${key}`, values);
  const m = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.camera.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${hole},${middle - half} L${width},${middle - wide(lamps.distance_m, edge)} V${middle + wide(lamps.distance_m, edge)} L${hole},${middle + half} Z`}
        fill={hue(3)}
        fillOpacity={0.25}
      />
      <path
        d={`M${hole},${middle - half} L${x(back.distance_m)},${middle} L${hole},${middle + half} Z`}
        fill={hue(2)}
        fillOpacity={0.45}
      />
      <path
        d={`M${hole},${middle - half - 16} V${middle - half} M${hole},${middle + half} V${middle + half + 16}`}
        stroke="currentColor"
        strokeWidth={6}
      />
      <line
        x1={plane}
        y1={middle - half - 12}
        x2={plane}
        y2={middle + half + 16}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <line x1={plane - 5} y1={middle - away} x2={plane - 5} y2={middle + away} stroke={hue(3)} strokeWidth={5} />
      <line x1={plane + 5} y1={middle - behind} x2={plane + 5} y2={middle + behind} stroke={hue(2)} strokeWidth={5} />
      <circle cx={x(back.distance_m)} cy={middle} r={5} fill={hue(2)} stroke="currentColor" />
      <g fontSize={14} className="fill-current">
        <text x={plane - 8} y={26} textAnchor="end">
          {c("lamps_width", { mm: mm(away) })}
        </text>
        <text x={plane + 8} y={26}>
          {c("back_width", { mm: mm(behind) })}
        </text>
        <text x={12} y={height - 12}>
          {c("hole", { mm: mm(half) })}
        </text>
        <text x={plane + 16} y={height - 12} textAnchor="middle">
          {c("face", { m: m(face.distance_m) })}
        </text>
        <text x={x(back.distance_m)} y={height - 12} textAnchor="middle">
          {c("back", { m: m(back.distance_m) })}
        </text>
      </g>
    </svg>
  );
}
