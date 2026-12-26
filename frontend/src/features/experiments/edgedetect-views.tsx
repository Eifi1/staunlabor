/**
 * The drawings of the page "Nine numbers draw the outlines": `GridView`, the picture, its answer and the reckoning at one pixel, and
 * `DiscView`, a disc through the two edge grids and both together.
 *
 * Apart from `edgedetect-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `edgedetect-sections.tsx` the text below it. The pictures keep their own greys in light and dark.
 */

import { useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { KERNELS, drawn, edge, picture, type EdgedetectFigures, type Picture, type Setup } from "./simulate/edgedetect";
import { STAGE, VIEW_FRAME } from "./stage";
import { bmpUrl } from "./tiles-views";

/** The hues: the grid's frame, a weight above nought, a weight below. */
const HUE = { frame: 1, plus: 0, minus: 3 } as const;

const VIEW = { width: 360, height: 280 } as const;
/** The two pictures: the room each has, and where it begins. */
const ROOM = { width: 168, height: 126, top: 22, left: 6, right: 186 } as const;
/** The reckoning under them: a cell's side, the grids' top, where each begins, and the answer's square. */
const SUM = { cell: 34, top: 168, patch: 6, weights: 136, answer: 298, square: 56 } as const;
const SUM_MIDDLE = SUM.top + 1.5 * SUM.cell;

/** Black or white, whichever is read more easily on that grey. */
const ink = (grey: number) => (grey >= 128 ? "#000" : "#fff");
const grey = (value: number) => `rgb(${value} ${value} ${value})`;

/** Where a picture stands in its room: its pixels' side and its corner. */
function placed(image: Picture, left: number) {
  const side = Math.min(ROOM.width / image.width, ROOM.height / image.height);
  return {
    side,
    x: left + (ROOM.width - side * image.width) / 2,
    y: ROOM.top + (ROOM.height - side * image.height) / 2,
  };
}

/** Greys as an image, its pixels left square. */
function Pixels({ image, x, y, side }: { image: Picture; x: number; y: number; side: number }) {
  const url = useMemo(() => bmpUrl(image.width, image.height, (i, j) => image.greys[j * image.width + i]), [image]);
  return (
    <image
      href={url}
      x={x}
      y={y}
      width={side * image.width}
      height={side * image.height}
      preserveAspectRatio="none"
      style={{ imageRendering: "pixelated" }}
    />
  );
}

/** A frame in the grid's hue with a dark edge, to be seen on every grey. */
function Outline(box: { x: number; y: number; width: number; height: number }) {
  const hue = useChartHue();
  return (
    <>
      <rect {...box} fill="none" stroke="#000" strokeWidth={4} />
      <rect {...box} fill="none" stroke={hue(HUE.frame)} strokeWidth={2} />
    </>
  );
}

/** Nine cells with a number in each. */
function Nine({ left, cells }: { left: number; cells: readonly { text: string; fill: string; ink: string }[] }) {
  return cells.map((cell, n) => {
    const x = left + SUM.cell * (n % 3);
    const y = SUM.top + SUM.cell * Math.floor(n / 3);
    return (
      <g key={n}>
        <rect
          x={x}
          y={y}
          width={SUM.cell}
          height={SUM.cell}
          fill={cell.fill}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
        <text x={x + SUM.cell / 2} y={y + SUM.cell / 2 + 4.5} textAnchor="middle" fontSize={13} fill={cell.ink}>
          {cell.text}
        </text>
      </g>
    );
  });
}

/** The nine greys under the grid times the nine weights, divided: the answer, in the grey it is drawn in. */
function Reckoning({ setup, shown }: { setup: Setup; shown: EdgedetectFigures }) {
  const locale = useLocale();
  const hue = useChartHue();
  const whole = (value: number) => formatNumber(value, 0, locale);
  const tint = (w: number) =>
    w === 0
      ? "var(--bg-surface-2)"
      : `color-mix(in srgb, ${hue(w > 0 ? HUE.plus : HUE.minus)} 28%, var(--bg-surface-2))`;
  return (
    <g className="tabular-nums" data-testid="reckoning">
      <Nine left={SUM.patch} cells={shown.patch.map((v) => ({ text: whole(v), fill: grey(v), ink: ink(v) }))} />
      <Outline x={SUM.patch} y={SUM.top} width={3 * SUM.cell} height={3 * SUM.cell} />
      <Nine
        left={SUM.weights}
        cells={setup.weights.map((w) => ({ text: whole(w), fill: tint(w), ink: "var(--text-primary)" }))}
      />
      <g textAnchor="middle" fontSize={15} fill="var(--text-primary)">
        <text x={(SUM.patch + 3 * SUM.cell + SUM.weights) / 2} y={SUM_MIDDLE + 5}>
          ×
        </text>
        <text x={(SUM.weights + 3 * SUM.cell + SUM.answer) / 2} y={SUM_MIDDLE + 5}>
          {setup.divisor === 1 ? "=" : `÷ ${whole(setup.divisor)} =`}
        </text>
      </g>
      <rect
        x={SUM.answer}
        y={SUM_MIDDLE - SUM.square / 2}
        width={SUM.square}
        height={SUM.square}
        fill={grey(shown.drawn)}
        stroke="currentColor"
      />
      <text
        x={SUM.answer + SUM.square / 2}
        y={SUM_MIDDLE + 5}
        textAnchor="middle"
        fontSize={13}
        fill={ink(shown.drawn)}
        data-testid="answer"
      >
        {/* The largest answers of the reader's own numbers have five digits: no room for a tenth. */}
        {formatNumber(shown.answer, Math.abs(shown.answer) < 1000 ? 1 : 0, locale)}
      </text>
    </g>
  );
}

/** What stands on the page: the setup, its picture, every pixel's answer as it is drawn, and the figures at the pixel looked at. */
export interface Scene {
  setup: Setup;
  image: Picture;
  answers: Picture;
  shown: EdgedetectFigures;
}

export function GridView({ scene, onPick }: { scene: Scene; onPick?: (x: number, y: number) => void }) {
  const { t } = useTranslation();
  const { setup, image, answers, shown } = scene;
  const before = placed(image, ROOM.left);
  const after = placed(image, ROOM.right);
  const { side } = before;
  // At the picture's border the frame keeps to the pixels there are.
  const left = Math.max(0, setup.x - 1);
  const top = Math.max(0, setup.y - 1);
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    // The drawing keeps its shape in the middle of its box (`xMidYMid meet`).
    const scale = Math.min(box.width / VIEW.width, box.height / VIEW.height);
    if (!(scale > 0)) return;
    const px = (event.clientX - box.left - box.width / 2) / scale + VIEW.width / 2;
    const py = (event.clientY - box.top - box.height / 2) / scale + VIEW.height / 2;
    for (const at of [before, after]) {
      const x = Math.floor((px - at.x) / side);
      const y = Math.floor((py - at.y) / side);
      if (x >= 0 && x < image.width && y >= 0 && y < image.height) onPick?.(x, y);
    }
  };
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.edgedetect.view_grid")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide} ${onPick ? "cursor-pointer" : ""}`}
      onClick={onPick && pick}
    >
      <g textAnchor="middle" fontSize={13} fill="var(--text-primary)">
        <text x={ROOM.left + ROOM.width / 2} y={15}>
          {t("experiments.edgedetect.labels.picture")}
        </text>
        <text x={ROOM.right + ROOM.width / 2} y={15}>
          {t("experiments.edgedetect.labels.answer")}
        </text>
      </g>
      <Pixels image={image} {...before} />
      <Pixels image={answers} {...after} />
      <Outline
        x={before.x + side * left}
        y={before.y + side * top}
        width={side * (Math.min(image.width, setup.x + 2) - left)}
        height={side * (Math.min(image.height, setup.y + 2) - top)}
      />
      <Outline x={after.x + side * setup.x} y={after.y + side * setup.y} width={side} height={side} />
      <Reckoning setup={setup} shown={shown} />
    </svg>
  );
}

