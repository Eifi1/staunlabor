/**
 * The gecko on the pane, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/gecko_foot.py` — what a foot holds
 * whose sole is divided into so many tips, and the page's figures — held to it
 * by `simulate.test.ts`.
 *
 * Why here: the gecko hangs or falls as the sliders move. Closed forms, no
 * time loop; how it falls is the picture's. A change to the model is made in
 * Python first.
 */

export const G0 = 9.80665;
export const ADHESION_J_M2 = 0.055;
export const SOLE_M2 = 1.0e-4;
export const GECKO_KG = 0.07;
export const GECKO_TIPS = 2.5e8;
export const MOST_TIPS = 1.0e10;
export const MOST_LOAD_KG = 5.0;

/** The engine's `Setup`. */
export interface Setup {
  tips: number;
  load_kg: number;
  touching_pct: number;
}

/** The engine's `GeckoFigures`. */
export interface GeckoFigures {
  tip_width_m: number;
  foot_n: number;
  weight_n: number;
  holds: boolean;
  carries_kg: number;
  needed_tips: number;
}

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!(Number.isFinite(s.tips) && s.tips >= 1 && s.tips <= MOST_TIPS)) {
    throw new Error("the sole is divided into 1 to 10 000 million tips");
  }
  if (!(Number.isFinite(s.load_kg) && s.load_kg >= 0 && s.load_kg <= MOST_LOAD_KG)) {
    throw new Error("the load is naught to 5 kg");
  }
  if (!(Number.isFinite(s.touching_pct) && s.touching_pct >= 1 && s.touching_pct <= 100)) {
    throw new Error("1 to 100 per cent of the tips touch");
  }
}

export function footForce(tips: number, touchingPct: number): number {
  const radius = Math.sqrt(SOLE_M2 / (tips * Math.PI));
  return (touchingPct / 100) * tips * 1.5 * Math.PI * ADHESION_J_M2 * radius;
}

export function figures(s: Setup): GeckoFigures {
  checkSetup(s);
  const foot = footForce(s.tips, s.touching_pct);
  const weight = (GECKO_KG + s.load_kg) * G0;
  return {
    tip_width_m: 2 * Math.sqrt(SOLE_M2 / (s.tips * Math.PI)),
    foot_n: foot,
    weight_n: weight,
    holds: foot >= weight,
    carries_kg: foot / G0,
    needed_tips: (weight / footForce(1, s.touching_pct)) ** 2,
  };
}
