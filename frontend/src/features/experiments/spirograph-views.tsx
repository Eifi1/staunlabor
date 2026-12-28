/**
 * The drawings of the flower drawn by a cogwheel: `FlowerView`, `PetalsChart`, `SmallFlower`.
 *
 * The page (`spirograph-page.tsx`) holds the state and the play, `spirograph-sections.tsx` the text below it, and this file the drawings.
 * Each view's own comment says what it shows. Every place and count drawn is the port's (`simulate/spirograph.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, place, type Figures, type Setup } from "./simulate/spirograph";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the ring's middle, the circle its teeth roll on, its outer edge, and where the tips' numbers stand. */
const SCENE = { size: 440, middle: 220, ring: 172, edge: 190, numbers: 204, font: 14 } as const;
/** The line is drawn in this many steps from tip to tip. */
const STEPS = 48;
/** Up to so many petals each tip has its number; more would stand on one another. */
const MOST_NUMBERS = 24;

/** The paper: the engine's x axis points up and the wheel goes round clockwise. */
const paper = (x: number, y: number, ring: number, middle: number) => [middle + ring * y, middle - ring * x] as const;
const point = (at: readonly [number, number]) => `${at[0].toFixed(2)},${at[1].toFixed(2)}`;

/** The whole line as points, `STEPS` from tip to tip; the last one closes it. */
function lineOf(setup: Setup, ring: number, middle: number): string[] {
  const step = setup.wheel_teeth / setup.ring_teeth / STEPS;
  const count = Math.ceil(figures(setup).rounds / step - 1e-9);
  return Array.from({ length: count + 1 }, (_, k) => {
    const { pen_x, pen_y } = place(setup, k * step);
    return point(paper(pen_x, pen_y, ring, middle));
  });
}

const useLine = (setup: Setup, ring: number, middle: number) =>
  useMemo(() => lineOf(setup, ring, middle), [setup, ring, middle]);

/** Finer for a line that goes over itself many times. */
const thick = (petals: number) => (petals > 40 ? 0.9 : 1.8);

/** `teeth` teeth round a circle of radius `r` about the origin, `high` above and below it, the first one's middle at the top. */
function toothed(teeth: number, r: number, high: number): string {
  const corners = [
    [-0.34, -high],
    [-0.14, high],
    [0.14, high],
    [0.34, -high],
  ] as const;
  const at = Array.from({ length: teeth }, (_, k) =>
    corners.map(([along, out]) => {
      const angle = (2 * Math.PI * (k + along)) / teeth;
      return point([(r + out) * Math.sin(angle), -(r + out) * Math.cos(angle)]);
    }),
  );
  return `M${at.flat().join(" L")} Z`;
}

/** The ring from its outer edge to its teeth; a gap at the top, where the wheel's first tooth stands at the start. */
function Ring({ teeth }: { teeth: number }) {
  const { middle, ring, edge } = SCENE;
  const inside = useMemo(() => toothed(teeth, ring, (0.5 * Math.PI * ring) / teeth), [teeth, ring]);
  return (
    <path
      d={`M0,${-edge} A${edge},${edge} 0 1 1 0,${edge} A${edge},${edge} 0 1 1 0,${-edge} Z ${inside}`}
      transform={`translate(${middle} ${middle})`}
      fill="currentColor"
      fillOpacity={0.25}
      fillRule="evenodd"
      stroke="currentColor"
      strokeOpacity={0.6}
      strokeWidth={0.8}
    />
  );
}

/** The wheel where it stands after `drawn` rounds, seen through, with its middle, and the pen in its hole. */
function Wheel({ setup, drawn, colour, ink }: { setup: Setup; drawn: number; colour: string; ink: string }) {
  const { middle, ring } = SCENE;
  const { ring_teeth, wheel_teeth } = setup;
  const outline = useMemo(
    () => toothed(wheel_teeth, (ring * wheel_teeth) / ring_teeth, (0.5 * Math.PI * ring) / ring_teeth),
    [ring, ring_teeth, wheel_teeth],
  );
  const now = place(setup, drawn);
  const [cx, cy] = paper(now.centre_x, now.centre_y, ring, middle);
  const [px, py] = paper(now.pen_x, now.pen_y, ring, middle);
  return (
    <g>
      <path
        d={outline}
        transform={`translate(${cx} ${cy}) rotate(${now.turned_deg})`}
        fill={colour}
        fillOpacity={0.18}
        stroke={colour}
        strokeWidth={1}
      />
      <line x1={cx} y1={cy} x2={px} y2={py} stroke={colour} strokeWidth={1.5} />
      <circle cx={cx} cy={cy} r={3} fill={colour} />
      <circle cx={px} cy={py} r={5.5} fill={ink} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
    </g>
  );
}

/** The tips reached so far, numbered in the order they are drawn in, outside the ring. */
function TipNumbers({ setup, shown, drawn }: { setup: Setup; shown: Figures; drawn: number }) {
  if (shown.petals === 0 || shown.petals > MOST_NUMBERS) return null;
  const step = setup.wheel_teeth / setup.ring_teeth;
  const reached = Math.min(shown.petals, Math.floor(drawn / step + 1e-9) + 1);
  return (
    <g fontSize={SCENE.font} textAnchor="middle" className="fill-current">
      {Array.from({ length: reached }, (_, k) => {
        const angle = 2 * Math.PI * k * step;
        const [x, y] = paper(Math.cos(angle), Math.sin(angle), SCENE.numbers, SCENE.middle);
        return (
          <text key={k} x={x} y={y + 5}>
            {k + 1}
          </text>
        );
      })}
    </g>
  );
}

