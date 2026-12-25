/**
 * What the canvas of the page of the sound that takes aim shows (`WaveView` in
 * `soundbeam-views.tsx`): the row of loudspeakers from above, in front of it the
 * waves they make together, the beams' directions and the visitor's seat.
 *
 * On a canvas and not in an SVG because the waves are some 20 000 points, painted
 * anew at every frame. Every point adds up the loudspeakers' waves on their own
 * ways, so near the row the picture shows what the page's figures, which hold far
 * away, leave out; the fall of loudness with distance is taken out, or the far
 * end of the picture would be dark.
 */

import { lerpHex } from "@eifi1/ui-kit/chart";
import { SEAT_DEG, SOUND_M_S, type BeamFigures, type Setup } from "./simulate/soundbeam";

/** The picture in the canvas's pixels, dark in both themes: 6 m across, the row's middle near its foot. */
export const SCENE = { width: 1260, height: 690, x: 630, y: 630, perM: 210, seat: 560, label: 430 } as const;
/** The waves' own points, so many pixels each. */
const CELL = 6;
export const GRID = { columns: SCENE.width / CELL, rows: SCENE.height / CELL } as const;
const INK = { ground: "#0b1120", crest: "#e0f2fe", rest: "#1c3f63", trough: "#020617" };
const MARK = { beam: "#fbbf24", box: "#94a3b8", lit: "#fde68a", dark: "#334155", seat: "#f9a8d4", plate: "#0b1120" };
/** Nearer to a loudspeaker than this its wave grows no more, m. */
const NEAR_M = 0.08;
const SHADES = 200;
const RAD = Math.PI / 180;

