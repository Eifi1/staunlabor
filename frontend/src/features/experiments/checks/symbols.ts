/**
 * The symbols more than one exhibit's check formulas name, each spelt once. A
 * symbol of one exhibit alone stands in that exhibit's own file beside this one.
 */

import type { CheckSymbol } from "../check-types";

export const G: CheckSymbol = { tex: "g", key: "g", unit: "m/s²" };
export const THETA: CheckSymbol = { tex: String.raw`\theta`, key: "theta", unit: "°" };
export const THETA0: CheckSymbol = { tex: String.raw`\theta_0`, key: "theta0", unit: "°" };
export const G_SHARE: CheckSymbol = { tex: "g'", key: "gprime", unit: "m/s²" };
export const L_COIL: CheckSymbol = { tex: "L", key: "L", unit: "H" };
export const LENGTH: CheckSymbol = { tex: "L", key: "length", unit: "m" };
export const K_INTEGRAL: CheckSymbol = { tex: "K", key: "K" };
export const H_START: CheckSymbol = { tex: "h", key: "h_start", unit: "m" };
export const V: CheckSymbol = { tex: "v", key: "v", unit: "m/s" };
export const TIME: CheckSymbol = { tex: "t", key: "t", unit: "s" };
export const TAU: CheckSymbol = { tex: String.raw`\tau`, key: "tau", unit: "s" };
export const MASS: CheckSymbol = { tex: "m", key: "m", unit: "kg" };
export const MASS_WHEEL: CheckSymbol = { tex: "M", key: "m", unit: "kg" };
export const INERTIA: CheckSymbol = { tex: "I", key: "inertia", unit: "kg·m²" };
export const LAMBDA: CheckSymbol = { tex: String.raw`\lambda`, key: "lambda", unit: "nm" };
export const FREQ: CheckSymbol = { tex: "f", key: "f", unit: "Hz" };
export const T_PERIOD: CheckSymbol = { tex: "T", key: "T", unit: "s" };
export const LC_I: CheckSymbol = { tex: "i", key: "current", unit: "A" };
export const TAU_CANNON: CheckSymbol = { tex: String.raw`\tau`, key: "tau_contact", unit: "s" };
