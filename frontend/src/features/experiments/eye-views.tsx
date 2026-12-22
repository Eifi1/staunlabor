/**
 * The drawings of seeing sharply: `EyeView` (the eye in section, to scale, with
 * the light of the mountain and of the book) and `SeenView` (what that eye sees
 * of the two, in true angles). The charts are `eye-charts.tsx`.
 *
 * Apart from `eye-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). Every length and angle drawn is the port's (`simulate/eye.ts`);
 * the eyeball's round shape, the mountain and the brightness of the lights are the
 * drawing's own.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { useChartHue } from "@/shared/state/palette-store";
import { dioptres } from "./eye-words";
import { LENGTH_MM, SURFACE_MM, VERTEX_M, arrivingD, lensShape, look, type Eye, type Seen } from "./simulate/eye";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the mountain's light and the book's. */
export const MOUNTAIN_HUE = 0;
export const BOOK_HUE = 1;

/** The section's scale, units a millimetre, its axis, the glass's and the cornea's place. */
const MM = 6.2;
const AXIS = 92;
const GLASS_X = 30;
const CORNEA_X = GLASS_X + 1000 * VERTEX_M * MM;
const SURFACE_X = CORNEA_X + SURFACE_MM * MM;
/** The eyeball's height and the lens's place and width at rest, mm. */
const EYE_HIGH = 24;
const LENS_AT = 3.7;
const LENS_WIDE = 9.2;

/** The lens in section: two arcs of the radii given, met at its rim. */
function lensPath(used: number): string {
  const [front, back, thick] = lensShape(used);
  const half = (LENS_WIDE - 0.06 * used) / 2;
  const depth = (radius: number) => radius - Math.sqrt(Math.max(0, radius * radius - half * half));
  const x = CORNEA_X + (LENS_AT - 0.04 * used) * MM;
  const a = x + depth(front) * MM;
  const b = Math.max(a, x + (thick - depth(back)) * MM);
  const [top, foot] = [AXIS - half * MM, AXIS + half * MM];
  return `M${a},${foot} A${front * MM},${front * MM} 0 0 1 ${a},${top} L${b},${top} A${back * MM},${back * MM} 0 0 1 ${b},${foot} Z`;
}

/** One thing's light through the pupil's two edges, to the retina, and faintly on to where it would meet. */
function Light({ eye, seen, distance, hue, dash }: LightProps) {
  const length = LENGTH_MM + eye.extra_mm;
  const h = eye.pupil_mm / 2;
  const atGlass = h * (1 + arrivingD(distance, eye.glass_d) * VERTEX_M);
  const spread = distance === null ? 0 : -1 / (distance - VERTEX_M);
  const outside = atGlass * (1 + (spread * GLASS_X) / MM / 1000);
  const onRetina = h * (1 - length / seen.focus_mm);
  const points = (side: 1 | -1) =>
    [
      [0, outside],
      [GLASS_X, atGlass],
      [SURFACE_X, h],
      [SURFACE_X + length * MM, onRetina],
    ]
      .map(([x, y]) => `${x.toFixed(1)},${(AXIS - side * y * MM).toFixed(1)}`)
      .join(" ");
  const beyond = seen.focus_mm > length;
  return (
    <g stroke={hue} fill="none" strokeWidth={1.4} strokeDasharray={dash}>
      <polygon
        points={`${points(1)} ${points(-1).split(" ").reverse().join(" ")}`}
        fill={hue}
        fillOpacity={0.1}
        stroke="none"
      />
      <polyline points={points(1)} />
      <polyline points={points(-1)} />
      {beyond && (
        <path
          d={`M${SURFACE_X + length * MM},${AXIS - onRetina * MM} L${SURFACE_X + seen.focus_mm * MM},${AXIS} L${SURFACE_X + length * MM},${AXIS + onRetina * MM}`}
          strokeOpacity={0.4}
        />
      )}
    </g>
  );
}
interface LightProps {
  eye: Eye;
  seen: Seen;
  distance: number | null;
  hue: string;
  dash?: string;
}