/** From a trough over rest to a crest, as red, green and blue. */
const PALETTE = Array.from({ length: SHADES + 1 }, (_, i) => {
  const v = (2 * i) / SHADES - 1;
  const hex = (v < 0 ? lerpHex(INK.rest, INK.trough, -v) : lerpHex(INK.rest, INK.crest, v)).replace("#", "");
  return [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
});

/** The waves at every point in front of the row: what sways with the cosine of the time, and with its sine. */
interface Field {
  cosine: Float32Array;
  sine: Float32Array;
}

/** The loudspeakers' places along the row, m, its middle at naught. */
const places = (speakers: number, spacingCm: number) =>
  Array.from({ length: speakers }, (_, n) => ((n - (speakers - 1) / 2) * spacingCm) / 100);

/** The waves of every loudspeaker, each on its own way and with its own delay, added up at every point. */
export function fieldOf(speakers: number, spacingCm: number, toneHz: number, delayUs: number): Field {
  const cosine = new Float32Array(GRID.columns * GRID.rows);
  const sine = new Float32Array(GRID.columns * GRID.rows);
  const row = places(speakers, spacingCm);
  for (let r = 0; r < GRID.rows; r++) {
    const y = (SCENE.y - (r + 0.5) * CELL) / SCENE.perM;
    if (y <= 0) break;
    for (let c = 0; c < GRID.columns; c++) {
      const x = ((c + 0.5) * CELL - SCENE.x) / SCENE.perM;
      const middle = Math.sqrt(x * x + y * y);
      let [re, im] = [0, 0];
      for (let n = 0; n < speakers; n++) {
        const way = Math.max(NEAR_M, Math.sqrt((x - row[n]) ** 2 + y * y));
        const late = 2 * Math.PI * toneHz * (n * delayUs * 1e-6 + way / SOUND_M_S);
        const size = middle / (way * speakers);
        re += size * Math.cos(late);
        im += size * Math.sin(late);
      }
      cosine[r * GRID.columns + c] = re;
      sine[r * GRID.columns + c] = im;
    }
  }
  return { cosine, sine };
}

/** The seat's direction a tap asks for, whole degrees: the canvas lies in `box`, scaled whole (`object-contain`). */
export function seatFrom(box: DOMRect, clientX: number, clientY: number): number {
  const scale = Math.min(box.width / SCENE.width, box.height / SCENE.height) || 1;
  const x = (clientX - box.left - box.width / 2) / scale + SCENE.width / 2 - SCENE.x;
  const y = SCENE.y - ((clientY - box.top - box.height / 2) / scale + SCENE.height / 2);
  const deg = Math.round(Math.atan2(x, Math.max(1, y)) / RAD);
  return Math.min(SEAT_DEG[1], Math.max(SEAT_DEG[0], deg));
}

/** What one frame shows. `swings` is the time in swings of the tone. */
interface Frame {
  field: Field;
  setup: Setup;
  shown: BeamFigures;
  swings: number;
  degrees: (deg: number) => string;
}

/** `far` pixels from the row's middle in the direction `deg`. */
const at = (deg: number, far: number): [number, number] => [
  SCENE.x + far * Math.sin(deg * RAD),
  SCENE.y - far * Math.cos(deg * RAD),
];

function paintWaves(small: HTMLCanvasElement, { cosine, sine }: Field, swings: number): void {
  const ctx = small.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(GRID.columns, GRID.rows);
  const [cos, sin] = [Math.cos(2 * Math.PI * swings), Math.sin(2 * Math.PI * swings)];
  const painted = GRID.columns * Math.floor(SCENE.y / CELL);
  for (let i = 0; i < painted; i++) {
    const sway = cosine[i] * cos + sine[i] * sin;
    const [red, green, blue] = PALETTE[Math.max(0, Math.min(SHADES, Math.round(((sway + 1) / 2) * SHADES)))];
    image.data[4 * i] = red;
    image.data[4 * i + 1] = green;
    image.data[4 * i + 2] = blue;
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

/** A dashed line along every beam, its direction on a plate; the many beams' plates are left away. */
function paintBeams(ctx: CanvasRenderingContext2D, { shown, degrees }: Frame): void {
  const labelled = shown.beams_deg.length <= 3;
  for (const deg of shown.beams_deg) {
    const [x, y] = at(deg, SCENE.label);
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = MARK.beam;
    ctx.beginPath();
    ctx.moveTo(SCENE.x, SCENE.y);
    ctx.lineTo(...at(deg, SCENE.seat - 34));
    ctx.stroke();
    ctx.setLineDash([]);
    if (!labelled) continue;
    ctx.fillStyle = MARK.plate;
    ctx.fillRect(x - 44, y - 25, 88, 50);
    ctx.fillStyle = MARK.beam;
    ctx.fillText(degrees(deg), x, y + 2);
  }
}

/** The loudspeakers, each alight while its own membrane is out: one later than the other. */
function paintRow(ctx: CanvasRenderingContext2D, { setup, swings }: Frame): void {
  const wide = Math.min(26, (0.72 * setup.spacing_cm * SCENE.perM) / 100);
  places(setup.speakers, setup.spacing_cm).forEach((place, n) => {
    const x = SCENE.x + place * SCENE.perM;
    const out = Math.cos(2 * Math.PI * (swings - setup.tone_hz * n * setup.delay_us * 1e-6));
    ctx.fillStyle = MARK.box;
    ctx.fillRect(x - wide / 2, SCENE.y, wide, 40);
    ctx.fillStyle = lerpHex(MARK.dark, MARK.lit, (out + 1) / 2);
    ctx.fillRect(x - wide / 2 + 1.5, SCENE.y, wide - 3, 14);
  });
}

/** The visitor's head from above, two ears, the fuller the more arrives. */
function paintSeat(ctx: CanvasRenderingContext2D, { setup, shown }: Frame): void {
  const [x, y] = at(setup.seat_deg, SCENE.seat);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(setup.seat_deg * RAD);
  ctx.fillStyle = MARK.seat;
  ctx.strokeStyle = MARK.seat;
  ctx.lineWidth = 5;
  ctx.fillRect(-32, -8, 8, 16);
  ctx.fillRect(24, -8, 8, 16);
  ctx.beginPath();
  ctx.arc(0, 0, 23, 0, 2 * Math.PI);
  ctx.fillStyle = lerpHex(MARK.plate, MARK.seat, shown.seat_share);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** One frame of the whole picture. */
export function paint(ctx: CanvasRenderingContext2D, small: HTMLCanvasElement, frame: Frame): void {
  ctx.fillStyle = INK.ground;
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  paintWaves(small, frame.field, frame.swings);
  ctx.drawImage(small, 0, 0, SCENE.width, SCENE.height);
  ctx.font = "600 36px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  paintBeams(ctx, frame);
  paintRow(ctx, frame);
  paintSeat(ctx, frame);
}
