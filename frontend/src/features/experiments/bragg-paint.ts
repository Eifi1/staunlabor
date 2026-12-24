/**
 * What the canvas of the page about the crystal's pattern shows (`CrystalView` in
 * `bragg-views.tsx`): at the left the grain, the beam and the detector round it, at the
 * right the film as far as it is recorded. Painting alone: every number comes from the
 * port (`simulate/bragg.ts`), and the page keeps the state.
 *
 * On a canvas and not in an SVG because the film has some 120 000 points, painted anew
 * at every step of the crystal while it is being recorded.
 */

import {
  detector,
  GREEN_PM,
  RINGS,
  rows,
  SPOKES,
  type Arrangement,
  type Atom,
  type Setup,
  type Spot,
} from "./simulate/bragg";
import { css, onScreen } from "./simulate/colour";
import { laserColour } from "./simulate/slits";

/** The picture in the canvas's pixels, dark in both themes: the two discs and what stands on them. */
export const SCENE = {
  ...{ width: 880, height: 478, middle: 262, ground: "#0b1120", ink: "#cbd5e1", faint: "#64748b" },
  ...{ grain: 212, film: 668, rim: 196, ring: 164, atom: "#93c5fd", beam: "#fbbf24", font: 25 },
};
/** So many pixels to a nanometre of the grain. */
const PER_NM = 44;
/** From this brightness on a ray is drawn and spoken of. */
export const STRONG = 0.15;
const RAD = Math.PI / 180;

/** What of the film is recorded: the crystal's turn at which it was begun, and how far it has turned since. */
export interface Exposure {
  from: number;
  swept: number;
}

/** The whole film: the picture after one full turn. */
export const TURN = 360;

/** A ray that leaves the crystal: by how much it is turned off the straight way (to the left above
 *  naught), where on the film it lies, and how bright it is. */
interface Ray {
  leaves: number;
  brightness: number;
}

/** The middle dot's rim, in the film's steps outwards: the first dark ring round a round grain's dot. */
export const middleStep = ({ wavelength_pm, width_nm }: Setup) =>
  Math.min(RINGS, (0.61 * wavelength_pm * RINGS) / (1000 * width_nm));

/** The rays that leave the crystal as it stands, the brightest first; none but the straight one in glass's
 *  speckles, for they belong to no rows. */
export function raysOut(film: Float64Array, setup: Setup, turned: number): Ray[] {
  if (rows(setup.arrangement).length === 0) return [];
  const from = Math.ceil(1.2 * middleStep(setup));
  const found: Ray[] = [];
  for (const side of [1, -1] as const) {
    const seen = detector(film, turned, side);
    for (let r = from; r <= RINGS; r++) {
      const top = seen[r] >= STRONG && seen[r] > (seen[r - 1] ?? 0) && seen[r] >= (seen[r + 1] ?? 0);
      if (top) found.push({ leaves: (side * 2 * Math.asin(r / RINGS)) / RAD, brightness: seen[r] });
    }
  }
  return found.sort((a, b) => b.brightness - a.brightness);
}

/** How a brightness looks: faint dots lifted, as a longer exposure would, from the ground's colour to a cold
 *  white. */
