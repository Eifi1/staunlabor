/**
 * Where the crystals of the ice cream's drawing lie: `crystalsIn`. Not the model: the engine knows only their number and mean size, and this
 * file spreads that many over a square, so that the picture ages as the ice cream does. The large ones stay where they are, the smallest dwindle
 * and vanish one after another. Nothing here is drawn by chance: the same number gives the same picture.
 */

/** The side of the square under the microscope, µm. */
export const WINDOW_UM = 400;
/** More than the finest ice cream on the page has in the square. */
const MOST = 320;
/** How a crystal's size goes with its rank, counted from the smallest. */
const SPREAD = 0.3;

export interface Crystal {
  x: number;
  y: number;
  /** The radius, µm. */
  r: number;
}

/** The square of the distance between two places on the unit square, whose opposite edges meet. */
function apart(a: readonly [number, number], b: readonly [number, number]): number {
  const dx = Math.abs(a[0] - b[0]);
  const dy = Math.abs(a[1] - b[1]);
  return Math.min(dx, 1 - dx) ** 2 + Math.min(dy, 1 - dy) ** 2;
}

/**
 * `MOST` places on the unit square in such an order that the first few of them, however many, lie evenly: from an even spread the most crowded
 * place is taken out again and again, and the last one taken comes first.
 */
function placesInOrder(): [number, number][] {
  const left = Array.from({ length: MOST }, (_, i): [number, number] => [
    (0.5 + i * 0.7548776662466927) % 1,
    (0.5 + i * 0.5698402909980532) % 1,
  ]);
  const push = (a: readonly [number, number], b: readonly [number, number]) => apart(a, b) ** -2;
  const crowded = left.map((a) => left.reduce((sum, b) => (a === b ? sum : sum + push(a, b)), 0));
  const taken: [number, number][] = [];
  while (left.length > 0) {
    const most = crowded.indexOf(Math.max(...crowded));
    const [gone] = left.splice(most, 1);
    crowded.splice(most, 1);
    left.forEach((place, i) => {
      crowded[i] -= push(place, gone);
    });
    taken.push(gone);
  }
  return taken.reverse();
}

let places: [number, number][] | undefined;

/**
 * The crystals in the square: as many as cover `share` of it with discs of the mean size `coldUm`, drawn at the size they have now, `sizeUm`.
 * Their number is a fraction: the smallest crystal is the one that is just vanishing.
 */
export function crystalsIn(share: number, coldUm: number, sizeUm: number): Crystal[] {
  const inOrder = (places ??= placesInOrder());
  const count = Math.min(MOST, (share * WINDOW_UM ** 2) / ((Math.PI / 4) * coldUm ** 2));
  // Ranks from the largest, 1, to the one just vanishing, near 0; scaled so that the discs cover what they should.
  const sizes = inOrder.slice(0, Math.ceil(count)).map((_, i) => ((count - i) / count) ** SPREAD);
  const scale = Math.sqrt(count / sizes.reduce((sum, size) => sum + size ** 2, 0));
  return sizes.map((size, i) => ({
    x: inOrder[i][0] * WINDOW_UM,
    y: inOrder[i][1] * WINDOW_UM,
    r: (sizeUm / 2) * scale * size,
  }));
}