/** The four panels of the disc: a panel's side, and the pitch from one to the next. */
const PANEL = { side: 150, left: 20, top: 24, across: 170, down: 178 } as const;

/** The disc, its answers to the upright and the level grid, and the edge from both. */
export function DiscView() {
  const { t } = useTranslation();
  const panels = useMemo(() => {
    const disc = picture("disc");
    const edges = disc.greys.map((_, n) => edge(disc, n % disc.width, Math.floor(n / disc.width)));
    const of = (key: "across" | "down" | "strength") => ({
      key,
      image: { ...disc, greys: edges.map((one) => drawn(one[key], KERNELS.upright[0])) },
    });
    return [{ key: "disc", image: disc }, of("across"), of("down"), of("strength")];
  }, []);
  return (
    <svg
      viewBox="0 0 360 362"
      role="img"
      aria-label={t("experiments.edgedetect.view_disc")}
      className={`select-none ${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {panels.map(({ key, image }, n) => {
        const x = PANEL.left + PANEL.across * (n % 2);
        const y = PANEL.top + PANEL.down * Math.floor(n / 2);
        return (
          <g key={key}>
            <text x={x + PANEL.side / 2} y={y - 8} textAnchor="middle" fontSize={13} fill="var(--text-primary)">
              {t(`experiments.edgedetect.labels.${key}`)}
            </text>
            <Pixels image={image} x={x} y={y} side={PANEL.side / image.width} />
          </g>
        );
      })}
    </svg>
  );
}
