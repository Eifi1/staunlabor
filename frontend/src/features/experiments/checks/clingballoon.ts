import { exhibitChecks } from "../check-types";
import cases from "./clingballoon.json";

const symbol = (tex: string, name: string, unit?: string) => ({ tex, key: `clingballoon_${name}`, unit });
const F = symbol("F", "F", "N");
const K = symbol("K", "K");
const W = symbol("W", "W", "N");
const MU = symbol(String.raw`\mu`, "mu");
const SIGMA = symbol(String.raw`\sigma`, "sigma", "C/m²");
const EPS0 = symbol(String.raw`\varepsilon_0`, "eps0", "F/m");

export const CHECKS = exhibitChecks(cases, {
  image: {
    tex: String.raw`K = \frac{\varepsilon - 1}{\varepsilon + 1}`,
    symbols: [K, symbol(String.raw`\varepsilon`, "eps")],
  },
  pressure: {
    tex: String.raw`p = \frac{\sigma^2}{2\,\varepsilon_0}`,
    symbols: [symbol("p", "p", "Pa"), SIGMA, EPS0],
  },
  far: {
    tex: String.raw`\begin{gathered} F = \frac{q^2}{4\pi\,\varepsilon_0\,(2d)^2} \\ q = \sigma\,\pi a^2 \end{gathered}`,
    symbols: [F, symbol("q", "q", "C"), SIGMA, EPS0, symbol("d", "d", "m"), symbol("a", "a", "m")],
  },
  spark: {
    tex: String.raw`\sigma = \varepsilon_0\,E`,
    symbols: [SIGMA, EPS0, symbol("E", "E", "V/m")],
  },
  slide: {
    tex: String.raw`F = \frac{W}{\mu}`,
    symbols: [F, W, MU],
  },
  lasts: {
    tex: String.raw`t = T\,\log_2\sqrt{\frac{(F\,\theta)_{\max}}{W}}`,
    symbols: [symbol("t", "t", "min"), symbol("T", "T", "min"), F, symbol(String.raw`\theta`, "theta", "rad"), W],
  },
});
