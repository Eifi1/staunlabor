/**
 * The drawings of the page on pictures made of waves: `PictureView`, a picture with a
 * curtain between before and after; `WavesView`, the 64 waves of one block; `EdgeView`,
 * the waves of a hard edge and of a ramp.
 *
 * Apart from `pixels-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11). The grey steps go into the drawings as small bitmaps (`greyImage`), so an
 * SVG scales them, and nothing is painted by hand after each change.
 */

import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { inverse, picture, SIDE, strengthsOf, WAVES, type PictureName, type Result } from "./simulate/pixels";
import { STAGE, VIEW_FRAME } from "./stage";

const PICK_HUE = 3;
const BAR_HUE = 0;
/** The frame, in points of the large pictures. */
const FRAME = { width: 192, height: 144 } as const;

/** Grey steps as an uncompressed bitmap of 256 greys, for an `<image>`. */
function greyImage(width: number, height: number, greys: ArrayLike<number>): string {
  const row = Math.ceil(width / 4) * 4;
  const head = 54 + 4 * 256;
  const bytes = new Uint8Array(head + row * height);
  const numbers = new DataView(bytes.buffer);
  bytes.set([0x42, 0x4d]);
  numbers.setUint32(2, bytes.length, true);
  numbers.setUint32(10, head, true);
  numbers.setUint32(14, 40, true);
  numbers.setInt32(18, width, true);
  numbers.setInt32(22, height, true);
  numbers.setUint16(26, 1, true);
  numbers.setUint16(28, 8, true);
  for (let k = 0; k < 256; k++) bytes.fill(k, 54 + 4 * k, 57 + 4 * k);
  // A bitmap's lines run from the lowest up.
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) bytes[head + (height - 1 - y) * row + x] = greys[y * width + x];
  let text = "";
  for (let at = 0; at < bytes.length; at += 4096) text += String.fromCharCode(...bytes.subarray(at, at + 4096));
  return `data:image/bmp;base64,${btoa(text)}`;
}

const PIXELATED = { imageRendering: "pixelated" } as const;
const clampTo = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));

/** A word on the picture, on a dark ground of its own so that it reads on any grey. */
function Tag({ x, text, end = false }: { x: number; text: string; end?: boolean }) {
  const width = 7 + 4.3 * [...text].reduce((n, letter) => n + (letter > "⺀" ? 1.9 : 1), 0);
  return (
    <g transform={`translate(${end ? x - width : x} 4)`} aria-hidden>
      <rect width={width} height={11.5} rx={3} fill="#000000" fillOpacity={0.72} />
      <text x={width / 2} y={8.4} fontSize={7.5} textAnchor="middle" fill="#ffffff">
        {text}
      </text>
    </g>
  );
}

/** The curtain between before and after: a line with a grip, to be drawn aside or moved by keys. */
function Curtain({ at, onMove }: { at: number; onMove?: (share: number) => void }) {
  const { t } = useTranslation();
  const holding = useRef(false);
  const x = at * FRAME.width;
  const line = (
    <>
      <path d={`M ${x} 0 V ${FRAME.height}`} stroke="#000000" strokeOpacity={0.55} strokeWidth={2.4} />
      <path d={`M ${x} 0 V ${FRAME.height}`} stroke="#ffffff" strokeWidth={1} />
    </>
  );
  if (!onMove) return line;
  const follow = (e: PointerEvent<SVGGElement>) => {
    const p = holding.current && e.currentTarget.ownerSVGElement;
    const point = p && svgPoint(p, e.clientX, e.clientY);
    if (point) onMove(clampTo(point[0] / FRAME.width, 0, 1));
  };
  const keys = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    onMove(clampTo(at + step, 0, 1));
  };
  const release = () => {
    holding.current = false;
  };
  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={t("experiments.pixels.curtain")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(100 * at)}
      className="group cursor-ew-resize outline-none"
      ref={holdTouch}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        holding.current = true;
      }}
      onPointerMove={follow}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={keys}
    >
      <rect x={x - 11} width={22} height={FRAME.height} fill="transparent" />
      {line}
      <circle
        cx={x}
        cy={FRAME.height - 16}
        r={8}
        fill="#ffffff"
        stroke="#000000"
        strokeWidth={0.8}
        className="group-focus-visible:stroke-[2.4]"
      />
      <path
        d={`M ${x - 2} ${FRAME.height - 19} l -3 3 l 3 3 M ${x + 2} ${FRAME.height - 19} l 3 3 l -3 3`}
        fill="none"
        stroke="#000000"
        strokeWidth={1.3}
      />
    </g>
  );
}

