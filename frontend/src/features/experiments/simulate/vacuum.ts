/**
 * The bell under the glass, in the browser: a line-for-line port of
 * `backend/staunlabor/domain/experiments/bell_vacuum.py` — the air left in the
 * jar, its density and impedance at an unchanged speed of sound, the bell's
 * share of power into it, the glass's share passed on, the air's own loss over
 * the 10 cm to the glass, the rarefaction parameter and the free path, the
 * mount's share and the two paths added as powers, how far off the bell is
 * heard and the page's figures — held to it by `simulate.test.ts`.
 *
 * Why here: the reader pumps and the drawing, the meter and the chart follow at
 * once, frame by frame. Closed forms, no time loop. Not ported: the page's
 * start, which it takes from the defaults. A change to the model is made in
 * Python first.
 */

export const FULL_PA = 101_325.0;
export const AIR_K = 293.15;
export const GAS_J_KG_K = 287.0500676;
export const GAMMA = 7 / 5;
export const VISCOSITY_A = 2.791e-7;
export const VISCOSITY_B = 0.7355;
export const CLASSICAL = 1.84e-11;
export const REFERENCE_K = 293.15;
export const NEPER_DB = 20 / Math.log(10);
export const BELL_HZ = 2000.0;
export const GAP_M = 0.1;
export const GLASS_M = 0.006;
export const GLASS_KG_M3 = 2520.0;
export const PAD_HZ = 25.0;
export const PAD_DAMPING = 0.1;
export const STICK_SHARE = 1.0;
export const HEARD_FULL_M = 30 * 0.9144;
export const CONTINUUM_R = 10.0;
export const LOWEST_PA = 1e-3;
export const MOUNTS = ["stick", "foam"] as const;

export type Mount = (typeof MOUNTS)[number];

/** The engine's `BellJar`: the air left in the jar and what holds the bell. */
export interface BellJar {
  pressure_pa: number;
  mount: Mount;
}

/** The engine's `VacuumFigures`. */
export interface VacuumFigures {
  pressure_pa: number;
  share: number;
  density_kg_m3: number;
  speed_m_s: number;
  wavelength_m: number;
  radiated_db: number;
  glass_db: number;
  absorption_db: number;
  air_db: number;
  mount_db: number;
  level_db: number;
  heard_m: number;
  glass_loss_db: number;
  free_path_m: number;
  rarefaction: number;
  continuum_pa: number;
  crossing_pa: number;
}

function checkPressure(p: number): void {
  if (!(Number.isFinite(p) && LOWEST_PA <= p && p <= FULL_PA))
    throw new Error("the jar holds 0.001 Pa to 101325 Pa of air");
}

function checkMount(mount: string): void {
  if (!(MOUNTS as readonly string[]).includes(mount)) throw new Error("the bell stands on a stick or on foam");
}

/** `ω = 2π·f`: the bell's ring, rad/s. */
export function omega(): number {
  return 2 * Math.PI * BELL_HZ;
}

/** `μ = 2.791·10⁻⁷·T^0.7355`: the air's viscosity, whatever its pressure. */
export function viscosityPaS(): number {
  return VISCOSITY_A * AIR_K ** VISCOSITY_B;
}

/** `ρ = p/(R_s·T)`: the air left in the jar. */
export function densityKgM3(p: number): number {
  checkPressure(p);
  return p / (GAS_J_KG_K * AIR_K);
}

/** `c = √(γ·R_s·T)`: the speed of sound, the same at every pressure. */
export function speedMS(): number {
  return Math.sqrt(GAMMA * GAS_J_KG_K * AIR_K);
}

/** `z = ρ·c`: the air's characteristic impedance, Pa·s/m. */
export function impedance(p: number): number {
  return densityKgM3(p) * speedMS();
}

/** `M`: the glass's mass a square metre. */
export function surfaceKgM2(): number {
  return GLASS_KG_M3 * GLASS_M;
}

/** `τ = 4·z·z₀/((z + z₀)² + (ω·M)²)`: the share of the sound meeting the glass that it passes outside. */
export function glassShare(p: number): number {
  const z = impedance(p);
  const z0 = impedance(FULL_PA);
  return (4 * z * z0) / ((z + z0) ** 2 + (omega() * surfaceKgM2()) ** 2);
}

/** `α = 1.84·10⁻¹¹·(p_r/p)·√(T/T₀)·f²`: the air's own loss, nepers a metre. */
export function absorptionNpM(p: number): number {
  checkPressure(p);
  return CLASSICAL * (FULL_PA / p) * Math.sqrt(AIR_K / REFERENCE_K) * BELL_HZ ** 2;
}

