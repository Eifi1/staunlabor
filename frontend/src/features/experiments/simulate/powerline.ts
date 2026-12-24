/**
 * The power line (the page `powerline`), in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/high_voltage.py` — the wire's resistance,
 * the share it takes, the most that gets over it, the voltage and the current that
 * arrive, the heat of a metre, the bird's feet and the aluminium a small loss would
 * need — held to it by `simulate.test.ts`.
 *
 * Why here: the visitor moves the sliders, and the drawing follows at once. Closed
 * forms, no time loop. Not ported: the exhibit's line, which the page takes from the
 * defaults. A change to the model is made in Python first.
 */

export const WIRE_MM2 = 243.05;
export const WIRE_OHM_KM = 0.1188;
export const WIRE_A = 645;
export const HOT_W_M = (WIRE_A ** 2 * WIRE_OHM_KM) / 1000;
export const FAIR_SHARE = 0.05;
export const FEET_M = 0.05;

/** The engine's `Line`: the voltage between two wires at the station, what the town asks for, the length, a wire's resistance. */
export interface Line {
  voltage_v: number;
  power_w: number;
  length_km: number;
  ohm_per_km: number;
}

/** The engine's `LineFigures`: what is `null` has no value where the town's power does not arrive. */
export interface LineFigures {
  resistance_ohm: number;
  limit_w: number;
  least_v: number;
  simple_share: number;
  arrives: boolean;
  lost_share: number | null;
  arriving_v: number | null;
  current_a: number | null;
  station_w: number | null;
  lost_w: number | null;
  heat_w_m: number | null;
  hot: boolean;
  bird_mv: number | null;
  needed_mm2: number;
  needed_mm: number;
}

const within = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi;

/** The engine's `Line.__post_init__`: the same bounds, the same refusals. */
function checkLine(line: Line): void {
  if (!within(line.voltage_v, 10, 2e6)) throw new Error("the voltage is 10 V to 2 million volts");
  if (!within(line.power_w, 1, 1e10)) throw new Error("the town asks for 1 W to 10 GW");
  if (!within(line.length_km, 0.01, 2000)) throw new Error("the line is 10 m to 2000 km long");
  if (!within(line.ohm_per_km, 0.001, 100)) throw new Error("a wire has 0.001 to 100 ohms a kilometre");
}

/** Only here, for the trick's drawing: the resistance of a wire with `areaMm2` of aluminium. */
export function ohmPerKmOf(areaMm2: number): number {
  if (!(Number.isFinite(areaMm2) && areaMm2 > 0)) throw new Error("a wire has some aluminium");
  return (WIRE_OHM_KM * WIRE_MM2) / areaMm2;
}

const resistanceOhm = (line: Line) => line.ohm_per_km * line.length_km;
const simpleShare = (line: Line) => (line.power_w * resistanceOhm(line)) / line.voltage_v ** 2;
const limitW = (line: Line) => line.voltage_v ** 2 / (4 * resistanceOhm(line));
const leastV = (line: Line) => 2 * Math.sqrt(line.power_w * resistanceOhm(line));

/** The engine's `lost_share`: the share of the station's power the wires take, `null` where the town's cannot arrive. */
export function lostShare(line: Line): number | null {
  const x = simpleShare(line);
  if (4 * x > 1) return null;
  return (2 * x) / (1 + Math.sqrt(1 - 4 * x));
}

function neededMm2(line: Line): number {
  const ohm = (FAIR_SHARE * (1 - FAIR_SHARE) * line.voltage_v ** 2) / line.power_w;
  return (WIRE_OHM_KM * WIRE_MM2 * line.length_km) / ohm;
}

/** What only a line that carries the town's power has. */
function carried(line: Line, share: number) {
  const arriving = line.voltage_v * (1 - share);
  const current = line.power_w / (Math.sqrt(3) * arriving);
  const station = line.power_w / (1 - share);
  return {
    arriving_v: arriving,
    current_a: current,
    station_w: station,
    lost_w: station * share,
    heat_w_m: (current ** 2 * line.ohm_per_km) / 1000,
    bird_mv: current * line.ohm_per_km * FEET_M,
  };
}

const NOTHING = {
  arriving_v: null,
  current_a: null,
  station_w: null,
  lost_w: null,
  heat_w_m: null,
  bird_mv: null,
} as const;

export function figures(line: Line): LineFigures {
  checkLine(line);
  const share = lostShare(line);
  const area = neededMm2(line);
  const there = share === null ? NOTHING : carried(line, share);
  return {
    resistance_ohm: resistanceOhm(line),
    limit_w: limitW(line),
    least_v: leastV(line),
    simple_share: simpleShare(line),
    arrives: share !== null,
    lost_share: share,
    ...there,
    hot: there.heat_w_m !== null && there.heat_w_m > HOT_W_M,
    needed_mm2: area,
    needed_mm: 2 * Math.sqrt(area / Math.PI),
  };
}
