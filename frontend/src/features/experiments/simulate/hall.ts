/**
 * The current that steps aside, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/hall_effect.py` — the four strips, the
 * voltage from edge to edge and the page's figures — held to it by
 * `simulate.test.ts`.
 *
 * Why here: the needle and the charges on the edges follow the sliders at once.
 * Closed forms, no time loop; how fast the drawn charges drift is the picture's.
 * A change to the model is made in Python first.
 */

export const ELEMENTARY_C = 1.602176634e-19;

export type StripName = "copper" | "zinc" | "n_germanium" | "p_germanium";

/** The engine's `Strip`. */
interface Strip {
  hall_m3_c: number;
  length_mm: number;
  width_mm: number;
  thickness_um: number;
  usual_a: number;
  most_a: number;
}

const strip = (
  hall_m3_c: number,
  length_mm: number,
  width_mm: number,
  thickness_um: number,
  usual_a: number,
  most_a: number,
): Strip => ({ hall_m3_c, length_mm, width_mm, thickness_um, usual_a, most_a });

export const STRIPS: Readonly<Record<StripName, Strip>> = {
  copper: strip(-0.54e-10, 35, 25, 18, 12, 20),
  zinc: strip(0.33e-10, 35, 25, 25, 12, 20),
  n_germanium: strip(-4.8e-3, 20, 10, 1000, 0.03, 0.03),
  p_germanium: strip(4.17e-3, 20, 10, 1000, 0.03, 0.03),
};

/** The engine's `Setup`: the strip, the current to the right, the field away from the reader, the thickness. */
export interface Setup {
  strip: StripName;
  current_a: number;
  field_mt: number;
  thickness_um: number;
}

/** The engine's `HallFigures`. */
export interface HallFigures {
  voltage_v: number;
  charge: number;
  drift_m_s: number;
  along_s: number;
  carriers_m3: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!Object.hasOwn(STRIPS, s.strip)) throw new Error("the strip is copper, zinc, n_germanium or p_germanium");
  if (!within(s.current_a, 0.0001, STRIPS[s.strip].most_a)) {
    throw new Error("the current is 0.1 mA to the most this strip bears");
  }
  if (!within(s.field_mt, -300, 300)) throw new Error("the field is -300 to 300 mT");
  if (!within(s.thickness_um, 5, 1000)) throw new Error("the strip is 5 to 1000 micrometres thick");
}

export function voltage(s: Setup, fieldMt: number): number {
  return (STRIPS[s.strip].hall_m3_c * s.current_a * (fieldMt / 1000)) / (s.thickness_um * 1e-6);
}

export function figures(s: Setup): HallFigures {
  checkSetup(s);
  const here = STRIPS[s.strip];
  const size = Math.abs(here.hall_m3_c);
  const drift = (size * s.current_a) / (here.width_mm * 1e-3 * s.thickness_um * 1e-6);
  return {
    voltage_v: voltage(s, s.field_mt),
    charge: here.hall_m3_c > 0 ? 1 : -1,
    drift_m_s: drift,
    along_s: (here.length_mm * 1e-3) / drift,
    carriers_m3: 1 / (size * ELEMENTARY_C),
  };
}