const MOVES: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/** The frame round the block looked at; the arrow keys take it to a neighbour. */
function Picked({ picked, across, down, onPick }: { picked: number; across: number; down: number } & Picking) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [column, row] = [picked % across, Math.floor(picked / across)];
  const keys = (e: KeyboardEvent) => {
    const move = MOVES[e.key];
    if (!move) return;
    e.preventDefault();
    onPick(clampTo(row + move[1], 0, down - 1) * across + clampTo(column + move[0], 0, across - 1));
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={t("experiments.pixels.block", { column: column + 1, row: row + 1 })}
      onKeyDown={keys}
      className="group outline-none"
      transform={`translate(${column * SIDE} ${row * SIDE})`}
    >
      <rect x={-1.6} y={-1.6} width={SIDE + 3.2} height={SIDE + 3.2} fill="none" stroke="#000000" strokeWidth={0.8} />
      <rect
        x={-0.8}
        y={-0.8}
        width={SIDE + 1.6}
        height={SIDE + 1.6}
        fill="none"
        stroke={hue(PICK_HUE)}
        strokeWidth={1.5}
        className="group-focus-visible:stroke-[2.6]"
      />
    </g>
  );
}

interface Picking {
  onPick: (block: number) => void;
}

/**
 * The picture, left of the curtain as it was, right of it as the thinned-out waves give it
 * back. A tap picks a block. Without `onCut` and `onPick` it is the overview's preview.
 */
