/**
 * The drawings of the paper sizes' page: `SheetView` and `ShapeView`.
 *
 * Apart from `papersize-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `papersize-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/papersize.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { SheetFigures, Setup } from "./simulate/papersize";
import { STAGE, VIEW_FRAME } from "./stage";

const SHEET_HUE = 0;
const BLANK_HUE = 3;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The view, its middle, and how tall the uncut sheet stands in it, whatever its real size. */
const CUTS = { width: 360, height: 344, x: 180, top: 10, long: 300, foot: 332 } as const;
/** The shortest side on which a piece still carries its name, and the wider one an American name needs. */
const NAMED = { any: 20, long: 50 } as const;
/** The American sheets that have a name of their own, by the cuts from the largest. */
const AMERICAN: Partial<Record<number, string>> = { 3: "Tabloid", 4: "Letter" };

/** A piece's name if there is room for it: A3, Letter, or how many times it was cut. */
function nameOf(setup: Setup, cuts: number, { w, h }: Box): string | null {
  if (Math.min(w, h) < NAMED.any) return null;
  if (setup.sheet === "a") return `A${cuts}`;
  const american = setup.sheet === "letter" ? AMERICAN[cuts] : undefined;
  return american && w >= NAMED.long ? american : String(cuts);
}

/** The halves put aside, cut by cut, and the sheet that is left: always the half to the right or below. */
function pieces(startRatio: number, cuts: number): { aside: Box[]; kept: Box } {
  const wide = CUTS.long / startRatio;
  let kept: Box = { x: CUTS.x - wide / 2, y: CUTS.top, w: wide, h: CUTS.long };
  const aside: Box[] = [];
  for (let i = 0; i < cuts; i += 1) {
    const { x, y, w, h } = kept;
    if (i % 2 === 0) {
      aside.push({ x, y, w, h: h / 2 });
      kept = { x, y: y + h / 2, w, h: h / 2 };
    } else {
      aside.push({ x, y, w: w / 2, h });
      kept = { x: x + w / 2, y, w: w / 2, h };
    }
  }
  return { aside, kept };
}

/** The name in the middle of its piece. */
function Name({ box, children }: { box: Box; children: string | null }) {
  if (children === null) return null;
  return (
    <text
      x={box.x + box.w / 2}
      y={box.y + box.h / 2 + 4.5}
      fontSize={13}
      fontWeight={600}
      textAnchor="middle"
      className="fill-current"
    >
      {children}
    </text>
  );
}

const rect = ({ x, y, w, h }: Box) => ({ x, y, width: w, height: h });

/** The sheet with every cut so far: the halves put aside, the one that is left in colour, and the scissors' way through it. */
export function SheetView({ setup, shown, cutting }: { setup: Setup; shown: SheetFigures; cutting: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { aside, kept } = pieces(shown.start_ratio, setup.cuts);
  const way =
    setup.cuts % 2 === 0
      ? `M${kept.x},${kept.y + kept.h / 2} h${kept.w * cutting}`
      : `M${kept.x + kept.w / 2},${kept.y} v${kept.h * cutting}`;
  const mm = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CUTS.width} ${CUTS.height}`}
      role="img"
      aria-label={t("experiments.papersize.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {aside.map((box, i) => (
        <g key={i} data-testid="aside">
          <rect {...rect(box)} fill="none" stroke="currentColor" strokeWidth={1.5} />
          <Name box={box}>{nameOf(setup, i + 1, box)}</Name>
        </g>
      ))}
      <rect
        {...rect(kept)}
        fill={hue(SHEET_HUE)}
        fillOpacity={0.3}
        stroke={hue(SHEET_HUE)}
        strokeWidth={2}
        data-testid="kept"
      />
      {cutting === 0 && <Name box={kept}>{nameOf(setup, setup.cuts, kept)}</Name>}
      {cutting > 0 && <path d={way} stroke="currentColor" strokeWidth={2} strokeDasharray="5 4" />}
      <text x={CUTS.x} y={CUTS.foot} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.papersize.scene.size", { short: mm(shown.short_mm), long: mm(shown.long_mm) })}
      </text>
    </svg>
  );
}

/** Two drawings side by side: their middles, and the side of a square as large as each sheet in them. */
const SHAPES = { width: 360, height: 238, left: 84, right: 262, y: 118, side: 120, head: 20, foot: 226 } as const;

/** A sheet of a square's area with this ratio, standing or lying, about its middle. */
function sheetAt(x: number, ratio: number, lying = false): Box {
  const [short, long] = [SHAPES.side / Math.sqrt(ratio), SHAPES.side * Math.sqrt(ratio)];
  const [w, h] = lying ? [long, short] : [short, long];
  return { x: x - w / 2, y: SHAPES.y - h / 2, w, h };
}

/** To the left the sheet enlarged onto the uncut one, to the right two of its pages reduced onto one. */
export function ShapeView({ shown }: { shown: SheetFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.papersize.scene.${key}`, values ?? {});
  const page = sheetAt(0, shown.ratio);
  const [wide, tall] = [page.w * shown.factor, page.h * shown.factor];
  const pages: Box[] = [-1, 0].map((i) => ({
    x: SHAPES.right + i * wide,
    y: SHAPES.y - tall / 2,
    w: wide,
    h: tall,
  }));
  const label = (x: number, y: number, text: string) => (
    <text x={x} y={y} fontSize={13} textAnchor="middle" className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SHAPES.width} ${SHAPES.height}`}
      role="img"
      aria-label={t("experiments.papersize.view_shape")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {label(SHAPES.left, SHAPES.head, w("enlarged"))}
      <rect
        {...rect(sheetAt(SHAPES.left, shown.ratio))}
        fill={hue(SHEET_HUE)}
        fillOpacity={0.3}
        stroke={hue(SHEET_HUE)}
        strokeWidth={2}
      />
      <rect
        {...rect(sheetAt(SHAPES.left, shown.start_ratio))}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="5 5"
      />
      {label(SHAPES.left, SHAPES.foot, w("shape", { ratio: formatNumber(shown.ratio, 3, locale) }))}
      {label(SHAPES.right, SHAPES.head, w("two"))}
      <rect
        {...rect(sheetAt(SHAPES.right, shown.ratio, true))}
        fill={hue(BLANK_HUE)}
        fillOpacity={0.45}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {pages.map((box, i) => (
        <g key={i}>
          <rect {...rect(box)} fill="var(--bg-surface-2)" />
          <rect {...rect(box)} fill={hue(SHEET_HUE)} fillOpacity={0.3} stroke={hue(SHEET_HUE)} strokeWidth={2} />
          <Name box={box}>{String(i + 1)}</Name>
        </g>
      ))}
      {label(SHAPES.right, SHAPES.foot, w("blank", { share: formatNumber(100 * shown.blank, 1, locale) }))}
    </svg>
  );
}
