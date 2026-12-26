import { exhibitChecks } from "../check-types";
import cases from "./papertowel.json";

const symbol = (tex: string, name: string, unit?: string) => ({ tex, key: `papertowel_${name}`, unit });
const H = symbol("H", "H", "m");
const R = symbol("r", "r", "m");
const T = symbol("t", "t", "s");
const HEIGHT = symbol("h", "h", "m");
const GAMMA = symbol(String.raw`\gamma`, "gamma", "N/m");
const RHO = symbol(String.raw`\rho`, "rho", "kg/m³");
const GRAVITY = symbol("g", "g", "m/s²");
const ABC = [symbol("a", "a", "m²/s"), symbol("b", "b", "m/s"), symbol("c", "c", "1/s")];

export const CHECKS = exhibitChecks(cases, {
  jurin: {
    tex: String.raw`H = \frac{2\,\gamma}{\rho\,g\,r}`,
    symbols: [H, GAMMA, RHO, GRAVITY, R],
  },
  quarter: {
    tex: String.raw`h = L\,\sqrt{\frac{t}{T}}`,
    symbols: [HEIGHT, symbol("L", "L", "m"), T, symbol("T", "T", "s")],
  },
  most: {
    tex: String.raw`t = \frac{8\,\eta\,H}{\rho\,g\,r^2}\left(\ln 10 - 0.9\right)`,
    symbols: [T, symbol(String.raw`\eta`, "eta", "Pa·s"), H, RHO, GRAVITY, R],
  },
  lift: {
    tex: String.raw`H = \frac{2\,\gamma}{\rho\,g\,R}`,
    symbols: [H, GAMMA, RHO, GRAVITY, symbol("R", "R", "m")],
  },
  drying: {
    tex: String.raw`h_1 = \frac{\sqrt{b^2 + 4\,a\,c} - b}{2\,c}`,
    symbols: [symbol("h_1", "h1", "m"), ...ABC],
  },
  climb: {
    tex: String.raw`t = \int_0^{h} \frac{x\,\mathrm{d}x}{a - b\,x - c\,x^2}`,
    symbols: [T, HEIGHT, symbol("x", "x", "m"), ...ABC],
  },
});
