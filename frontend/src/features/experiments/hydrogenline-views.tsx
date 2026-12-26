/**
 * The drawings of hydrogen's whisper: `GalaxyMap`, the Milky Way from above with the telescope's line of sight;
 * `SpectrumView`, what the telescope receives; and `SpeedChart`, how fast the gas goes away from us along two directions.
 *
 * Apart from `hydrogenline-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `hydrogenline-sections.tsx` the text below it. Every number drawn is the port's (`simulate/hydrogenline.ts`).
 */

import { useId, useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  armRadius,
  ARMS,
  crossings,
  INNER_KPC,
  lightLeft,
  MEASURED_KMS,
  places,
  radiusAt,
  SPEED_KMS,
  speedAt,
  spectrum,
  SPIN_K,
  STEP_KMS,
  SUN_KPC,
  WIDTH_GROWS,
  WIDTH_KPC,
  type Arm,
  type Crossing,
  type Setup,
} from "./simulate/hydrogenline";
import { STAGE, VIEW_FRAME } from "./stage";

/** How the map shows the galaxy: as hydrogen's wave finds it, or with the dust that visible light meets on its way to us. */
export type Seen = "radio" | "light";

const CURVE_HUE = 0;
const PLACE_HUE = 1;
const OTHER_HUE = 2;

/** The night the galaxy lies in, in light and dark alike. */
const NIGHT = { sky: "#0b1020", arm: "#8fb4ff", sun: "#ffe08a", words: "#ffffff" };
/** The map: 18 kpc from the centre to each edge, the Sun above the centre. */
const MAP = { size: 400, middle: 200, scale: 10.8, dust: 6 };
const SUN = { x: MAP.middle, y: MAP.middle - SUN_KPC * MAP.scale };

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const clamp = (value: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, value));

/** Where a place on the line of sight is on the map. */
function onMap(distance: number, longitude: number): [number, number] {
  const turn = (longitude * Math.PI) / 180;
  return [SUN.x + distance * MAP.scale * Math.sin(turn), SUN.y + distance * MAP.scale * Math.cos(turn)];
}

/** An arm's middle between two angles round the centre. */
function armLine(arm: Arm, [from, to]: readonly [number, number]): string {
  const count = Math.max(2, Math.ceil((to - from) / 3));
  return line(
    Array.from({ length: count + 1 }, (_, k) => {
      const angle = from + ((to - from) * k) / count;
      const radius = armRadius(arm, angle) * MAP.scale;
      const turn = (angle * Math.PI) / 180;
      return [MAP.middle + radius * Math.sin(turn), MAP.middle - radius * Math.cos(turn)];
    }),
  );
}

const armWidth = (arm: Arm) => 2 * MAP.scale * (WIDTH_KPC + WIDTH_GROWS * (arm.bend_kpc - SUN_KPC));
const ARM_LINES = ARMS.map((arm) => ({
  key: arm.key,
  width: armWidth(arm),
  drawn: armLine(arm, arm.drawn),
  measured: armLine(arm, arm.measured),
}));