const LOOKS = Array.from({ length: 256 }, (_, i) =>
  [
    [11, 210],
    [17, 230],
    [32, 255],
  ].map(([dark, bright]) => Math.round(dark + ((bright - dark) * i) / 255)),
);
/** The same as the four bytes of a canvas's pixel, red first in memory. */
const PIXELS = Uint32Array.from(LOOKS, ([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0);
const level = (brightness: number) => Math.min(255, Math.round(255 * Math.sqrt(brightness)));

/** For every pixel of the film's square: where in the port's array it is found (−1 beside the film),
 *  and at which turns of the crystal it is met. */
interface Places {
  at: Int32Array;
  left: Float32Array;
  right: Float32Array;
}
let places: Places | null = null;

const SQUARE = 2 * SCENE.rim;

function filmPlaces(): Places {
  if (places) return places;
  const at = new Int32Array(SQUARE * SQUARE).fill(-1);
  const [left, right] = [new Float32Array(SQUARE * SQUARE), new Float32Array(SQUARE * SQUARE)];
  for (let j = 0; j < SQUARE; j++)
    for (let i = 0; i < SQUARE; i++) {
      const [x, y] = [i + 0.5 - SCENE.rim, SCENE.rim - j - 0.5];
      const sine = Math.hypot(x, y) / SCENE.rim;
      if (sine > 1) continue;
      const way = Math.atan2(y, x) / RAD;
      const k = Math.floor((way * SPOKES) / 180 + 0.5 + SPOKES) % SPOKES;
      const n = j * SQUARE + i;
      at[n] = k * (RINGS + 1) + Math.round(sine * RINGS);
      const half = Math.asin(sine) / RAD;
      left[n] = 90 + half - way;
      right[n] = 270 - half - way;
    }
  places = { at, left, right };
  return places;
}

const round = (deg: number) => ((deg % 360) + 360) % 360;

/** The film as recorded so far: a point is there once the turning crystal has sent a ray to it. */
function paintFilm(ctx: CanvasRenderingContext2D, film: Float64Array, { from, swept }: Exposure): void {
  const { at, left, right } = filmPlaces();
  const [x, y] = [SCENE.film - SCENE.rim, SCENE.middle - SCENE.rim];
  const picture = ctx.createImageData(SQUARE, SQUARE);
  const pixels = new Uint32Array(picture.data.buffer).fill(PIXELS[0]);
  for (let n = 0; n < at.length; n++) {
    if (at[n] < 0) continue;
    if (swept < TURN && round(left[n] - from) > swept && round(right[n] - from) > swept) continue;
    pixels[n] = PIXELS[level(film[at[n]])];
  }
  ctx.putImageData(picture, x, y);
}

function circle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, wide = 2): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
}

/** The marks over the film: its rim, where a ray leaves square to the beam, the circle the crystal meets as
 *  it stands, and the dots that lie on it. */
function paintCircle(ctx: CanvasRenderingContext2D, turned: number, rays: Ray[], beam: string): void {
  const { film: x, middle: y, rim } = SCENE;
  circle(ctx, x, y, rim, SCENE.faint);
  ctx.setLineDash([4, 8]);
  circle(ctx, x, y, rim * Math.SQRT1_2, SCENE.faint, 1.5);
  ctx.setLineDash([]);
  const way = turned * RAD;
  ctx.globalAlpha = 0.75;
  circle(ctx, x - (rim / 2) * Math.cos(way), y - (rim / 2) * Math.sin(way), rim / 2, beam, 2);
  ctx.globalAlpha = 1;
  for (const { leaves } of rays) {
    const to = (90 + leaves / 2 - turned) * RAD;
    const s = rim * Math.sin((leaves / 2) * RAD);
    circle(ctx, x + s * Math.cos(to), y - s * Math.sin(to), 11, beam, 3);
  }
}

