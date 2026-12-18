/**
 * A permanent-magnet DC machine, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/dc_machine.py` — its EMF `k·ω`, the
 * current it drives through a resistance, its terminals' voltage, the torque
 * its shaft needs, and the speed that takes a given shaft power; as a motor,
 * the current a voltage drives, the voltage it needs and the torque it gives —
 * held to it by `simulate.test.ts`.
 *
 * Shared, as the engine's module is: the generator of power from the legs
 * (`pedal.ts`) and the motor of the solar cells in a row (`solar.ts`, its
 * current `(V − k·ω)/R`, its voltage and its shaft). A relation an exhibit
 * needs is added in Python first, then here.
 */

/** The engine's `DcMachine`: its constant (V·s, N·m/A), its winding's resistance, its friction torque. */
export interface DcMachine {
  k_v_s: number;
  resistance_ohm: number;
  friction_nm: number;
}

const finite = (x: number) => Number.isFinite(x);

function checkSpeed(speed: number): void {
  if (!(finite(speed) && speed >= 0)) throw new Error("the machine turns forwards, at naught or more");
}

function checkLoad(load: number | null): void {
  if (load !== null && !(finite(load) && load > 0))
    throw new Error("a load is a resistance of more than naught, or none");
}

/** `E = k·ω`: the voltage the turning machine makes. */
export function emfV(m: DcMachine, speed: number): number {
  checkSpeed(speed);
  return m.k_v_s * speed;
}

/** `I = E/(R + R_L)`: the current a generator drives through a load; naught with nothing connected. */
export function currentA(m: DcMachine, speed: number, load: number | null): number {
  checkLoad(load);
  const e = emfV(m, speed);
  return load === null ? 0 : e / (m.resistance_ohm + load);
}

/** `V = E − I·R`: the generator's terminals, the winding's drop taken off. */
export function terminalV(m: DcMachine, speed: number, current: number): number {
  return emfV(m, speed) - current * m.resistance_ohm;
}

/** `τ = k·I + τ_f`: the torque a generator's shaft needs; the friction only while it turns. */
export function shaftNm(m: DcMachine, speed: number, current: number): number {
  checkSpeed(speed);
  return m.k_v_s * current + (speed > 0 ? m.friction_nm : 0);
}

/** The speed at which a generator on `load` takes `shaftW` at its shaft:
 *  the root of `k²·ω²/(R + R_L) + τ_f·ω = P`; with nothing connected `P/τ_f`. */
export function speedFor(m: DcMachine, load: number | null, shaftW: number): number {
  checkLoad(load);
  if (!(finite(shaftW) && shaftW >= 0)) throw new Error("a shaft's power is naught or more");
  const tf = m.friction_nm;
  if (shaftW === 0) return 0;
  if (load === null) return tf > 0 ? shaftW / tf : Infinity;
  const a = m.k_v_s ** 2 / (m.resistance_ohm + load);
  return (2 * shaftW) / (tf + Math.sqrt(tf * tf + 4 * a * shaftW));
}

/** `I = (V − k·ω)/R`: the current a source of `volts` drives through the motor turning at `speed`. */
export function motorCurrentA(m: DcMachine, volts: number, speed: number): number {
  if (!finite(volts)) throw new Error("a voltage is a finite number");
  return (volts - emfV(m, speed)) / m.resistance_ohm;
}

/** `V = k·ω + I·R`: the voltage at the terminals of a motor turning at `speed` with `current` through it. */
export function motorV(m: DcMachine, speed: number, current: number): number {
  return emfV(m, speed) + current * m.resistance_ohm;
}

/** `τ = k·I − τ_f`: the torque a motor carrying `current` gives its load; at or below naught it stands. */
export function motorShaftNm(m: DcMachine, current: number): number {
  if (!finite(current)) throw new Error("a current is a finite number");
  return m.k_v_s * current - m.friction_nm;
}
