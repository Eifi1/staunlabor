/**
 * What the canvas of the page of the V behind the ship shows (`WakeView` in `shipwake-views.tsx`): the water from above,
 * the push on it, the V's edge and the rays with the strongest waves.
 *
 * On a canvas and not in an SVG because the water is some 17 000 points, each the sum of hundreds of waves, painted
 * anew while the reader adds them up. The upper half is reckoned, the lower is its mirror. The heights are drawn
 * against their own average: how high the waves are the model does not say.
 */

import { lerpHex } from "@eifi1/ui-kit/chart";
import { CRAFTS, HALF, turnsPerM, waves, type Setup, type ShipwakeFigures } from "./simulate/shipwake";

/** The picture in the canvas's pixels, dark in both themes: the ship at the left, its way behind it to the right edge. */
export const SCENE = { width: 1080, height: 776, ship: 110, middle: 388 } as const;
const GRID = { columns: 180, rows: 96 } as const;
const INK = { crest: "#e0f2fe", rest: "#1c3f63", trough: "#020617" };
const MARK = { edge: "#fbbf24", strongest: "#f9a8d4", bar: "#e2e8f0" };
const SHADES = 200;
/** A height so many times the picture's average is drawn in full white. */
const FULL = 2.5;
const RAD = Math.PI / 180;

/** From a trough over rest to a crest, as red, green and blue. */
const PALETTE = Array.from({ length: SHADES + 1 }, (_, i) => {
  const v = (2 * i) / SHADES - 1;
  const hex = (v < 0 ? lerpHex(INK.rest, INK.trough, -v) : lerpHex(INK.rest, INK.crest, v)).replace("#", "");
  return [0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16));
});

/** The water behind the ship, the half on one side of its way, rows from the way outwards: whose it is, how many waves
 *  are in already. */
interface Water {
  whose: string;
  count: number;
  heights: Float32Array;
}

/** The water with the setup's waves in. While the same ship's waves only come in, those not there yet are added to `before`
 *  itself: a thousand waves over the whole picture take some 50 ms, too long for every frame. */
export function addUp(before: Water | null, setup: Setup, backM: number): Water {
  const half = GRID.rows / 2;
  const whose = `${setup.craft} ${setup.speed_kmh}`;
  const sum = waves(setup);
  const goesOn = before?.whose === whose && before.count <= sum.length;
  const water = goesOn ? before : { whose, count: 0, heights: new Float32Array(GRID.columns * half) };
  const far = turnsPerM(setup) * backM;
  const down = new Float32Array(GRID.columns);
  for (const { along, across, share } of sum.slice(water.count)) {
    for (let c = 0; c < GRID.columns; c++) {
      down[c] = share * Math.sin((along * far * (c + 0.5)) / GRID.columns);
    }
    for (let r = 0; r < half; r++) {
      const side = Math.cos((across * far * HALF * (r + 0.5)) / half);
      for (let c = 0; c < GRID.columns; c++) water.heights[r * GRID.columns + c] += down[c] * side;
    }
  }
  water.count = sum.length;
  return water;
}

function paintWater(small: HTMLCanvasElement, { heights }: Water): void {
  const ctx = small.getContext("2d");
  if (!ctx) return;
  const half = GRID.rows / 2;
  const image = ctx.createImageData(GRID.columns, GRID.rows);
  const average = Math.sqrt(heights.reduce((sum, height) => sum + height * height, 0) / heights.length) || 1;
  heights.forEach((height, i) => {
    const v = Math.max(-1, Math.min(1, height / (FULL * average)));
    const shade = PALETTE[Math.round(((v + 1) / 2) * SHADES)];
    const [row, column] = [Math.floor(i / GRID.columns), i % GRID.columns];
    for (const at of [half + row, half - 1 - row]) image.data.set([...shade, 255], 4 * (at * GRID.columns + column));
  });
  ctx.putImageData(image, 0, 0);
}

/** Two rays from the ship, `deg` to either side of its way, up to the picture's end. */
function paintRays(ctx: CanvasRenderingContext2D, deg: number, colour: string, dash: number[]): void {
  const long = SCENE.width - SCENE.ship;
  ctx.setLineDash(dash);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(SCENE.ship, SCENE.middle);
    ctx.lineTo(SCENE.ship + long, SCENE.middle + side * long * Math.tan(deg * RAD));
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** The push, as large as it is, and the arrow of its way. */
function paintPush(ctx: CanvasRenderingContext2D, radius: number): void {
  const { ship: x, middle: y } = SCENE;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = `${MARK.bar}40`;
  ctx.fill();
  ctx.strokeStyle = MARK.bar;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 40, y);
  ctx.lineTo(x + 14, y - 24);
  ctx.lineTo(x + 14, y + 24);
  ctx.closePath();
  ctx.fillStyle = MARK.bar;
  ctx.fill();
}

/** A length to compare with, in the free water at the lower left. */
function paintBar(ctx: CanvasRenderingContext2D, long: number, says: string): void {
  const [x, y] = [40, SCENE.height - 40];
  ctx.strokeStyle = MARK.bar;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x, y);
  ctx.lineTo(x + long, y);
  ctx.lineTo(x + long, y - 14);
  ctx.stroke();
  ctx.font = "600 36px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = MARK.bar;
  ctx.fillText(says, x, y - 26);
}

/** What one picture shows; the strongest rays only once every wave is in. */
interface Picture {
  setup: Setup;
  shown: ShipwakeFigures;
  water: Water;
  whole: boolean;
  bar: { metres: number; says: string };
}

export function paint(ctx: CanvasRenderingContext2D, small: HTMLCanvasElement, picture: Picture): void {
  const { setup, shown, water, whole, bar } = picture;
  const { width, height, ship, middle } = SCENE;
  const perM = (width - ship) / shown.back_m;
  const half = HALF * (width - ship);
  ctx.fillStyle = INK.rest;
  ctx.fillRect(0, 0, width, height);
  paintWater(small, water);
  ctx.drawImage(small, ship, middle - half, width - ship, 2 * half);
  paintRays(ctx, shown.edge_deg, MARK.edge, [16, 14]);
  if (whole) paintRays(ctx, shown.strongest_deg, MARK.strongest, [4, 12]);
  paintPush(ctx, (perM * CRAFTS[setup.craft].size_m) / 2);
  paintBar(ctx, bar.metres * perM, bar.says);
}

/** The small canvas the water is reckoned on, blown up smoothly to the picture's size. */
export const smallCanvas = () =>
  Object.assign(document.createElement("canvas"), { width: GRID.columns, height: GRID.rows });
