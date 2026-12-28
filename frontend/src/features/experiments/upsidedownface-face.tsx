/**
 * The face of the page on the turned-over eyes and mouth: the site's own drawing, of nobody, in shapes round the middle of the
 * head; each eye and the mouth stand on middles of their own, so that they can be turned over where they are.
 *
 * Apart from `upsidedownface-views.tsx` for its length. Its colours stay the same in light and dark, as a face's do.
 */

/** Which parts are turned over. */
export type Parts = "both" | "eyes" | "mouth" | "none";

const SKIN = "#e6b897";
const SHADE = "#cf9a78";
const HAIR = "#4a3226";
const INK = "#3b2a23";
const WHITE = "#fbf7f0";
const LIP = "#b9524c";

interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
}

const HEAD: readonly Shape[] = [
  {
    d: "M-70 20 C-88 -60 -58 -108 0 -108 C58 -108 88 -60 70 20 C66 34 56 30 54 14 L-54 14 C-56 30 -66 34 -70 20 Z",
    fill: HAIR,
  },
  { d: "M-58 -14 C-72 -24 -76 0 -68 14 C-64 24 -58 24 -55 18 Z", fill: SKIN, stroke: SHADE, width: 1.5 },
  { d: "M58 -14 C72 -24 76 0 68 14 C64 24 58 24 55 18 Z", fill: SKIN, stroke: SHADE, width: 1.5 },
  {
    d: "M0 -88 C46 -88 60 -54 58 -10 C57 30 44 62 24 80 C10 91 -10 91 -24 80 C-44 62 -57 30 -58 -10 C-60 -54 -46 -88 0 -88 Z",
    fill: SKIN,
  },
  {
    d: "M-59 -16 C-58 -58 -30 -66 14 -76 C36 -72 52 -52 59 -16 C70 -70 44 -100 0 -100 C-44 -100 -70 -70 -59 -16 Z",
    fill: HAIR,
  },
  { d: "M-42 -33 C-34 -42 -20 -42 -11 -36 C-20 -38 -32 -37 -42 -33 Z", fill: HAIR, stroke: HAIR, width: 1.5 },
  { d: "M42 -33 C34 -42 20 -42 11 -36 C20 -38 32 -37 42 -33 Z", fill: HAIR, stroke: HAIR, width: 1.5 },
  { d: "M-6 -12 C-7 2 -10 10 -11 17 C-11 23 -5 22 0 25 C5 22 11 23 11 17", stroke: SHADE, width: 2 },
  { d: "M-7 20 C-5 18 -3 19 -2 21 M7 20 C5 18 3 19 2 21", stroke: INK, width: 1.6 },
  { d: "M-14 73 C-6 77 6 77 14 73", stroke: SHADE, width: 1.6 },
];

/** The right-hand eye as one sees it, about its own middle; the other one is its mirror image. */
const EYE: readonly Shape[] = [
  { d: "M-16 3 C-10 -8 6 -11 16 -1 C10 8 -6 10 -16 3 Z", fill: WHITE },
  { d: "M8 -1 A7.5 7.5 0 1 1 -7 -1 A7.5 7.5 0 1 1 8 -1 Z", fill: "#4f7a6b" },
  { d: "M4 -1 A3.5 3.5 0 1 1 -3 -1 A3.5 3.5 0 1 1 4 -1 Z", fill: "#191512" },
  { d: "M5 -4 A1.7 1.7 0 1 1 1.6 -4 A1.7 1.7 0 1 1 5 -4 Z", fill: WHITE },
  { d: "M-16 3 C-10 -8 6 -11 16 -1 L20 -5", stroke: INK, width: 2.8 },
  { d: "M-16 3 C-6 10 10 8 16 -1", stroke: SHADE, width: 1.6 },
  { d: "M-13 -7 C-6 -15 8 -16 16 -9", stroke: SHADE, width: 1.8 },
];

const MOUTH: readonly Shape[] = [
  { d: "M-25 -5 C-14 -3 14 -3 25 -5 C18 12 8 16 0 16 C-8 16 -18 12 -25 -5 Z", fill: "#4b1a1c" },
  { d: "M-21 -4 C-10 -2 10 -2 21 -4 C15 6 7 8 0 8 C-7 8 -15 6 -21 -4 Z", fill: WHITE },
  { d: "M-28 -7 C-18 -11 -8 -14 0 -10 C8 -14 18 -11 28 -7 C14 -2 -14 -2 -28 -7 Z", fill: LIP },
  { d: "M-27 -6 C-18 10 -9 11 0 11 C9 11 18 10 27 -6 C21 16 10 20 0 20 C-10 20 -21 16 -27 -6 Z", fill: LIP },
  { d: "M-31 -11 C-30 -7 -28 -6 -26 -6 M31 -11 C30 -7 28 -6 26 -6", stroke: SHADE, width: 2 },
];

function Shapes({ shapes }: { shapes: readonly Shape[] }) {
  return shapes.map(({ d, fill, stroke, width }) => (
    <path
      key={d}
      d={d}
      fill={fill ?? "none"}
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));
}

/** The head about its middle, 196 high, its eyes and its mouth turned over as `parts` says. */
export function Face({ parts }: { parts: Parts }) {
  const eyes = parts === "both" || parts === "eyes" ? 180 : 0;
  const mouth = parts === "both" || parts === "mouth" ? 180 : 0;
  return (
    <g transform="translate(0 10)">
      <Shapes shapes={HEAD} />
      {[-1, 1].map((side) => (
        <g key={side} data-testid="eye" transform={`translate(${26 * side} -14) rotate(${eyes}) scale(${side} 1)`}>
          <Shapes shapes={EYE} />
        </g>
      ))}
      <g data-testid="mouth" transform={`translate(0 46) rotate(${mouth})`}>
        <Shapes shapes={MOUTH} />
      </g>
    </g>
  );
}
