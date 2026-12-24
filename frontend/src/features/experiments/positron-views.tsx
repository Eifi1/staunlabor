/**
 * The drawings of the page about two flashes and one place: `SceneView` (the ring
 * with its lines, and the picture made of them), `CutChart` (the brightness along
 * a line through the picture's brightest place) and `TrickView` (a ring from 1, 4,
 * 12 and 90 directions, smeared and sharpened).
 *
 * Apart from `positron-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `positron-sections.tsx` the
 * text below it, and this file the drawings. Every brightness drawn is the port's
 * (`simulate/positron.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { lerpHex } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIN_MM,
  BODY_MM,
  FWHM,
  INNER_MM,
  OUTER_MM,
  RING_MM,
  SIDE,
  idealShadows,
  picture,
  type Pair,
  type PositronFigures,
  type Setup,
  type Source,
} from "./simulate/positron";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for the lines and flashes, red for the sources. */
const LINE_HUE = 2;
const SOURCE_HUE = 4;

/** The picture's colours, dark in both themes: naught is the ground, blue what lies under it. */
const INK = { under: "#3b82f6", ground: "#0b1120", glow: "#f59e0b", bright: "#fff7d6", outline: "#ffffff" };
/** The palette's 256 places: this many of them under naught, and how far under naught the bluest is, of the most. */
const UNDER = 56;
const DEEPEST = 0.4;

const PALETTE = Array.from({ length: 256 }, (_, i) => {
  if (i < UNDER) return lerpHex(INK.under, INK.ground, i / UNDER);
  const share = (i - UNDER) / (255 - UNDER);
  return share < 0.6 ? lerpHex(INK.ground, INK.glow, share / 0.6) : lerpHex(INK.glow, INK.bright, (share - 0.6) / 0.4);
});

/** The four bytes of a number, the lowest first, as a bitmap file has them. */
const bytes = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255];

/** A bitmap file's head: 256 colours, `SIDE` rows of `wide` bytes, the lowest row first. */
function bitmapHead(wide: number): number[] {
  const start = 54 + 4 * 256;
  const colours = PALETTE.flatMap((hex) => [...bytes(parseInt(hex.slice(1), 16)).slice(0, 3), 0]);
  return [
    ...[66, 77, ...bytes(start + wide * SIDE), 0, 0, 0, 0, ...bytes(start)],
    ...[...bytes(40), ...bytes(SIDE), ...bytes(SIDE), 1, 0, 8, 0, ...bytes(0), ...bytes(wide * SIDE)],
    ...[...bytes(0), ...bytes(0), ...bytes(256), ...bytes(0)],
    ...colours,
  ];
}

const WIDE = 4 * Math.ceil(SIDE / 4);
const HEAD = String.fromCharCode(...bitmapHead(WIDE));

/** The picture as an image's address: a small bitmap, its brightest place the palette's last colour. */
function pictureUrl(values: readonly number[]): string {
  const most = Math.max(...values, 0) || 1;
  let body = "";
  for (let row = SIDE - 1; row >= 0; row -= 1) {
    for (let column = 0; column < WIDE; column += 1) {
      const share = column < SIDE ? values[row * SIDE + column] / most : 0;
      const at = share >= 0 ? UNDER + (255 - UNDER) * share : UNDER * (1 - Math.min(1, -share / DEEPEST));
      body += String.fromCharCode(Math.round(at));
    }
  }
  return `data:image/bmp;base64,${btoa(HEAD + body)}`;
}

/** The scene in its own units: the ring at the left, the picture of its middle at the right. */
const SCENE = { width: 640, height: 346, y: 166, ring: 160, r: 142, picture: 478, pr: 148 };
const RING_SCALE = SCENE.r / (RING_MM / 2);
const PICTURE_SCALE = SCENE.pr / BODY_MM;
/** So many of the first lines are drawn: more would fill the ring, and come too fast to follow. */
export const DRAWN = 120;

/** Where the pair's line meets the ring, mm along it from the pair, backwards and forwards. */
function reachOf(pair: Pair): readonly [number, number] {
  const along = pair.x * Math.cos(pair.angle) + pair.y * Math.sin(pair.angle);
  const root = Math.sqrt(along ** 2 + (RING_MM / 2) ** 2 - pair.x ** 2 - pair.y ** 2);
  return [-along - root, -along + root];
}

/** A place `mm` along the pair's line from where it arose, in the scene's units. */
function onLine(pair: Pair, mm: number): readonly [number, number] {
  return [
    SCENE.ring + RING_SCALE * (pair.x + mm * Math.cos(pair.angle)),
    SCENE.y - RING_SCALE * (pair.y + mm * Math.sin(pair.angle)),
  ];
}

