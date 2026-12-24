/**
 * The drawings of the code with a hole in it: `CodeView`, the QR code under its blot with its 44 bytes
 * and what the reader makes of them; `LineView`, two numbers sent as six points of a line; and
 * `LevelsView`, the four levels' shares of text and checks.
 *
 * Apart from `qrcode-page.tsx`, which holds the state and the play, for the size limits (Marcel,
 * 2026-12-11). Every module, byte and point is the port's (`simulate/qrcode.ts`).
 */

import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bytesState,
  CODEWORDS,
  FINDERS,
  grid,
  LEVEL_KEYS,
  LEVELS,
  limit,
  POINTS,
  SIDE,
  type LineFigures,
  type Mark,
  type QrFigures,
  type Setup,
} from "./simulate/qrcode";
import { STAGE, VIEW_FRAME } from "./stage";

/** What a camera sees, in either appearance: dark squares on light paper, and a coffee stain. */
const INK = "#111827";
const PAPER = "#ffffff";
const STAIN = "#6f3a12";
const WRONG = "#b91c1c";
/** The palette's hues for the text's bytes and for the checks. */
const HUE = { text: 0, checks: 1 } as const;

/** The code's paper on the drawing: its corner, a module's width, and the quiet zone round it in modules. */
const CODE = { width: 560, height: 384, x: 10, y: 10, unit: 9.6, quiet: 4 } as const;
const PAPER_SIDE = (SIDE + 2 * CODE.quiet) * CODE.unit;
/** The bytes beside it, eight in a row. */
const BYTES = { x: 346, top: 32, cell: 25, across: 8, gap: 34 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The dark modules as one path, a stroke for every run in a row. */
function darkPath(rows: readonly boolean[][]): string {
  return rows.flatMap((row, r) => row.map((dark, c) => (dark ? `M${c} ${r}h1v1h-1z` : ""))).join("");
}

/** The bytes from `first` to before `end` in rows: a wrong one crossed, one under the blot that stayed right ringed. */
function ByteCells({
  setup,
  first,
  end,
  y,
  hue,
}: {
  setup: Setup;
  first: number;
  end: number;
  y: number;
  hue: string;
}) {
  const states = bytesState(setup).slice(first, end);
  return (
    <>
      {states.map((state, i) => {
        const left = BYTES.x + (i % BYTES.across) * BYTES.cell;
        const top = y + Math.floor(i / BYTES.across) * BYTES.cell;
        return (
          <g key={i}>
            <rect
              x={left + 1.5}
              y={top + 1.5}
              width={BYTES.cell - 3}
              height={BYTES.cell - 3}
              rx={3}
              fill={state === "wrong" ? WRONG : hue}
              fillOpacity={state === "clear" ? 0.55 : 1}
              stroke={state === "luck" ? STAIN : "none"}
              strokeWidth={3}
            />
            {state === "wrong" && (
              <path
                d={`M${left + 8} ${top + 8}l9 9m0 -9l-9 9`}
                stroke="#ffffff"
                strokeWidth={2.4}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </>
  );
}

/**
 * The code on its paper, the blot over it, to be dragged or set down with a tap; beside it the 44 bytes, those
 * for the text over those for the checks; under both what the reader reads. A corner square it cannot find has a
 * red frame.
 */
export function CodeView({
  setup,
  shown,
  onPlace,
}: {
  setup: Setup;
  shown: QrFigures;
  onPlace?: (x: number, y: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [grip, setGrip] = useState<{ dx: number; dy: number } | null>(null);
  const v = (key: string, o?: Record<string, string>) => t(`experiments.qrcode.view.${key}`, o);
  const { text, level } = setup;
  const dark = useMemo(() => darkPath(grid(text, level)), [text, level]);
  /** Where a pointer is, in modules from the code's upper left corner. */
  const at = (svg: SVGSVGElement | null, e: { clientX: number; clientY: number }) => {
    const p = svg ? svgPoint(svg, e.clientX, e.clientY) : null;
    return p && { x: (p[0] - CODE.x) / CODE.unit - CODE.quiet, y: (p[1] - CODE.y) / CODE.unit - CODE.quiet };
  };
  const place = (x: number, y: number) =>
    onPlace?.(Math.round(clamp(x, 0, SIDE) * 10) / 10, Math.round(clamp(y, 0, SIDE) * 10) / 10);
  const grab = (e: PointerEvent<SVGGElement>) => {
    const svg = e.currentTarget.closest<SVGSVGElement>("svg[data-code]");
    const p = at(svg, e);
    if (!p || !svg || !onPlace) return;
    svg.setPointerCapture?.(e.pointerId);
    setGrip({ dx: setup.x - p.x, dy: setup.y - p.y });
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const p = grip ? at(e.currentTarget, e) : null;
    if (grip && p) place(p.x + grip.dx, p.y + grip.dy);
  };
  const checksTop = BYTES.top + Math.ceil(shown.text_bytes / BYTES.across) * BYTES.cell + BYTES.gap;
  const side = SIDE + 2 * CODE.quiet;
  return (
    <svg
      viewBox={`0 0 ${CODE.width} ${CODE.height}`}
      role="img"
      aria-label={t("experiments.qrcode.view_code")}
      data-code
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={move}
      onPointerUp={() => setGrip(null)}
      onPointerCancel={() => setGrip(null)}
    >
      <svg
        x={CODE.x}
        y={CODE.y}
        width={PAPER_SIDE}
        height={PAPER_SIDE}
        viewBox={`${-CODE.quiet} ${-CODE.quiet} ${side} ${side}`}
      >
        <g
          onClick={(e) => {
            const p = at(e.currentTarget.closest<SVGSVGElement>("svg[data-code]"), e);
            if (p) place(p.x, p.y);
          }}
        >
          <rect x={-CODE.quiet} y={-CODE.quiet} width={side} height={side} fill={PAPER} />
          <path d={dark} fill={INK} shapeRendering="crispEdges" />
        </g>
        <g
          ref={onPlace ? holdTouch : undefined}
          className={onPlace ? (grip ? "cursor-grabbing" : "cursor-grab") : undefined}
          onPointerDown={onPlace ? grab : undefined}
        >
          <circle cx={setup.x} cy={setup.y} r={setup.radius} fill={STAIN} />
        </g>
        {FINDERS.map(([row, column], i) =>
          shown.corners[i] ? null : (
            <rect
              key={i}
              x={column - 0.6}
              y={row - 0.6}
              width={8.2}
              height={8.2}
              fill="none"
              stroke={WRONG}
              strokeWidth={0.6}
              pointerEvents="none"
            />
          ),
        )}
      </svg>
      <text x={BYTES.x} y={BYTES.top - 9} fontSize={15} fontWeight={600} fill="currentColor">
        {v("text", { n: String(shown.text_bytes) })}
      </text>
      <ByteCells setup={setup} first={0} end={shown.text_bytes} y={BYTES.top} hue={hue(HUE.text)} />
      <text x={BYTES.x} y={checksTop - 9} fontSize={15} fontWeight={600} fill="currentColor">
        {v("checks", { n: String(shown.check_bytes) })}
      </text>
      <ByteCells setup={setup} first={shown.text_bytes} end={CODEWORDS} y={checksTop} hue={hue(HUE.checks)} />
      <text x={CODE.x} y={366} fontSize={16} fill="currentColor">
        {v("reads")}
      </text>
      <text
        x={CODE.width - CODE.x}
        y={367}
        fontSize={24}
        fontWeight={700}
        textAnchor="end"
        fill={shown.outcome === "read" ? "currentColor" : WRONG}
        className="font-mono"
      >
        {shown.outcome === "read" || shown.outcome === "misread" ? shown.text : "?"}
      </text>
    </svg>
  );
}

/** The six points' board: the first point's place, how far apart they are, the foot and the top. */
const BOARD = { width: 560, height: 300, x: 68, step: 85, foot: 244, top: 34 } as const;

/** Whether the focus came from the keyboard: only then is its ring drawn. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** One point's column: a tap changes the point; its value stands over it, "?" where it is gone. */
function PointColumn({
  index,
  mark,
  value,
  y,
  mended,
  onTap,
}: {
  index: number;
  mark: Mark;
  value: number | null;
  y: number;
  /** Where the found line says the point belongs, if that is not where it stands. */
  mended: { value: number; y: number } | null;
  onTap: () => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [focused, setFocused] = useState(false);
  const x = BOARD.x + index * BOARD.step;
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onTap();
  };
  const l = (key: string, o?: Record<string, string>) => t(`experiments.qrcode.line.${key}`, o);
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={l("point", { x: String(index + 1), state: l(`marks.${mark}`) })}
      className="cursor-pointer outline-none"
      onClick={onTap}
      onKeyDown={keys}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <rect
        x={x - BOARD.step / 2 + 2}
        y={4}
        width={BOARD.step - 4}
        height={BOARD.height - 8}
        rx={8}
        fill="transparent"
        stroke={focused ? "currentColor" : "none"}
        strokeDasharray="4 3"
      />
      <line x1={x} y1={BOARD.top} x2={x} y2={BOARD.foot} stroke="currentColor" strokeOpacity={0.2} />
      {mended && (
        <>
          <circle cx={x} cy={mended.y} r={9} fill="none" stroke={hue(HUE.checks)} strokeWidth={3} />
          <text x={x + 13} y={mended.y + 20} fontSize={15} fill="currentColor">
            {mended.value}
          </text>
        </>
      )}
      {value === null ? null : (
        <>
          <circle cx={x} cy={y} r={8} fill={mark === "wrong" ? WRONG : hue(HUE.text)} />
          <text x={x - 13} y={y - 11} fontSize={16} fontWeight={600} textAnchor="middle" fill="currentColor">
            {value}
          </text>
        </>
      )}
      <text x={x} y={BOARD.foot + 24} fontSize={16} textAnchor="middle" fill="currentColor">
        {index + 1}
      </text>
      <text x={x} y={BOARD.foot + 43} fontSize={13} textAnchor="middle" fill="currentColor">
        {l(`marks.${mark}`)}
      </text>
    </g>
  );
}

/** Two numbers as six points: what arrives, the line that fits, and where it puts the points that were gone or off. */
export function LineView({
  shown,
  marks,
  onTap,
}: {
  shown: LineFigures;
  marks: readonly Mark[];
  onTap: (index: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { found } = shown;
  const onLine = (i: number) => (found ? found[0] + found[1] * (i + 1) : 0);
  const drawn = [...shown.sent, ...shown.heard.filter((v) => v !== null), onLine(0), onLine(POINTS - 1)];
  const low = Math.min(0, ...drawn);
  const high = Math.max(10, ...drawn);
  const yOf = (value: number) => BOARD.foot - ((value - low) / (high - low)) * (BOARD.foot - BOARD.top);
  const xOf = (i: number) => BOARD.x + i * BOARD.step;
  return (
    <svg
      viewBox={`0 0 ${BOARD.width} ${BOARD.height}`}
      role="group"
      aria-label={t("experiments.qrcode.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {found && (
        <line
          x1={xOf(0)}
          y1={yOf(onLine(0))}
          x2={xOf(POINTS - 1)}
          y2={yOf(onLine(POINTS - 1))}
          stroke={hue(HUE.checks)}
          strokeWidth={3}
        />
      )}
      {shown.heard.map((value, i) => (
        <PointColumn
          key={i}
          index={i}
          mark={marks[i]}
          value={value}
          y={yOf(value ?? 0)}
          mended={found && value !== onLine(i) ? { value: onLine(i), y: yOf(onLine(i)) } : null}
          onTap={() => onTap(i)}
        />
      ))}
    </svg>
  );
}

/** The levels' bars: a byte's width, where they begin, and a row's height. */
const BARS = { width: 560, height: 236, x: 52, unit: 11.2, row: 56, bar: 22 } as const;

/** The four levels of this size: of 44 bytes how many carry the text and how many the checks, and what that mends. */
export function LevelsView({ level }: { level: string | null }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.qrcode.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LEVEL_KEYS.map((key, i) => {
        const y = 14 + i * BARS.row;
        const text = LEVELS[key][0];
        return (
          <g key={key}>
            <text x={26} y={y + 18} fontSize={20} fontWeight={700} textAnchor="middle" fill="currentColor">
              {key}
            </text>
            {key === level && <circle cx={26} cy={y + 11} r={16} fill="none" stroke="currentColor" strokeWidth={2} />}
            <rect x={BARS.x} y={y} width={text * BARS.unit} height={BARS.bar} fill={hue(HUE.text)} />
            <rect
              x={BARS.x + text * BARS.unit}
              y={y}
              width={(CODEWORDS - text) * BARS.unit}
              height={BARS.bar}
              fill={hue(HUE.checks)}
            />
            <text x={BARS.x} y={y + BARS.bar + 16} fontSize={14} fill="currentColor">
              {t("experiments.qrcode.levels.row", {
                text: String(text),
                checks: String(CODEWORDS - text),
                wrong: String(limit(key, false)),
                lost: String(limit(key, true)),
              })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