/** A piece of retina seen from the front, forty units a millimetre: the disc a point of light becomes. */
function Spot({ x, seen, hue, word, id }: { x: number; seen: Seen; hue: string; word: string; id: string }) {
  return (
    <g>
      <clipPath id={id}>
        <circle cx={x} cy={148} r={21} />
      </clipPath>
      <circle cx={x} cy={148} r={21} fill="var(--bg-surface)" stroke="currentColor" strokeOpacity={0.5} />
      <circle cx={x} cy={148} r={Math.max(1.2, 20 * seen.spot_mm)} fill={hue} clipPath={`url(#${id})`} />
      <text x={x} y={181} fontSize={9.5} textAnchor="middle" className="fill-current">
        {word}
      </text>
    </g>
  );
}

/**
 * The eye in section with `used` dioptres added by its lens: the glass, the
 * cornea, the lens and the retina to scale, the light of the mountain (solid) and
 * of the book (dashed) bent at the model's one surface (dotted), and at the lower
 * left the disc each of them leaves on the retina.
 */
export function EyeView({ eye, used }: { eye: Eye; used: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.eye.section.${key}`, o);
  const seen = look(eye, used);
  const retina = SURFACE_X + (LENGTH_MM + eye.extra_mm) * MM;
  const pupil = (eye.pupil_mm / 2) * MM;
  const iris = CORNEA_X + (LENS_AT - 0.04 * used) * MM;
  const left = CORNEA_X + 2.2 * MM;
  const [rx, ry] = [(retina - left) / 2, (EYE_HIGH / 2) * MM];
  // Where the cornea meets the eyeball: 5.7 mm off the axis.
  const rim = 5.7 * MM;
  const rimX = left + rx - rx * Math.sqrt(1 - (rim / ry) ** 2);
  const bulge = eye.glass_d * 0.35;
  return (
    <svg
      viewBox="0 0 340 188"
      role="img"
      aria-label={t("experiments.eye.view_eye")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${rimX},${AXIS - rim} A${rx},${ry} 0 1 1 ${rimX},${AXIS + rim} Q${CORNEA_X - (rimX - CORNEA_X)},${AXIS} ${rimX},${AXIS - rim} Z`}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d={lensPath(used)} fill="currentColor" fillOpacity={0.22} stroke="currentColor" strokeWidth={1.4} />
      <Light eye={eye} seen={seen.mountain} distance={null} hue={hue(MOUNTAIN_HUE)} />
      <Light eye={eye} seen={seen.book} distance={eye.book_m} hue={hue(BOOK_HUE)} dash="5 3" />
      <g stroke="currentColor" strokeWidth={3.4}>
        <line x1={iris} x2={iris} y1={AXIS - rim} y2={AXIS - pupil} />
        <line x1={iris} x2={iris} y1={AXIS + pupil} y2={AXIS + rim} />
      </g>
      <line
        x1={SURFACE_X}
        x2={SURFACE_X}
        y1={AXIS - rim}
        y2={AXIS + rim}
        stroke="currentColor"
        strokeDasharray="1.5 2.5"
      />
      {/* The retina: the back of the eyeball, thicker. */}
      <path
        d={`M${left + rx + rx * 0.5},${AXIS - ry * 0.866} A${rx},${ry} 0 0 1 ${left + rx + rx * 0.5},${AXIS + ry * 0.866}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
      />
      {eye.glass_d !== 0 && (
        <path
          d={`M${GLASS_X - 1.5},${AXIS - 34} Q${GLASS_X - 1.5 - bulge},${AXIS} ${GLASS_X - 1.5},${AXIS + 34} H${GLASS_X + 1.5} Q${GLASS_X + 1.5 + bulge},${AXIS} ${GLASS_X + 1.5},${AXIS - 34} Z`}
          fill="currentColor"
          fillOpacity={0.3}
          stroke="currentColor"
          strokeWidth={1.4}
        />
      )}
      <g className="fill-current" fontSize={10}>
        <text x={8} y={16}>
          {v("lens", { d: dioptres(used, 1, locale) })}
        </text>
        {eye.glass_d !== 0 && (
          <text x={8} y={30}>
            {v("glass", { d: dioptres(eye.glass_d, 2, locale) })}
          </text>
        )}
        <text x={336} y={16} textAnchor="end">
          {v("retina")}
        </text>
      </g>
      <Spot x={27} seen={seen.mountain} hue={hue(MOUNTAIN_HUE)} word={v("mountain")} id={`${id}m`} />
      <Spot x={76} seen={seen.book} hue={hue(BOOK_HUE)} word={v("book")} id={`${id}b`} />
    </svg>
  );
}

/** The scene's scale: ten degrees across, so many units a minute of arc and a radian. */
const ARCMIN = 340 / 600;
const RADIAN = (ARCMIN * 60 * 180) / Math.PI;
const PAGE_TOP = 134;
/** The book's print, m: 3.2 mm a line's letters, on a page 12 cm wide. */
const LETTERS_M = 0.0032;
const PAGE_M = 0.12;
const STARS = [
  [34, 26],
  [88, 52],
  [131, 18],
  [176, 40],
  [214, 14],
  [306, 78],
  [322, 22],
] as const;
const LAMPS = [
  [58, 121],
  [96, 114],
  [103, 122],
  [188, 118],
  [286, 120],
] as const;

/** A point of light as the eye sees it: a disc, the fainter the wider. */
function Points({ at, radius, fill }: { at: readonly (readonly [number, number])[]; radius: number; fill: string }) {
  const bright = Math.min(1, Math.max(0.2, (3.2 / radius) ** 2));
  return at.map(([x, y]) => <circle key={`${x} ${y}`} cx={x} cy={y} r={radius} fill={fill} fillOpacity={bright} />);
}

/** A blur as wide as the disc: a bell of the same spread, a quarter of the disc's width. */
function Blur({ id, seen }: { id: string; seen: Seen }) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" x={-90} y={-90} width={520} height={400}>
      <feGaussianBlur stdDeviation={((seen.blur_arcmin * ARCMIN) / 4).toFixed(2)} />
    </filter>
  );
}

/**
 * What the eye sees with `used` dioptres added: a window ten degrees wide with the
 * moon, a mountain and, below, the book as large as it looks from where it is held;
 * each blurred by its own disc.
 */
export function SeenView({ eye, used }: { eye: Eye; used: number }) {
  const { t } = useTranslation();
  const id = useId();
  const seen = look(eye, used);
  const lines = [1, 2, 3].map((k) => t(`experiments.eye.seen.line${k}`));
  const size = (LETTERS_M / eye.book_m) * RADIAN;
  const wide = (PAGE_M / eye.book_m) * RADIAN;
  const rows = Math.ceil((220 - PAGE_TOP) / (1.4 * size)) + 1;
  return (
    <svg
      viewBox="0 0 340 220"
      role="img"
      aria-label={t("experiments.eye.view_seen")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Blur id={`${id}m`} seen={seen.mountain} />
        <Blur id={`${id}b`} seen={seen.book} />
      </defs>
      <g filter={`url(#${id}m)`}>
        <rect x={-90} y={-90} width={520} height={400} fill="#1d2b4a" />
        <circle cx={262} cy={46} r={(31.07 * ARCMIN) / 2} fill="#fdf6d8" />
        <path
          d="M-90,132 L-20,96 L22,108 L74,62 L112,88 L150,34 L196,92 L232,74 L300,116 L430,90 V320 H-90 Z"
          fill="#53617f"
        />
        <path
          d="M150,34 L128,65 L139,61 L147,70 L156,60 L165,66 L174,64 Z M74,62 L59,75 L70,73 L79,78 L89,72 Z"
          fill="#f3f6fb"
        />
        <path d="M-90,126 L40,110 L170,124 L300,112 L430,126 V320 H-90 Z" fill="#26324d" />
      </g>
      <Points at={STARS} radius={Math.max(0.9, (seen.mountain.blur_arcmin * ARCMIN) / 2)} fill="#ffffff" />
      <Points at={LAMPS} radius={Math.max(1.1, (seen.mountain.blur_arcmin * ARCMIN) / 2)} fill="#ffc864" />
      <g filter={`url(#${id}b)`}>
        <rect x={170 - wide / 2} y={PAGE_TOP} width={wide} height={300} fill="#f7f1e1" />
        <g fontSize={size} textAnchor="middle" fill="#2a2622" fontFamily="serif">
          {Array.from({ length: rows }, (_, k) => (
            <text key={k} x={170} y={PAGE_TOP + (1.35 + 1.4 * k) * size}>
              {lines[k % 3]}
            </text>
          ))}
        </g>
      </g>
    </svg>
  );
}