/** The ring from above, the wheel in it, and the line its pen has drawn by now; the tips' numbers in the order they came. */
export function FlowerView({ setup, shown, drawn }: { setup: Setup; shown: Figures; drawn: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const line = useLine(setup, SCENE.ring, SCENE.middle);
  const now = place(setup, drawn);
  const passed = Math.floor((drawn * setup.ring_teeth * STEPS) / setup.wheel_teeth + 1e-9) + 1;
  const pen = point(paper(now.pen_x, now.pen_y, SCENE.ring, SCENE.middle));
  return (
    <svg
      viewBox={`0 0 ${SCENE.size} ${SCENE.size}`}
      role="img"
      aria-label={t("experiments.spirograph.view_flower")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ring teeth={setup.ring_teeth} />
      <polyline
        points={[...line.slice(0, passed), pen].join(" ")}
        fill="none"
        stroke={hue(0)}
        strokeWidth={thick(shown.petals)}
        strokeLinejoin="round"
      />
      <Wheel setup={setup} drawn={drawn} colour={hue(1)} ink={hue(0)} />
      <TipNumbers setup={setup} shown={shown} drawn={drawn} />
    </svg>
  );
}

/** A closed flower alone, with the circle its wheel rolled in. */
export function SmallFlower({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [ring, middle] = [92, 100];
  const { petals } = figures(setup);
  const { wheel_teeth, ring_teeth, hole_pct } = setup;
  const line = useMemo(
    () => lineOf({ wheel_teeth, ring_teeth, hole_pct }, ring, middle),
    [wheel_teeth, ring_teeth, hole_pct, ring, middle],
  );
  const values: Record<string, string> = {
    wheel: String(wheel_teeth),
    ring: String(ring_teeth),
    petals: String(petals),
  };
  return (
    <div className="mx-auto w-full max-w-56 space-y-1">
      <svg
        viewBox="0 0 200 200"
        role="img"
        aria-label={t("experiments.spirograph.view_small", values)}
        className={VIEW_FRAME}
      >
        <circle cx={middle} cy={middle} r={ring} fill="none" stroke="currentColor" strokeOpacity={0.5} />
        <polyline points={line.join(" ")} fill="none" stroke={hue(0)} strokeWidth={petals > 40 ? 0.4 : 1.2} />
      </svg>
      <p className="text-center text-caption text-muted">{t("experiments.spirograph.trick.small", values)}</p>
    </div>
  );
}

/** The chart's frame, in its own units; the chosen wheel's count stands above it. */
const CHART = { width: 340, height: 206, left: 34, right: 328, top: 34, base: 160, font: 12, most: 125 } as const;
/** The wheels it shows, by their teeth: the slider's. */
const WHEELS = { least: 20, most: 84 } as const;

/** How many petals each wheel gives in the chosen ring, a bar each; the chosen wheel is marked. */
export function PetalsChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, font } = CHART;
  const { ring_teeth, wheel_teeth } = setup;
  // With the pen off the wheel's middle, wherever the reader has it: in the middle no wheel draws a petal.
  const counts = useMemo(
    () =>
      Array.from(
        { length: WHEELS.most - WHEELS.least + 1 },
        (_, k) => figures({ ring_teeth, wheel_teeth: WHEELS.least + k, hole_pct: 50 }).petals,
      ),
    [ring_teeth],
  );
  const pitch = (right - left) / counts.length;
  const x = (teeth: number) => left + (teeth - WHEELS.least + 0.5) * pitch;
  const y = (petals: number) => base - (petals / CHART.most) * (base - top);
  const label = t("experiments.spirograph.chart.chosen", {
    wheel: String(wheel_teeth),
    petals: formatNumber(counts[wheel_teeth - WHEELS.least], 0, locale),
  });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spirograph.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={font} className="fill-current">
        {[0, 25, 50, 75, 100].map((petals) => (
          <g key={petals}>
            <line x1={left} y1={y(petals)} x2={right} y2={y(petals)} stroke="currentColor" strokeOpacity={0.2} />
            <text x={left - 5} y={y(petals) + 4} textAnchor="end">
              {petals}
            </text>
          </g>
        ))}
        {[20, 30, 40, 50, 60, 70, 80].map((teeth) => (
          <text key={teeth} x={x(teeth)} y={base + 15} textAnchor="middle">
            {teeth}
          </text>
        ))}
        <text x={right} y={base + 34} textAnchor="end">
          {t("experiments.spirograph.chart.axis")}
        </text>
      </g>
      <line x1={x(wheel_teeth)} y1={top - 8} x2={x(wheel_teeth)} y2={base} stroke={hue(1)} strokeDasharray="3 3" />
      {counts.map((petals, k) => {
        const teeth = WHEELS.least + k;
        return (
          <rect
            key={teeth}
            x={x(teeth) - 0.35 * pitch}
            y={y(petals)}
            width={0.7 * pitch}
            height={base - y(petals)}
            fill={hue(teeth === wheel_teeth ? 1 : 0)}
          />
        );
      })}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <text
        x={Math.min(Math.max(x(wheel_teeth), 92), CHART.width - 92)}
        y={18}
        fontSize={font}
        textAnchor="middle"
        className="fill-current"
      >
        {label}
      </text>
    </svg>
  );
}