/** The beam from the left, its waves as far apart as the wave is long on the grain's own scale. */
function paintBeam(ctx: CanvasRenderingContext2D, setup: Setup, beam: string): void {
  const { grain: x, middle: y } = SCENE;
  const half = Math.max(16, 0.5 * setup.width_nm * PER_NM * 0.6);
  const to = x - 0.5 * setup.width_nm * PER_NM - 10;
  const apart = (setup.wavelength_pm / 1000) * PER_NM;
  ctx.strokeStyle = beam;
  ctx.lineWidth = apart < 5 ? 1 : 2;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  if (apart < 100) {
    for (let at = to; at > 8; at -= apart) {
      ctx.moveTo(at, y - half);
      ctx.lineTo(at, y + half);
    }
  } else {
    // A wave far longer than the picture has none of its crests in it: a flat band.
    ctx.fillStyle = beam;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(8, y - half, to - 8, 2 * half);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The grain, turned. */
function paintGrain(ctx: CanvasRenderingContext2D, grain: readonly Atom[], arrangement: Arrangement, turned: number) {
  const [c, s] = [Math.cos(turned * RAD), Math.sin(turned * RAD)];
  const size = arrangement === "graphite" ? 2.4 : 3.6;
  ctx.fillStyle = SCENE.atom;
  ctx.beginPath();
  for (const [u, v] of grain) {
    const x = SCENE.grain + ((u * c - v * s) / 1000) * PER_NM;
    const y = SCENE.middle - ((u * s + v * c) / 1000) * PER_NM;
    ctx.moveTo(x + size, y);
    ctx.arc(x, y, size, 0, 2 * Math.PI);
  }
  ctx.fill();
}

/** The detector round the grain, as bright as the rays it sees; the strong ones are drawn to it. */
function paintDetector(ctx: CanvasRenderingContext2D, film: Float64Array, turned: number, rays: Ray[], beam: string) {
  const { grain: x, middle: y, ring } = SCENE;
  ctx.lineWidth = 14;
  for (const side of [1, -1] as const) {
    const seen = detector(film, turned, side);
    for (let r = 0; r < RINGS; r++) {
      const [from, to] = [r, r + 1].map((step) => -side * 2 * Math.asin(step / RINGS));
      const [red, green, blue] = LOOKS[level(seen[r])];
      ctx.strokeStyle = `rgb(${red},${green},${blue})`;
      ctx.beginPath();
      // A little overlap, so that no gaps of the ground shine through.
      ctx.arc(x, y, ring, from, to - side * 0.006, side === 1);
      ctx.stroke();
    }
  }
  circle(ctx, x, y, ring - 8, SCENE.faint, 1);
  circle(ctx, x, y, ring + 8, SCENE.faint, 1);
  ctx.strokeStyle = beam;
  ctx.setLineDash([2, 7]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + ring - 8, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 4;
  for (const { leaves, brightness } of rays) {
    ctx.globalAlpha = 0.35 + 0.65 * brightness;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (ring - 9) * Math.cos(leaves * RAD), y - (ring - 9) * Math.sin(leaves * RAD));
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** The words on the picture: what the two discs are, the scale, the angle of the brightest ray. */
interface Words {
  grain: string;
  film: string;
  scale: string;
  square: string;
  angle: (deg: number) => string;
}

function paintWords(ctx: CanvasRenderingContext2D, words: Words, spot: Spot | null, ray: Ray | undefined): void {
  const { grain, film, middle, ring, rim, font, height } = SCENE;
  ctx.font = `${font}px system-ui, sans-serif`;
  ctx.fillStyle = SCENE.ink;
  ctx.textAlign = "center";
  ctx.fillText(words.grain, grain, 30);
  ctx.fillText(words.film, film, 30);
  ctx.textAlign = "left";
  ctx.fillRect(14, height - 16, PER_NM, 4);
  ctx.fillText(words.scale, 22 + PER_NM, height - 9);
  // Outside the dashed circle, on the film's dark ground.
  const at = rim * Math.SQRT1_2 + 6;
  ctx.fillStyle = SCENE.ground;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(film + at - 2, middle - font * 0.62, ctx.measureText(words.square).width + 4, font * 1.15);
  ctx.globalAlpha = 1;
  ctx.fillStyle = SCENE.ink;
  ctx.fillText(words.square, film + at, middle + font * 0.35);
  if (!spot || !ray) return;
  const side = ray.leaves * RAD;
  const [x, y] = [grain + (ring + 14) * Math.cos(side), middle - (ring + 14) * Math.sin(side)];
  ctx.textAlign = Math.cos(side) > 0.35 ? "left" : Math.cos(side) < -0.35 ? "right" : "center";
  const text = words.angle(spot.deflection_deg);
  // Beside the ray's end, but never over the film nor off the picture's edge.
  const wide = ctx.measureText(text).width;
  const place = ctx.textAlign === "right" ? Math.max(x, wide + 4) : Math.min(x, film - rim - wide - 6);
  // In the corner below it stays above the scale.
  const lowest = ctx.textAlign === "right" ? height - 36 : height;
  ctx.fillText(text, place, Math.sin(side) > 0 ? y : Math.min(y + font * 0.7, lowest));
}

/** Everything the picture shows. */
export interface Shown {
  setup: Setup;
  grain: readonly Atom[];
  film: Float64Array;
  turned: number;
  record: Exposure;
  rays: Ray[];
  spot: Spot | null;
}

export function paintScene(ctx: CanvasRenderingContext2D, shown: Shown, words: Words): void {
  const { setup, grain, film, turned, record, rays, spot } = shown;
  const beam = setup.wavelength_pm === GREEN_PM ? css(onScreen(laserColour(GREEN_PM / 1000))) : SCENE.beam;
  ctx.fillStyle = SCENE.ground;
  ctx.fillRect(0, 0, SCENE.width, SCENE.height);
  paintFilm(ctx, film, record);
  paintCircle(ctx, turned, rays, beam);
  paintDetector(ctx, film, turned, rays, beam);
  paintBeam(ctx, setup, beam);
  paintGrain(ctx, grain, setup.arrangement, turned);
  // The angle stands at the ray it is of, which for a dot asked for need not be the brightest.
  const off = (ray: Ray) => Math.abs(Math.abs(ray.leaves) - (spot?.deflection_deg ?? 0));
  const said = rays.reduce<Ray | undefined>((best, ray) => (best && off(best) <= off(ray) ? best : ray), undefined);
  paintWords(ctx, words, spot, said);
}
