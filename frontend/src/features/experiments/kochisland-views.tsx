/**
 * The drawings of the page "The island with an endless shore": `IslandView` (the island on its stamp, and its topmost tip under the
 * lens), `GrowthView` (shore and area against the steps) and `PlantView` (a plant drawn by a rule of the same kind).
 *
 * Apart from `kochisland-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every point drawn is the port's
 * (`simulate/kochisland.ts`); here are only the scale and the colours.
 */

import { memo, useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { written } from "./kochisland-format";
import { figures, plant, side, SIDE_MM, type KochislandFigures, type Point, type Setup } from "./simulate/kochisland";
import { STAGE, VIEW_FRAME } from "./stage";

/** Of all steps, so many are drawn: the next ones' pieces are far smaller than a dot of the screen. */
export const DRAWN = 5;
const HUE = 2;
const FONT = 12;

/** The picture: the stamp of 28 mm by 33 mm at `scale` units a millimetre, its middle the island's, and the lens. */
const PIC = { width: 400, height: 246, scale: 6.3 } as const;
const STAMP = { x: 12, y: 22, width: 176, height: 209, tooth: 11 } as const;
const MIDDLE = { x: 100, y: 126.5 } as const;
/** The lens shows a cut one piece wide, a little of it above the tip; no other part of the shore reaches into it. */
const LENS = { x: 212, y: 24, width: 176, height: 128, above: 0.05 } as const;

/** The triangle's corners, its side 1 long and its topmost tip at 0, y upwards. */
const TIP: Point = [0, 0];
const RIGHT: Point = [0.5, -Math.sqrt(3) / 2];
const LEFT: Point = [-0.5, -Math.sqrt(3) / 2];
/** From the tip down to the triangle's middle. */
const DEEP = 1 / Math.sqrt(3);

/** A bumpy side laid from `a` to `b`, its bumps on the left of the way. */
function laid(points: readonly Point[], a: Point, b: Point): Point[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return points.map(([x, y]) => [a[0] + x * dx - y * dy, a[1] + x * dy + y * dx]);
}

/** The points as a path, the tip at (`x`, `y`) in the picture and the triangle's side `size` long. */
const path = (points: readonly Point[], x: number, y: number, size: number) =>
  `M${points.map(([px, py]) => `${(x + size * px).toFixed(2)} ${(y - size * py).toFixed(2)}`).join("L")}Z`;

/** The stamp with its teeth, bitten out in the colour of the ground. */
function Stamp() {
  const { x, y, width, height, tooth } = STAMP;
  const box = { x, y, width, height };
  return (
    <>
      <rect {...box} fill="var(--bg-surface)" />
      <rect
        {...box}
        fill="none"
        stroke="var(--bg-surface-2)"
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={`0 ${tooth}`}
      />
    </>
  );
}

/** The whole island on its stamp, the circle that holds it, and a frame where the lens looks. */
function Island({ setup, shown, grown }: { setup: Setup; shown: KochislandFigures; grown: number }) {
  const hue = useChartHue()(HUE);
  const { steps, bend_deg } = setup;
  const rounds = Math.min(steps, DRAWN);
  const share = steps > DRAWN ? 1 : grown;
  const size = SIDE_MM * PIC.scale;
  const top = MIDDLE.y - DEEP * size;
  const shore = useMemo(() => {
    const one = side(rounds, bend_deg, share);
    const round = [...laid(one, TIP, RIGHT), ...laid(one, RIGHT, LEFT), ...laid(one, LEFT, TIP)];
    return path(round, MIDDLE.x, top, size);
  }, [rounds, bend_deg, share, top, size]);
  // No smaller than can be seen, however deep the lens looks.
  const wide = Math.max(5, shown.lens_mm * PIC.scale);
  const high = (wide * LENS.height) / LENS.width;
  return (
    <>
      <circle
        data-testid="room"
        cx={MIDDLE.x}
        cy={MIDDLE.y}
        r={(shown.room_mm / 2) * PIC.scale}
        fill="none"
        stroke="currentColor"
        strokeDasharray="3 4"
        opacity={0.8}
      />
      <path
        data-testid="shore"
        d={shore}
        fill={hue}
        fillOpacity={0.25}
        stroke={hue}
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <rect
        x={MIDDLE.x - wide / 2}
        y={top - LENS.above * wide}
        width={wide}
        height={high}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={1.2}
      />
    </>
  );
}

/** The topmost tip, enlarged: the same corner again, with as many steps on it as the lens has not yet gone past. */
function Lens({ setup, grown }: { setup: Setup; grown: number }) {
  const hue = useChartHue()(HUE);
  const clip = useId();
  const { steps, bend_deg, zoom } = setup;
  const left = Math.max(0, steps - zoom);
  const rounds = Math.min(left, DRAWN);
  const share = left > DRAWN ? 1 : grown;
  const shore = useMemo(() => {
    const one = side(rounds, bend_deg, share);
    const corner = [...laid(one, LEFT, TIP), ...laid(one, TIP, RIGHT)];
    return path(corner, LENS.x + LENS.width / 2, LENS.y + LENS.above * LENS.width, LENS.width);
  }, [rounds, bend_deg, share]);
  const box = { x: LENS.x, y: LENS.y, width: LENS.width, height: LENS.height, rx: 8 };
  return (
    <>
      <clipPath id={clip}>
        <rect {...box} />
      </clipPath>
      <rect {...box} fill="var(--bg-surface)" />
      <path
        data-testid="tip"
        d={shore}
        clipPath={`url(#${clip})`}
        fill={hue}
        fillOpacity={0.25}
        stroke={hue}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <rect {...box} fill="none" stroke="var(--text-primary)" strokeWidth={1.2} />
    </>
  );
}

/** The island on its stamp and its tip under the lens; of the last step's bumps the share `grown` stands. */
export function IslandView({ setup, shown, grown }: { setup: Setup; shown: KochislandFigures; grown: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => t(`experiments.kochisland.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${PIC.width} ${PIC.height}`}
      role="img"
      aria-label={t("experiments.kochisland.view_island")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Stamp />
      <Island setup={setup} shown={shown} grown={grown} />
      <Lens setup={setup} grown={grown} />
      <g className="fill-current" fontSize={FONT}>
        <text x={LENS.x} y={16}>
          {s("lens", { width: written(shown.lens_mm, locale) })}
        </text>
        <text x={LENS.x} y={178}>
          {s("step", { n: formatNumber(setup.steps, 0, locale) })}
        </text>
      </g>
      <text x={LENS.x} y={204} fontSize={22} fill="var(--text-primary)" data-testid="length">
        {written(shown.edge_mm, locale)}
      </text>
      <text x={LENS.x} y={224} fontSize={FONT} className="fill-current">
        {t("experiments.kochisland.scene.shore")}
      </text>
    </svg>
  );
}

/** The chart: shore and area after so many steps, each in multiples of what it was at the start. */
const CHART = { width: 400, height: 218, left: 34, right: 388, top: 28, foot: 176, steps: 10, most: 18 } as const;
const chartX = (step: number) => CHART.left + ((CHART.right - CHART.left) * step) / CHART.steps;
const chartY = (times: number) => CHART.foot - ((CHART.foot - CHART.top) * times) / CHART.most;

/** Koch's island over ten steps: the shore runs away, the area comes to rest. */
export function GrowthView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.kochisland.growth.${key}`);
  const { shore, area } = useMemo(() => {
    const rows = Array.from({ length: CHART.steps + 1 }, (_, steps) => figures({ steps, bend_deg: 60, zoom: 0 }));
    return {
      shore: rows.map((row) => row.edge_mm / rows[0].edge_mm),
      area: rows.map((row) => row.area_mm2 / rows[0].area_mm2),
    };
  }, []);
  const lines = [
    { key: "shore", times: shore, colour: hue(HUE), x: chartX(8.2), y: chartY(13.6) },
    { key: "area", times: area, colour: hue(0), x: chartX(10), y: chartY(2.8) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.kochisland.view_growth")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={FONT}>
        {[0, 5, 10, 15].map((times) => (
          <g key={times}>
            <path d={`M${CHART.left} ${chartY(times)}H${CHART.right}`} stroke="currentColor" opacity={0.25} />
            <text x={CHART.left - 6} y={chartY(times) + 4} textAnchor="end">
              {formatNumber(times, 0, locale)}
            </text>
          </g>
        ))}
        {[0, 2, 4, 6, 8, 10].map((step) => (
          <text key={step} x={chartX(step)} y={CHART.foot + 17} textAnchor="middle">
            {formatNumber(step, 0, locale)}
          </text>
        ))}
        <text x={8} y={16}>
          {s("times")}
        </text>
        <text x={CHART.right} y={CHART.foot + 34} textAnchor="end">
          {s("steps")}
        </text>
      </g>
      {lines.map(({ key, times, colour, x, y }) => (
        <g key={key}>
          <path
            data-testid={`growth-${key}`}
            d={`M${times.map((value, step) => `${chartX(step).toFixed(1)} ${chartY(value).toFixed(1)}`).join("L")}`}
            fill="none"
            stroke={colour}
            strokeWidth={2}
          />
          {times.map((value, step) => (
            <circle key={step} cx={chartX(step)} cy={chartY(value)} r={2.6} fill={colour} />
          ))}
          <text x={x} y={y} fontSize={14} fontWeight={600} textAnchor="end" fill={colour}>
            {s(key)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The plant: `scale` units a stroke, its foot at (`x`, `y`). */
const PLANT = { width: 400, height: 250, x: 93, y: 240, scale: 3.4, rounds: 5 } as const;

export const PlantView = memo(function PlantView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const strokes = useMemo(() => {
    const at = (x: number, y: number) =>
      `${(PLANT.x + PLANT.scale * x).toFixed(1)} ${(PLANT.y - PLANT.scale * y).toFixed(1)}`;
    return plant(PLANT.rounds)
      .map(([ax, ay, bx, by]) => `M${at(ax, ay)}L${at(bx, by)}`)
      .join("");
  }, []);
  return (
    <svg
      viewBox={`0 0 ${PLANT.width} ${PLANT.height}`}
      role="img"
      aria-label={t("experiments.kochisland.view_plant")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path data-testid="plant" d={strokes} fill="none" stroke={hue(HUE)} strokeWidth={1.1} strokeLinecap="round" />
    </svg>
  );
});
