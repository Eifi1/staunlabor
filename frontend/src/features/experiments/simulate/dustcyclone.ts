/**
 * The vacuum cleaner without a bag, in the browser: a port of `backend/staunlabor/domain/experiments/dust_cyclone.py` — how fast the air
 * whirls, the size of which half is caught, the share caught and the pressure it costs — held to it by `simulate.test.ts`.
 *
 * Why here: the grains change their way while the reader changes the cyclone. A change to the model is made in Python first.
 */

const VISCOSITY = 1.849e-5;
const AIR_KG_M3 = 1.184;
const G0 = 9.80665;
const HEADS = 20 * 0.5 * Math.cbrt(0.625 / (4 * 2 * 0.25));
const FASTEST = 100;

/** The turns the air makes on its way down. */
export const TURNS = 6;
export const GRAIN_UM = [0.5, 100] as const;
export const CYCLONES = [1, 24] as const;
export const WIDE_CM = [2, 50] as const;
export const AIR_L_S = [5, 600] as const;
export const DUST_KG_M3 = [500, 3000] as const;

/** The engine's `Setup`: a grain's size, µm, how many cyclones, how wide each, cm, the air through all of them, L/s, the dust's
 *  density, kg/m³. */
export interface Setup {
  grain_um: number;
  cyclones: number;
  wide_cm: number;
  air_l_s: number;
  dust_kg_m3: number;
}

/** The engine's `Figures`. */
export interface DustcycloneFigures {
  state: "works" | "calm" | "gale";
  speed_m_s: number;
  pull_g: number;
  cut_um: number | null;
  caught: number | null;
  turns: number | null;
  pressure_pa: number | null;
  power_w: number | null;
}

const inside = (v: number, low: number, high: number) => v >= low && v <= high;

/** The engine's `Setup.__post_init__`: the same bounds, the same refusals. */
function checkSetup(s: Setup): void {
  if (!inside(s.grain_um, ...GRAIN_UM)) throw new Error("a grain is 0.5 to 100 µm across");
  if (!Number.isInteger(s.cyclones) || !inside(s.cyclones, ...CYCLONES))
    throw new Error("there are 1 to 24 whole cyclones");
  if (!inside(s.wide_cm, ...WIDE_CM)) throw new Error("a cyclone is 2 to 50 cm across");
  if (!inside(s.air_l_s, ...AIR_L_S)) throw new Error("the fan draws 5 to 600 litres a second");
  if (!inside(s.dust_kg_m3, ...DUST_KG_M3)) throw new Error("the dust has 500 to 3000 kg in a cubic metre");
}

const speedOf = (s: Setup) => ((s.air_l_s / 1000 / s.cyclones) * 8) / (s.wide_cm / 100) ** 2;

function cutUm(s: Setup, speed: number): number {
  const inlet = s.wide_cm / 100 / 4;
  return 1e6 * Math.sqrt((9 * VISCOSITY * inlet) / (2 * Math.PI * TURNS * speed * (s.dust_kg_m3 - AIR_KG_M3)));
}

/** The engine's `figures`: the page's numbers for one row of cyclones and one size of grain. */
export function figures(s: Setup): DustcycloneFigures {
  checkSetup(s);
  const speed = speedOf(s);
  const pull = speed ** 2 / (s.wide_cm / 200) / G0;
  if (speed > FASTEST || pull < 1) {
    return {
      state: speed > FASTEST ? "gale" : "calm",
      speed_m_s: speed,
      pull_g: pull,
      cut_um: null,
      caught: null,
      turns: null,
      pressure_pa: null,
      power_w: null,
    };
  }
  const cut = cutUm(s, speed);
  const pressure = (HEADS * AIR_KG_M3 * speed ** 2) / 2;
  return {
    state: "works",
    speed_m_s: speed,
    pull_g: pull,
    cut_um: cut,
    caught: 1 / (1 + (cut / s.grain_um) ** 2),
    turns: TURNS * (cut / s.grain_um) ** 2,
    pressure_pa: pressure,
    power_w: (pressure * s.air_l_s) / 1000,
  };
}