export function PictureView({
  name,
  samples,
  cut,
  onCut,
  picked,
  onPick,
}: {
  name: PictureName;
  samples: Uint8Array;
  /** Where the curtain hangs, as a share of the frame's width. */
  cut: number;
  onCut?: (share: number) => void;
  picked?: number;
  onPick?: (block: number) => void;
}) {
  const { t } = useTranslation();
  const { width, height, samples: greys } = picture(name);
  const scale = FRAME.height / height;
  const left = (FRAME.width - width * scale) / 2;
  const [across, down] = [width / SIDE, height / SIDE];
  const before = useMemo(() => greyImage(width, height, greys), [width, height, greys]);
  const after = useMemo(() => greyImage(width, height, samples), [width, height, samples]);
  const edge = clampTo((cut * FRAME.width - left) / scale, 0, width);
  const many = across > 1 && picked !== undefined && onPick !== undefined;
  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const p = many && svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!p) return;
    const [column, row] = [Math.floor(p[0] / SIDE), Math.floor(p[1] / SIDE)];
    if (column >= 0 && column < across && row >= 0 && row < down) onPick(row * across + column);
  };
  const image = { width, height, preserveAspectRatio: "none", style: PIXELATED } as const;
  return (
    <svg
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      role={onCut ? "group" : "img"}
      aria-label={t("experiments.pixels.view_picture")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${many ? "cursor-pointer" : ""}`}
      onPointerDown={pick}
    >
      <g transform={`translate(${left} 0) scale(${scale})`}>
        <image href={before} {...image} />
        <svg x={edge} width={width - edge} height={height} viewBox={`${edge} 0 ${width - edge || 1} ${height}`}>
          {edge < width && <image href={after} {...image} />}
        </svg>
        {many && <Picked picked={picked} across={across} down={down} onPick={onPick} />}
      </g>
      <Curtain at={cut} onMove={onCut} />
      {onCut && cut > 0.3 && <Tag x={4} text={t("experiments.pixels.before")} />}
      {onCut && cut < 0.7 && <Tag x={FRAME.width - 4} text={t("experiments.pixels.after")} end />}
    </svg>
  );
}

// ── the 64 waves of a block ─────────────────────────────────────────────────

const TILE = SIDE + 1;
const BOARD = TILE * SIDE + 1;
/** Each wave alone, from −1 to 1. */
const PATTERNS = Array.from({ length: WAVES }, (_, place) => {
  const alone = inverse(Array.from({ length: WAVES }, (_, k) => (k === place ? 1 : 0))).map((grey) => grey - 128);
  const most = Math.max(...alone.map(Math.abs));
  return alone.map((v) => v / most);
});

/** The board of the waves: those left as they are added, light and dark changed over where the
 *  strength is negative; those left out almost flat. */
function board(kept: ArrayLike<number>): Uint8Array {
  const greys = new Uint8Array(BOARD * BOARD).fill(90);
  PATTERNS.forEach((pattern, place) => {
    const [top, left] = [Math.floor(place / SIDE) * TILE + 1, (place % SIDE) * TILE + 1];
    // A strength of a millionth is a nought that the sums left over.
    const full = Math.abs(kept[place]) > 1e-6 ? 118 * Math.sign(kept[place]) : 9;
    pattern.forEach((v, k) => {
      greys[(top + Math.floor(k / SIDE)) * BOARD + left + (k % SIDE)] = Math.round(128 + full * v);
    });
  });
  return greys;
}

/** The strengths of one block that are left, and how many of its 64 they are. */
export function leftOf(kept: ArrayLike<number>): number {
  return Array.from(kept).filter((strength) => Math.abs(strength) > 1e-6).length;
}

/** One block: as it was, its 64 waves, and what they add up to. */
export function WavesView({ name, block, result }: { name: PictureName; block: number; result: Result }) {
  const { t } = useTranslation();
  const [before, after] = useMemo(() => {
    const { width, samples } = picture(name);
    const across = width / SIDE;
    const start = Math.floor(block / across) * SIDE * width + (block % across) * SIDE;
    return [samples, result.samples].map((from) =>
      greyImage(
        SIDE,
        SIDE,
        Array.from({ length: WAVES }, (_, k) => from[start + (k >> 3) * width + (k % SIDE)]),
      ),
    );
  }, [name, block, result]);
  const waves = useMemo(() => greyImage(BOARD, BOARD, board(result.kept[block])), [result, block]);
  const side = (x: number, href: string, word: string) => (
    <g transform={`translate(${x} 0)`}>
      <text x={17} y={19} fontSize={6} textAnchor="middle" fill="currentColor">
        {t(`experiments.pixels.${word}`)}
      </text>
      <image href={href} y={24} width={34} height={34} style={PIXELATED} />
      <rect y={24} width={34} height={34} fill="none" stroke="currentColor" strokeWidth={0.4} />
    </g>
  );
  return (
    <svg
      viewBox="0 0 166 80"
      role="img"
      aria-label={t("experiments.pixels.view_waves")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {side(2, before, "before")}
      <image href={waves} x={(166 - BOARD) / 2} y={(80 - BOARD) / 2} width={BOARD} height={BOARD} style={PIXELATED} />
      {side(130, after, "after")}
      {[38.2, 121.8].map((x) => (
        <path
          key={x}
          d={`M ${x} 41 h 5 m -2.2 -2.2 l 2.2 2.2 l -2.2 2.2`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}
    </svg>
  );
}

// ── the trick ───────────────────────────────────────────────────────────────

const ROWS: readonly PictureName[] = ["edge", "ramp"];
const BAR = { left: 132, wide: 22, gap: 5, foot: 72, tall: 46 } as const;

/** A row of eight points and how strong its waves are against its slowest: a hard edge needs
 *  the quick ones, a ramp does not. */
export function EdgeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox="0 0 330 200"
      role="img"
      aria-label={t("experiments.pixels.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.map((name, row) => {
        const greys = picture(name).samples;
        const strengths = strengthsOf(name)[0];
        return (
          <g key={name} transform={`translate(0 ${row * 96})`}>
            <text x={10} y={14} fontSize={11} fill="currentColor">
              {t(`experiments.pixels.play.blocks.${name}`)}
            </text>
            <image
              href={greyImage(SIDE, 1, greys)}
              x={10}
              y={BAR.foot - 44}
              width={96}
              height={44}
              preserveAspectRatio="none"
              style={PIXELATED}
            />
            {[1, 2, 3, 4, 5, 6, 7].map((wave) => {
              const share = Math.abs(strengths[wave] / strengths[1]);
              const x = BAR.left + (wave - 1) * (BAR.wide + BAR.gap);
              const said = share < 1e-9 ? 0 : 100 * share;
              return (
                <g key={wave}>
                  <rect
                    x={x}
                    y={BAR.foot - BAR.tall * share}
                    width={BAR.wide}
                    height={BAR.tall * share}
                    fill={hue(BAR_HUE)}
                  />
                  <text
                    x={x + BAR.wide / 2}
                    y={BAR.foot - BAR.tall * share - 3}
                    fontSize={9.5}
                    textAnchor="middle"
                    fill="currentColor"
                  >
                    {formatNumber(said, said > 0 && said < 1 ? 1 : 0, locale)}
                  </text>
                  <text x={x + BAR.wide / 2} y={BAR.foot + 11} fontSize={9.5} textAnchor="middle" fill="currentColor">
                    {wave}
                  </text>
                </g>
              );
            })}
            <path d={`M ${BAR.left - 4} ${BAR.foot} H 322`} stroke="currentColor" strokeWidth={0.8} />
          </g>
        );
      })}
      <text x={322} y={195} fontSize={9.5} textAnchor="end" fill="currentColor">
        {t("experiments.pixels.waves_axis")}
      </text>
    </svg>
  );
}
