/**
 * The bungee rope's drawn line, from the bridge to the jumper's feet: a loop
 * beside the jumper while it is slack, straight once it is taut.
 *
 * Apart from `bungee-views.tsx` so that a test can hold it to one thing: it
 * hangs from the same point throughout, and the loop closes without a jump
 * (it used to hang a little to the left while slack; Marcel, 2026-12-27).
 */

/** Half the open loop's width: just clear of the drawn arms. */
export const LOOP_HALF_WIDTH = 9;
/** The loop narrows once its bend is nearer to the feet than this. */
const NARROWS_BELOW = 24;

/** Half the loop's width with its bend `drop` below the feet: open, then narrowing to nothing as the rope straightens. */
export const loopHalfWidth = (drop: number) => LOOP_HALF_WIDTH * Math.min(1, Math.max(drop, 0) / NARROWS_BELOW);

/** The path from the bridge at (`x`, `top`) to the feet at (`x`, `feet`), its bend `drop` below them: half the slack. */
export function ropePath(x: number, top: number, feet: number, drop: number): string {
  if (drop <= 0) return `M${x},${top} L${x},${feet}`;
  const w = loopHalfWidth(drop);
  const shoulder = feet + drop / 3;
  const turn = feet + drop - Math.min(w, drop / 3);
  // A cubic reaches three quarters of the way to its handles.
  const handle = turn + (4 / 3) * (feet + drop - turn);
  const half = (top + shoulder) / 2;
  const knee = (feet + shoulder) / 2;
  const points = (...p: number[]) => p.map((v) => v.toFixed(2)).join(" ");
  return [
    `M${x},${top}`,
    `C${points(x, half, x - w, half, x - w, shoulder)}`,
    `L${points(x - w, turn)}`,
    `C${points(x - w, handle, x + w, handle, x + w, turn)}`,
    `L${points(x + w, shoulder)}`,
    `C${points(x + w, knee, x, knee, x, feet)}`,
  ].join(" ");
}