/** The words of the map stand on a dark edge, so that no line runs through them. */
const EDGED = { paintOrder: "stroke", stroke: NIGHT.sky, strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The dust between us and the stars: the farther, the less visible light arrives. */
function Dust() {
  const id = useId().replace(/:/g, "");
  const reach = MAP.dust * MAP.scale;
  return (
    <>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={SUN.x} cy={SUN.y} r={reach}>
        {[0, 0.3, 0.6, 1, 1.5, 2, 3, 4, MAP.dust].map((kpc) => (
          <stop key={kpc} offset={kpc / MAP.dust} stopColor={NIGHT.sky} stopOpacity={1 - lightLeft(kpc)} />
        ))}
      </radialGradient>
      <rect width={MAP.size} height={MAP.size} fill={`url(#${id})`} />
    </>
  );
}

/** The arms on the line of sight, numbered from us outwards, the numbers on either side of the line by turns. */
function Crossed({ crossed, longitude }: { crossed: readonly Crossing[]; longitude: number }) {
  const turn = (longitude * Math.PI) / 180;
  return crossed.map(({ arm, distance }, k) => {
    const [x, y] = onMap(distance, longitude);
    const side = k % 2 ? -13 : 13;
    return (
      <g key={`${arm} ${distance.toFixed(3)}`}>
        <circle cx={x} cy={y} r={3.5} fill={NIGHT.words} />
        <text
          x={x + side * Math.cos(turn)}
          y={y - side * Math.sin(turn) + 5}
          fontSize={14}
          textAnchor="middle"
          fill={NIGHT.words}
          {...EDGED}
        >
          {k + 1}
        </text>
      </g>
    );
  });
}

/**
 * The galaxy from above, the Sun and the telescope's line of sight, the arms it crosses, and the places the speed looked at
 * can come from. A tap turns the telescope there.
 */
export function GalaxyMap({
  setup,
  seen = "radio",
  onLongitude,
}: {
  setup: Setup;
  seen?: Seen;
  onLongitude?: (longitude: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.hydrogenline.map.${key}`);
  const { longitude, rotation } = setup;
  const crossed = useMemo(() => crossings(longitude, rotation), [longitude, rotation]);
  const [ring, cuts] = places(setup);
  const [toX, toY] = onMap(40, longitude);
  const turn = (longitude * Math.PI) / 180;
  const left = Math.sin(turn) >= 0;
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!at || !onLongitude) return;
    const degrees = (Math.atan2(at[0] - SUN.x, at[1] - SUN.y) * 180) / Math.PI;
    onLongitude(Math.round((degrees + 360) % 360));
  };
  return (
    <svg
      viewBox={`0 0 ${MAP.size} ${MAP.size}`}
      role="img"
      aria-label={t("experiments.hydrogenline.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onLongitude ? "cursor-pointer" : ""}`}
      // The frame is wider than the square map on a wide screen: the night goes on to its edges.
      style={{ backgroundColor: NIGHT.sky }}
      onClick={onLongitude ? pick : undefined}
    >
      <rect width={MAP.size} height={MAP.size} fill={NIGHT.sky} />
      {ARM_LINES.map(({ key, width, drawn, measured }) => (
        <g key={key} fill="none" stroke={NIGHT.arm} strokeWidth={width} strokeLinejoin="round">
          <polyline points={drawn} opacity={0.35} />
          <polyline points={measured} opacity={0.75} />
        </g>
      ))}
      <circle
        cx={MAP.middle}
        cy={MAP.middle}
        r={INNER_KPC * MAP.scale}
        fill="none"
        stroke={NIGHT.words}
        strokeDasharray="2 4"
        opacity={0.6}
      />
      {seen === "light" && <Dust />}
      {ring !== null && (
        <circle
          cx={MAP.middle}
          cy={MAP.middle}
          r={ring * MAP.scale}
          fill="none"
          stroke={hue(PLACE_HUE)}
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      )}
      <line x1={SUN.x} y1={SUN.y} x2={toX} y2={toY} stroke={NIGHT.words} strokeWidth={1.5} />
      {cuts.map((distance) => {
        const [x, y] = onMap(distance, longitude);
        return (
          <circle
            key={distance.toFixed(3)}
            cx={x}
            cy={y}
            r={8}
            fill={hue(PLACE_HUE)}
            stroke={NIGHT.words}
            strokeWidth={2}
          />
        );
      })}
      <Crossed crossed={crossed} longitude={longitude} />
      <circle cx={SUN.x} cy={SUN.y} r={5} fill={NIGHT.sun} />
      <text
        x={SUN.x + (left ? -11 : 11)}
        y={SUN.y + (Math.cos(turn) >= 0 ? -9 : 20)}
        fontSize={14}
        textAnchor={left ? "end" : "start"}
        fill={NIGHT.sun}
        {...EDGED}
      >
        {words("sun")}
      </text>
      <circle cx={MAP.middle} cy={MAP.middle} r={3} fill={NIGHT.words} />
      <text x={MAP.middle} y={MAP.middle + 20} fontSize={14} textAnchor="middle" fill={NIGHT.words} {...EDGED}>
        {words("centre")}
      </text>
      <line x1={14} x2={14 + 5 * MAP.scale} y1={386} y2={386} stroke={NIGHT.words} strokeWidth={3} />
      <text x={14} y={378} fontSize={14} fill={NIGHT.words} {...EDGED}>
        {"5\u00a0kpc"}
      </text>
    </svg>
  );
}

const WAVE = { width: 400, height: 250, left: 40, right: 390, marks: 38, top: 46, base: 200 };
const waveX = (speed: number) =>
  WAVE.left + ((speed - SPEED_KMS[0]) / (SPEED_KMS[1] - SPEED_KMS[0])) * (WAVE.right - WAVE.left);
const waveY = (kelvin: number) => WAVE.base - (kelvin / SPIN_K) * (WAVE.base - WAVE.top);

/** The numbers above the curve; those that would lie on each other stand together, about the middle of their speeds. */
function marksOf(crossed: readonly Crossing[]): { text: string; x: number }[] {
  const wide = (count: number) => 8 * count + 5 * (count - 1);
  const groups = crossed
    .map(({ speed }, k) => ({ numbers: [k + 1], xs: [waveX(speed)] }))
    .sort((a, b) => a.xs[0] - b.xs[0]);
  const middle = (xs: readonly number[]) => xs.reduce((total, x) => total + x, 0) / xs.length;
  for (let k = 1; k < groups.length;) {
    const [before, here] = [groups[k - 1], groups[k]];
    const room = (wide(before.numbers.length) + wide(here.numbers.length)) / 2 + 6;
    if (middle(here.xs) - middle(before.xs) >= room) {
      k += 1;
      continue;
    }
    const numbers = [...before.numbers, ...here.numbers].sort((a, b) => a - b);
    groups.splice(k - 1, 2, { numbers, xs: [...before.xs, ...here.xs] });
    k = Math.max(1, k - 1);
  }
  return groups.map(({ numbers, xs }) => ({ text: numbers.join("·"), x: middle(xs) }));
}

/** What the telescope receives: brightness over speed, the arms' numbers above it. A tap looks at the speed there. */
export function SpectrumView({ setup, onSpeed }: { setup: Setup; onSpeed: (speed: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.hydrogenline.wave.${key}`);
  const { longitude, speed, rotation } = setup;
  const received = useMemo(() => spectrum(longitude, rotation), [longitude, rotation]);
  const crossed = useMemo(() => crossings(longitude, rotation), [longitude, rotation]);
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!at) return;
    const share = (at[0] - WAVE.left) / (WAVE.right - WAVE.left);
    onSpeed(Math.round(clamp(SPEED_KMS[0] + share * (SPEED_KMS[1] - SPEED_KMS[0]), SPEED_KMS)));
  };
  return (
    <svg
      viewBox={`0 0 ${WAVE.width} ${WAVE.height}`}
      role="img"
      aria-label={t("experiments.hydrogenline.view_wave")}
      className={`${VIEW_FRAME} ${STAGE.wide} cursor-pointer select-none`}
      onClick={pick}
      data-no-dock
    >
      <text x={8} y={17} fontSize={14} className="fill-current">
        {words("bright")}
      </text>
      <line x1={WAVE.left} y1={WAVE.base} x2={WAVE.right} y2={WAVE.base} stroke="currentColor" />
      {[0, 100, 200].map((kelvin) => (
        <g key={kelvin}>
          <line
            x1={WAVE.left}
            x2={WAVE.right}
            y1={waveY(kelvin)}
            y2={waveY(kelvin)}
            stroke="currentColor"
            opacity={0.15}
          />
          <text x={WAVE.left - 6} y={waveY(kelvin) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(kelvin, 0, locale)}
          </text>
        </g>
      ))}
      {[-200, -100, 0, 100, 200].map((kms) => (
        <g key={kms}>
          <line x1={waveX(kms)} x2={waveX(kms)} y1={WAVE.base} y2={WAVE.base + 5} stroke="currentColor" />
          <text x={waveX(kms)} y={WAVE.base + 19} fontSize={14} textAnchor="middle" className="fill-current">
            {formatNumber(kms, 0, locale)}
          </text>
        </g>
      ))}
      <text x={8} y={WAVE.height - 9} fontSize={14} className="fill-current">
        {words("nearer")}
      </text>
      <text x={waveX(0)} y={WAVE.height - 9} fontSize={14} textAnchor="middle" className="fill-current">
        km/s
      </text>
      <text x={WAVE.width - 8} y={WAVE.height - 9} fontSize={14} textAnchor="end" className="fill-current">
        {words("away")}
      </text>
      <line
        x1={waveX(0)}
        x2={waveX(0)}
        y1={WAVE.top}
        y2={WAVE.base}
        stroke="currentColor"
        strokeDasharray="4 4"
        opacity={0.5}
      />
      <polyline
        points={line(received.map((kelvin, k) => [waveX(SPEED_KMS[0] + k * STEP_KMS), waveY(kelvin)]))}
        fill="none"
        stroke={hue(CURVE_HUE)}
        strokeWidth={3}
      />
      {crossed.map((crossing) => (
        <line
          key={`${crossing.arm} ${crossing.distance.toFixed(3)}`}
          x1={waveX(crossing.speed)}
          x2={waveX(crossing.speed)}
          y1={WAVE.top - 4}
          y2={WAVE.top + 5}
          stroke="var(--text-primary)"
          strokeWidth={2}
        />
      ))}
      {marksOf(crossed).map(({ text, x }) => (
        <text key={text} x={x} y={WAVE.marks} fontSize={14} textAnchor="middle" fill="var(--text-primary)">
          {text}
        </text>
      ))}
      <line
        x1={waveX(speed)}
        x2={waveX(speed)}
        y1={WAVE.top}
        y2={WAVE.base}
        stroke={hue(PLACE_HUE)}
        strokeWidth={2.5}
      />
    </svg>
  );
}

const SPEEDS = { width: 400, height: 324, left: 48, right: 390, top: 72, base: 276, far: 20, least: -90, most: 130 };
/** Two directions: one that enters the Sun's ring and leaves it again, one that only goes outwards; and a speed asked of both. */
const DIRECTIONS = [
  { key: "inward", longitude: 30, hue: CURVE_HUE },
  { key: "outward", longitude: 150, hue: OTHER_HUE },
] as const;
const ASKED_KMS = 42;
const SPEED_STEPS = 80;

/** How fast the gas goes away from us, near and far, in two directions; and the two places of one speed. */
export function SpeedChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const words = (key: string) => t(`experiments.hydrogenline.speeds.${key}`);
  const x = (kpc: number) => SPEEDS.left + (kpc / SPEEDS.far) * (SPEEDS.right - SPEEDS.left);
  const y = (kms: number) =>
    SPEEDS.base - ((kms - SPEEDS.least) / (SPEEDS.most - SPEEDS.least)) * (SPEEDS.base - SPEEDS.top);
  const [, cuts] = places({ longitude: DIRECTIONS[0].longitude, speed: ASKED_KMS, rotation: MEASURED_KMS });
  return (
    <svg
      viewBox={`0 0 ${SPEEDS.width} ${SPEEDS.height}`}
      role="img"
      aria-label={t("experiments.hydrogenline.view_speeds")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {DIRECTIONS.map(({ key, hue: colour }, k) => (
        <g key={key}>
          <line x1={10} x2={32} y1={15 + 20 * k} y2={15 + 20 * k} stroke={hue(colour)} strokeWidth={3} />
          <text x={40} y={20 + 20 * k} fontSize={14} className="fill-current">
            {words(key)}
          </text>
        </g>
      ))}
      <text x={8} y={62} fontSize={14} className="fill-current">
        km/s
      </text>
      <line x1={SPEEDS.left} y1={SPEEDS.top} x2={SPEEDS.left} y2={SPEEDS.base} stroke="currentColor" />
      <line x1={SPEEDS.left} y1={SPEEDS.base} x2={SPEEDS.right} y2={SPEEDS.base} stroke="currentColor" />
      {[-50, 0, 50, 100].map((kms) => (
        <g key={kms}>
          <line
            x1={SPEEDS.left}
            x2={SPEEDS.right}
            y1={y(kms)}
            y2={y(kms)}
            stroke="currentColor"
            opacity={kms === 0 ? 0.6 : 0.15}
          />
          <text x={SPEEDS.left - 6} y={y(kms) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(kms, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map((kpc) => (
        <g key={kpc}>
          <line x1={x(kpc)} x2={x(kpc)} y1={SPEEDS.base} y2={SPEEDS.base + 5} stroke="currentColor" />
          <text
            x={x(kpc)}
            y={SPEEDS.base + 19}
            fontSize={14}
            textAnchor={kpc === SPEEDS.far ? "end" : "middle"}
            className="fill-current"
          >
            {formatNumber(kpc, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SPEEDS.right} y={SPEEDS.height - 7} fontSize={14} textAnchor="end" className="fill-current">
        {words("distance")}
      </text>
      <line
        x1={SPEEDS.left}
        x2={SPEEDS.right}
        y1={y(ASKED_KMS)}
        y2={y(ASKED_KMS)}
        stroke={hue(PLACE_HUE)}
        strokeWidth={2}
        strokeDasharray="6 5"
      />
      {DIRECTIONS.map(({ key, longitude, hue: colour }) => (
        <polyline
          key={key}
          points={line(
            Array.from({ length: SPEED_STEPS + 1 }, (_, k): [number, number] => {
              const kpc = (k / SPEED_STEPS) * SPEEDS.far;
              return [x(kpc), y(speedAt(radiusAt(kpc, longitude), longitude, MEASURED_KMS))];
            }),
          )}
          fill="none"
          stroke={hue(colour)}
          strokeWidth={3}
        />
      ))}
      {cuts.map((kpc) => (
        <circle key={kpc} cx={x(kpc)} cy={y(ASKED_KMS)} r={6} fill={hue(PLACE_HUE)} />
      ))}
    </svg>
  );
}
