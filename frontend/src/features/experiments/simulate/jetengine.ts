/**
 * What a jet engine pushes against, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/jet_reaction.py` — the air through the engine, how
 * fast it leaves, the push and what becomes of the power — held to it by `simulate.test.ts`.
 *
 * Why here: the drawing, the bar and the chart follow the sliders at once. Closed forms, no time
 * loop; the dots of air in the drawing move in the drawing alone. A change to the model is made
 * in Python first.
 */

export const POUND_KG = 0.45359237;
export const G_M_S2 = 9.80665;
export const THRUST_LBF = 25_000;
export const AIR_LB_S = 852;
export const BYPASS = 6;
export const SFC_LB = 0.33;
export const CORE_KG_S = (AIR_LB_S * POUND_KG) / (1 + BYPASS);
export const FUEL_KG_S = (SFC_LB * THRUST_LBF * POUND_KG) / 3600;
export const JET_J_PER_KG = (THRUST_LBF * POUND_KG * G_M_S2) ** 2 / (2 * AIR_LB_S * POUND_KG * FUEL_KG_S);

/** The data file's engines: name, bypass ratio, fuel at take-off, lb an hour for each lbf; the page's own first. */
export const ENGINES = [
  ["CFM56-5A1", 6.0, 0.33],
  ["CFM56-3C1", 4.8, 0.33],
  ["CFM56-5C2", 6.4, 0.32],
  ["V2500-A1", 5.4, 0.35],
  ["V2522-A5", 5.0, 0.34],
  ["V2533-A5", 4.6, 0.37],
  ["V2525-D5", 4.8, 0.36],
  ["CF6-80A2", 4.66, 0.35],
  ["CF6-80C2-A5", 5.05, 0.34],
  ["CF6-80C2-B1F", 5.15, 0.32],
  ["CF6-80C2-B2", 5.31, 0.32],
  ["CF6-80E1A2", 5.3, 0.33],
  ["JT8D-219", 1.77, 0.519],
  ["PW2037", 6.0, 0.33],
  ["PW4052", 4.85, 0.351],
  ["PW4056", 4.85, 0.359],
  ["PW4152", 4.85, 0.348],
  ["Tay 611", 3.04, 0.43],
  ["Tay 651", 3.07, 0.45],
  ["BR710", 4.0, 0.39],
  ["BR715-55", 4.7, 0.37],
] as const;

/** The engine's `Setup`: how many times as much air goes round the core as through it, the speed, the fuel. */
export interface Setup {
  bypass: number;
  speed_km_h: number;
  fuel_kg_s: number;
}

/** The engine's `JetFigures`. */
export interface JetFigures {
  air_kg_s: number;
  in_m_s: number;
  out_m_s: number;
  thrust_n: number;
  jet_w: number;
  push_w: number;
  wake_w: number;
  share: number;
  sfc_g_kn_s: number;
  bare_n: number;
}

const within = (x: number, lo: number, hi: number) => x >= lo && x <= hi;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!within(s.bypass, 0, 15)) throw new Error("the bypass ratio is 0 to 15");
  if (!within(s.speed_km_h, 0, 1000)) throw new Error("the speed is 0 to 1000 km/h");
  if (!within(s.fuel_kg_s, 0.2, 1.2)) throw new Error("the fuel is 0.2 to 1.2 kg/s");
}

/** How fast air leaves that has been given a power. */
const outMs = (airKgS: number, inMs: number, jetW: number) => Math.sqrt(inMs ** 2 + (2 * jetW) / airKgS);

/** All the page says of a setup. */
export function figures(s: Setup): JetFigures {
  checkSetup(s);
  const speed = s.speed_km_h / 3.6;
  const jet = s.fuel_kg_s * JET_J_PER_KG;
  const air = CORE_KG_S * (1 + s.bypass);
  const out = outMs(air, speed, jet);
  const thrust = air * (out - speed);
  const push = thrust * speed;
  return {
    air_kg_s: air,
    in_m_s: speed,
    out_m_s: out,
    thrust_n: thrust,
    jet_w: jet,
    push_w: push,
    wake_w: (air * (out - speed) ** 2) / 2,
    share: push / jet,
    sfc_g_kn_s: (s.fuel_kg_s / thrust) * 1e6,
    bare_n: CORE_KG_S * (outMs(CORE_KG_S, speed, jet) - speed),
  };
}