/** One seen pair: its whole line, or the piece of it that the clock leaves. */
function SeenLine({ pair, setup, piece, last }: { pair: Pair; setup: Setup; piece: number; last: boolean }) {
  const hue = useChartHue();
  const [from, to] = reachOf(pair);
  const middle = (pair.error * piece) / FWHM;
  const spans = setup.way === "timed" ? [[middle - piece / 2, middle + piece / 2]] : [[from, to]];
  if (setup.way === "timed" && last) spans.push([from, to]);
  return spans.map(([start, end], k) => {
    const [[x1, y1], [x2, y2]] = [onLine(pair, start), onLine(pair, end)];
    return (
      <line
        key={k}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={hue(LINE_HUE)}
        strokeWidth={last && k === 0 ? 2 : 1}
        strokeOpacity={last && k === 0 ? 1 : 0.35}
      />
    );
  });
}

/** The next pair on its way: two flashes, equally fast, each until it meets the ring. */
function Flight({ pair, share }: { pair: Pair; share: number }) {
  const hue = useChartHue();
  const [from, to] = reachOf(pair);
  const flown = 1.1 * share * Math.max(-from, to);
  return [-Math.min(-from, flown), Math.min(to, flown)].map((mm, k) => {
    const [x, y] = onLine(pair, mm);
    return <circle key={k} cx={x} cy={y} r={4.5} fill={hue(LINE_HUE)} stroke="currentColor" />;
  });
}

/** The ring of detectors with the lines seen so far, the body in it and, if shown, the sources. */
function RingSide({ setup, run, piece, sources, share }: Omit<SceneProps, "shown">) {
  const hue = useChartHue();
  const next = setup.pairs < 6 && share > 0 ? run[setup.pairs] : undefined;
  return (
    <g>
      <circle
        cx={SCENE.ring}
        cy={SCENE.y}
        r={SCENE.r + 5}
        fill="none"
        stroke="currentColor"
        strokeWidth={8}
        strokeDasharray="7 2.2"
      />
      {run.slice(0, Math.min(setup.pairs, DRAWN)).map((pair, k) => (
        <SeenLine key={k} pair={pair} setup={setup} piece={piece} last={k === setup.pairs - 1} />
      ))}
      <circle
        cx={SCENE.ring}
        cy={SCENE.y}
        r={BODY_MM * RING_SCALE}
        fill="none"
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {sources?.map((s) => (
        <circle
          key={`${s.x} ${s.y}`}
          cx={SCENE.ring + RING_SCALE * s.x}
          cy={SCENE.y - RING_SCALE * s.y}
          r={(RING_SCALE * (s.inner + s.outer)) / 2}
          fill="none"
          stroke={hue(SOURCE_HUE)}
          strokeWidth={RING_SCALE * (s.outer - s.inner)}
        />
      ))}
      {next && sources && <Flight pair={next} share={share} />}
    </g>
  );
}

interface SceneProps {
  setup: Setup;
  /** The seed's pairs, more than are seen yet. */
  run: readonly Pair[];
  shown: readonly number[];
  /** The piece of line the clock leaves, mm. */
  piece: number;
  /** The sources, or null while they are hidden. */
  sources: readonly Source[] | null;
  /** How much of the way to the next pair is over. */
  share: number;
}

/**
 * At the left the ring of detectors from the front, with the first lines; at the
 * right what the dashed circle holds, enlarged, as the picture made of every pair
 * so far, the sources outlined if they are not hidden.
 */
