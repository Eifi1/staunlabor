/**
 * The car on its way, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/driving_energy.py`: the tyres' and the
 * air's force at a steady speed, what they and the rest cost over 100 km, the
 * speed at which the two cost alike and the one with the least current, held to
 * it by `simulate.test.ts`.
 *
 * Why here: the reader drives with a slider while the air flows past, and the
 * drawing, the bar and the chart follow at once. Not ported: the page's start,
 * which comes with the defaults, and the measured figures only the text names.
 * A change to the model is made in Python first.
 */

export const AIR_KG_M3 = 1.2041;
export const GRAVITY = 9.81;
export const ROLLING = 0.01;
export const DRIVE = 0.825;
export const N_PER_KWH = 36;
export const SPEED_KM_H = [10, 200] as const;
export const WIND_KM_H = [-30, 60] as const;
export const DRAG_M2 = [0.3, 1.5] as const;
export const MASS_KG = [500, 4000] as const;
export const AUX_KW = [0, 8] as const;
export const HALVINGS = 50;

/** The engine's `Car`: its speed, the wind from ahead, drag area, mass with the driver, the power besides. */
export interface Car {
  speed_km_h: number;
  wind_km_h: number;
  drag_m2: number;
  mass_kg: number;
  aux_kw: number;
}

/** The engine's `CruisingFigures`. */
export interface CruisingFigures {
  air_km_h: number;
  tyres_n: number;
  air_n: number;
  air_share: number;
  wheels_kw: number;
  air_kw: number;
  tyres_kwh: number;
  air_kwh: number;
  drive_kwh: number;
  aux_kwh: number;
  total_kwh: number;
  wind_kwh: number;
  minutes: number;
  equal_km_h: number | null;
  best_km_h: number | null;
}

/** The engine's `Car.__post_init__`: the same bounds, the same refusals. */
function checkCar(car: Car): void {
  const bounded = [
    ["the speed in km/h", car.speed_km_h, SPEED_KM_H],
    ["the wind in km/h", car.wind_km_h, WIND_KM_H],
    ["the drag area in square metres", car.drag_m2, DRAG_M2],
    ["the mass in kilograms", car.mass_kg, MASS_KG],
    ["the power besides in kilowatts", car.aux_kw, AUX_KW],
  ] as const;
  for (const [name, value, [low, high]] of bounded) {
    if (!(value >= low && value <= high)) throw new Error(`${name} is ${low} to ${high}`);
  }
}

/** The tyres' force, N. */
export function tyresN(car: Car): number {
  return ROLLING * car.mass_kg * GRAVITY;
}

/** The air's force against the car, N; below naught, it pushes. */
export function airN(car: Car): number {
  const against = (car.speed_km_h + car.wind_km_h) / 3.6;
  return 0.5 * AIR_KG_M3 * car.drag_m2 * against * Math.abs(against);
}

function totalKwh(car: Car): number {
  return (tyresN(car) + airN(car)) / N_PER_KWH / DRIVE + (car.aux_kw * 100) / car.speed_km_h;
}

function equalKmH(car: Car): number | null {
  const speed = 3.6 * Math.sqrt((2 * tyresN(car)) / (AIR_KG_M3 * car.drag_m2)) - car.wind_km_h;
  return speed >= SPEED_KM_H[0] && speed <= SPEED_KM_H[1] ? speed : null;
}

function steeper(car: Car): number {
  const speed = car.speed_km_h / 3.6;
  const against = Math.abs(car.speed_km_h + car.wind_km_h) / 3.6;
  return AIR_KG_M3 * car.drag_m2 * against * speed ** 2 - DRIVE * 1000 * car.aux_kw;
}

function bestKmH(car: Car): number | null {
  const [low, high] = SPEED_KM_H;
  let best: number = low;
  let least = totalKwh({ ...car, speed_km_h: low });
  for (let v = low + 1; v <= high; v += 1) {
    const total = totalKwh({ ...car, speed_km_h: v });
    if (total < least) {
      best = v;
      least = total;
    }
  }
  if (best === low || best === high) return null;
  let a = best - 1;
  let b = best + 1;
  for (let i = 0; i < HALVINGS; i += 1) {
    const middle = (a + b) / 2;
    if (steeper({ ...car, speed_km_h: middle }) < 0) a = middle;
    else b = middle;
  }
  return (a + b) / 2;
}

/** What 100 km cost, kWh: for the tyres, the air, lost in the drive, besides. */
export function costs(car: Car): Pick<CruisingFigures, "tyres_kwh" | "air_kwh" | "drive_kwh" | "aux_kwh"> {
  const tyres = tyresN(car);
  const air = airN(car);
  return {
    tyres_kwh: tyres / N_PER_KWH,
    air_kwh: air / N_PER_KWH,
    drive_kwh: ((tyres + air) / N_PER_KWH) * (1 / DRIVE - 1),
    aux_kwh: (car.aux_kw * 100) / car.speed_km_h,
  };
}

/** The engine's `figures`: the page's numbers for one car on its way. */
export function figures(car: Car): CruisingFigures {
  checkCar(car);
  const tyres = tyresN(car);
  const air = airN(car);
  const wheels = tyres + air;
  const speed = car.speed_km_h / 3.6;
  const total = totalKwh(car);
  return {
    air_km_h: car.speed_km_h + car.wind_km_h,
    tyres_n: tyres,
    air_n: air,
    air_share: air / wheels,
    wheels_kw: (wheels * speed) / 1000,
    air_kw: (air * speed) / 1000,
    ...costs(car),
    total_kwh: total,
    wind_kwh: total - totalKwh({ ...car, wind_km_h: 0 }),
    minutes: 6000 / car.speed_km_h,
    equal_km_h: equalKmH(car),
    best_km_h: bestKmH(car),
  };
}