/** `10·lg(z/z₀)`: what the bell sends into the air, against full air. */
export function radiatedDb(p: number): number {
  return 10 * Math.log10(impedance(p) / impedance(FULL_PA));
}

/** `10·lg(τ/τ₀)`: what the glass passes on, against full air. */
export function glassDb(p: number): number {
  return 10 * Math.log10(glassShare(p) / glassShare(FULL_PA));
}

/** `8.686·α·d`: the air's own loss between the bell and the glass, dB. */
export function lossDb(p: number): number {
  return NEPER_DB * absorptionNpM(p) * GAP_M;
}

/** The sound by the air outside the jar, against full air, in decibels. */
export function airDb(p: number): number {
  return radiatedDb(p) + glassDb(p) - (lossDb(p) - lossDb(FULL_PA));
}

/** `α₄`: the soft pad's share of the bell's shaking, in amplitude. */
export function padTransmission(): number {
  const eta = BELL_HZ / PAD_HZ;
  const d = PAD_DAMPING;
  return Math.sqrt((1 + 4 * d * d * eta * eta) / ((1 - eta * eta) ** 2 + 4 * d * d * eta * eta));
}

/** What the mount passes on, as a power and a share of the full air's sound. */
export function mountShare(mount: Mount): number {
  checkMount(mount);
  return mount === "stick" ? STICK_SHARE : padTransmission() ** 2;
}

/** The sound outside against full air: the air's path and the mount's added as powers. */
export function levelDb(p: number, mount: Mount): number {
  const share = mountShare(mount);
  const air = 10 ** (airDb(p) / 10);
  return 10 * Math.log10((air + share) / (1 + share));
}

/** The floor the mount leaves once the air carries nothing. */
export function mountDb(mount: Mount): number {
  const share = mountShare(mount);
  return 10 * Math.log10(share / (1 + share));
}

/** `r = r₀·10^(L/20)`: how far off the bell is heard, Hauksbee's 30 yards in full air. */
export function heardM(level: number): number {
  if (!Number.isFinite(level)) throw new Error("a level is a finite number of decibels");
  return HEARD_FULL_M * 10 ** (level / 20);
}

/** `R = p/(μ·ω)`: the rarefaction parameter for the bell's ring. */
export function rarefaction(p: number): number {
  checkPressure(p);
  return p / (viscosityPaS() * omega());
}

/** `p = 10·μ·ω`: where `R` falls to 10, the page's line for a continuous gas. */
export function continuumPa(): number {
  return CONTINUUM_R * viscosityPaS() * omega();
}

/** `ℓ = (μ/p)·√(π·R_s·T/2)`: the molecules' mean free path. */
export function freePathM(p: number): number {
  checkPressure(p);
  return (viscosityPaS() / p) * Math.sqrt((Math.PI * GAS_J_KG_K * AIR_K) / 2);
}

/** The pressure below which the mount carries more than the air, by halving in the pressure's logarithm. */
export function crossingPa(mount: Mount): number {
  const target = 10 * Math.log10(mountShare(mount));
  if (airDb(FULL_PA) <= target) return FULL_PA;
  let lo = Math.log(LOWEST_PA);
  let hi = Math.log(FULL_PA);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (airDb(Math.exp(mid)) > target) hi = mid;
    else lo = mid;
  }
  return Math.exp(hi);
}

/** The page's numbers for the bell in `jar`. */
export function figures(jar: BellJar): VacuumFigures {
  checkPressure(jar.pressure_pa);
  checkMount(jar.mount);
  const p = jar.pressure_pa;
  const level = levelDb(p, jar.mount);
  return {
    pressure_pa: p,
    share: p / FULL_PA,
    density_kg_m3: densityKgM3(p),
    speed_m_s: speedMS(),
    wavelength_m: speedMS() / BELL_HZ,
    radiated_db: radiatedDb(p),
    glass_db: glassDb(p),
    absorption_db: lossDb(p),
    air_db: airDb(p),
    mount_db: mountDb(jar.mount),
    level_db: level,
    heard_m: heardM(level),
    glass_loss_db: -10 * Math.log10(glassShare(p)),
    free_path_m: freePathM(p),
    rarefaction: rarefaction(p),
    continuum_pa: continuumPa(),
    crossing_pa: crossingPa(jar.mount),
  };
}