export function SceneView(props: SceneProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId().replace(/\W/g, "");
  const { setup, shown, sources } = props;
  const url = useMemo(() => pictureUrl(shown), [shown]);
  const half = (SIDE * BIN_MM * PICTURE_SCALE) / 2;
  const small = BODY_MM * RING_SCALE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.positron.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={clip}>
          <circle cx={SCENE.picture} cy={SCENE.y} r={SCENE.pr} />
        </clipPath>
      </defs>
      <RingSide {...props} />
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={SCENE.ring}
          y1={SCENE.y + side * small}
          x2={SCENE.picture}
          y2={SCENE.y + side * SCENE.pr}
          stroke="currentColor"
          strokeOpacity={0.35}
        />
      ))}
      <image
        href={url}
        x={SCENE.picture - half}
        y={SCENE.y - half}
        width={2 * half}
        height={2 * half}
        clipPath={`url(#${clip})`}
        preserveAspectRatio="none"
      />
      <circle cx={SCENE.picture} cy={SCENE.y} r={SCENE.pr} fill="none" stroke="currentColor" />
      {sources?.flatMap((s) =>
        [s.inner, s.outer]
          .filter((r) => r > 0)
          .map((r) => (
            <circle
              key={`${s.x} ${s.y} ${r}`}
              cx={SCENE.picture + PICTURE_SCALE * s.x}
              cy={SCENE.y - PICTURE_SCALE * s.y}
              r={PICTURE_SCALE * r + 1.5}
              fill="none"
              stroke={INK.outline}
              strokeOpacity={0.8}
              strokeDasharray="4 3"
            />
          )),
      )}
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={SCENE.ring} y={338}>
          {t("experiments.positron.scene.ring")}
        </text>
        <text x={SCENE.picture} y={338}>
          {t("experiments.positron.scene.picture", { n: formatNumber(setup.pairs, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The cut's frame in its own units: naught at `zero`, the most at `top`. */
const CUT = { width: 360, height: 192, left: 24, right: 348, top: 24, zero: 128, base: 154 };
const cutX = (mm: number) => (CUT.left + CUT.right) / 2 + (mm / BODY_MM) * ((CUT.right - CUT.left) / 2);

/** The brightness along the level line through the picture's brightest place; the bars are the sources on it. */
export function CutChart({
  shown,
  figures,
  sources,
}: {
  shown: readonly number[];
  figures: PositronFigures;
  sources: readonly Source[] | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, zero, base } = CUT;
  const level = figures.peak_y;
  const row = level === null ? null : Math.round(SIDE / 2 - 0.5 - level / BIN_MM);
  const cut = row === null ? [] : shown.slice(row * SIDE, (row + 1) * SIDE);
  const most = Math.max(...cut, 0) || 1;
  const line = cut
    .map((value, i) => {
      const y = Math.min(base, zero - (value / most) * (zero - top));
      return `${cutX((i + 0.5 - SIDE / 2) * BIN_MM).toFixed(1)},${y.toFixed(1)}`;
    })
    .slice(1, -1);
  const chord = (r: number, up: number) => (Math.abs(up) < r ? Math.sqrt(r * r - up * up) : 0);
  const bars = (sources ?? []).flatMap((s) => {
    if (level === null) return [];
    const [outer, inner] = [chord(s.outer, level - s.y), chord(s.inner, level - s.y)];
    if (outer === 0) return [];
    const ends = [
      [s.x - outer, s.x - inner],
      [s.x + inner, s.x + outer],
    ];
    return inner > 0 ? ends : [[s.x - outer, s.x + outer]];
  });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.positron.view_cut")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={left} y1={zero} x2={right} y2={zero} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {bars.map(([from, to]) => (
        <rect
          key={from}
          x={cutX(from)}
          y={base - 4}
          width={cutX(to) - cutX(from)}
          height={7}
          fill={hue(SOURCE_HUE)}
          data-source
        />
      ))}
      {line.length > 0 && <polyline points={line.join(" ")} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.2} />}
      <g fontSize={10} className="fill-current">
        <text x={left} y={14}>
          {t("experiments.positron.chart.up")}
        </text>
        <text x={left - 5} y={zero + 3.5} textAnchor="end">
          0
        </text>
        {[-150, -75, 0, 75, 150].map((mm) => (
          <text key={mm} x={cutX(mm)} y={base + 17} textAnchor="middle">
            {formatNumber(mm, 0, locale)}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 32} textAnchor="middle">
          {t("experiments.positron.chart.along")}
        </text>
        {line.length === 0 && (
          <text x={(left + right) / 2} y={(top + zero) / 2} fontSize={12} textAnchor="middle">
            {t("experiments.positron.chart.wait")}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The trick's frame: two rows of four small pictures. */
const TRICK = { width: 480, height: 292, xs: [62, 180, 298, 416], r: 50, rows: [76, 206], foot: 278 };
const ANGLES = [1, 4, 12, 90];

/** The same ring from more and more directions, without any chance: above with smeared shadows, whose middle
 *  fills up, below with sharpened ones, whose middle stays dark. */
export function TrickView() {
  const { t } = useTranslation();
  const clip = useId().replace(/\W/g, "");
  const { width, height, xs, r, rows, foot } = TRICK;
  const pictures = useMemo(
    () =>
      [false, true].map((sharp) =>
        ANGLES.map((count) => pictureUrl(picture(idealShadows(INNER_MM, OUTER_MM, count), sharp))),
      ),
    [],
  );
  const half = (SIDE * BIN_MM * (r / BODY_MM)) / 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.positron.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <defs>
        {rows.flatMap((y, i) =>
          xs.map((x, k) => (
            <clipPath key={`${i} ${k}`} id={`${clip}-${i}-${k}`}>
              <circle cx={x} cy={y} r={r} />
            </clipPath>
          )),
        )}
      </defs>
      {rows.map((y, i) => (
        <g key={y}>
          <text x={12} y={y - r - 9} fontSize={12} className="fill-current">
            {t(`experiments.positron.trick.${i === 0 ? "smeared" : "sharpened"}`)}
          </text>
          {xs.map((x, k) => (
            <g key={x}>
              <image
                href={pictures[i][k]}
                x={x - half}
                y={y - half}
                width={2 * half}
                height={2 * half}
                clipPath={`url(#${clip}-${i}-${k})`}
                preserveAspectRatio="none"
              />
              <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" />
            </g>
          ))}
        </g>
      ))}
      {xs.map((x, k) => (
        <text key={x} x={x} y={foot} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
          {ANGLES[k]}
        </text>
      ))}
    </svg>
  );
}
