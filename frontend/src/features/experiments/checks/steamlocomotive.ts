import { exhibitChecks } from "../check-types";
import cases from "./steamlocomotive.json";

const CUT = { tex: "c", key: "steamlocomotive_c" };
const FRESH = { tex: "p_1", key: "steamlocomotive_p1", unit: "bar" };
const BACK = { tex: "p_0", key: "steamlocomotive_p0", unit: "bar" };
const ROOM = { tex: String.raw`\varepsilon`, key: "steamlocomotive_eps" };
const MEAN = { tex: String.raw`p_\text{m}`, key: "steamlocomotive_pm", unit: "bar" };
const WORKED = {
  tex: String.raw`\begin{aligned} p_\text{m} &= p_1\Bigl[c + (c + \varepsilon) \\ &\quad \cdot \ln\frac{1 + \varepsilon}{c + \varepsilon}\Bigr] - p_0 \end{aligned}`,
  symbols: [MEAN, FRESH, CUT, ROOM, BACK],
};

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`g = 1 + \ln\frac{1}{c}`,
    symbols: [{ tex: "g", key: "steamlocomotive_g" }, CUT],
  },
  share: {
    tex: String.raw`\frac{W_\text{a}}{W_\text{o}} = \ln\frac{1}{c}`,
    symbols: [
      { tex: String.raw`W_\text{a}`, key: "steamlocomotive_Wa", unit: "J" },
      { tex: String.raw`W_\text{o}`, key: "steamlocomotive_Wo", unit: "J" },
      CUT,
    ],
  },
  simple: WORKED,
  condensing: WORKED,
  density: {
    tex: String.raw`\varrho = 5.145\,\Bigl(\frac{p_1}{10}\Bigr)^{0.95}`,
    symbols: [{ tex: String.raw`\varrho`, key: "steamlocomotive_rho", unit: "kg/m³" }, FRESH],
  },
  mean: {
    tex: String.raw`p_\text{m} = \int_0^1 p\,\mathrm{d}x - p_0`,
    symbols: [MEAN, { tex: "p", key: "steamlocomotive_p", unit: "bar" }, { tex: "x", key: "steamlocomotive_x" }, BACK],
  },
});
