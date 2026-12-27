import { exhibitChecks } from "../check-types";
import cases from "./beerfoam.json";

const HEIGHT = { tex: "h", key: "beerfoam_h", unit: "cm" };
const START = { tex: "h_0", key: "beerfoam_h0", unit: "cm" };
const TIME = { tex: "t", key: "beerfoam_t", unit: "s" };
const HALF = { tex: "T_{1/2}", key: "beerfoam_half", unit: "s" };
const LIFETIME = {
  tex: String.raw`\tau = \frac{T_{1/2}}{\ln 2}`,
  symbols: [{ tex: String.raw`\tau`, key: "beerfoam_tau", unit: "s" }, HALF],
};
const MISFIT = {
  tex: String.raw`\chi^2 = \sum_{i=1}^{14} \left(\frac{m_i - h_i}{\sigma_i}\right)^2`,
  symbols: [
    { tex: String.raw`\chi^2`, key: "beerfoam_chi" },
    { tex: "m_i", key: "beerfoam_mi", unit: "cm" },
    { tex: "h_i", key: "beerfoam_hi", unit: "cm" },
    { tex: String.raw`\sigma_i`, key: "beerfoam_sigma", unit: "cm" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  erdinger: LIFETIME,
  budvar: LIFETIME,
  misfit: MISFIT,
  straight: MISFIT,
  six_minutes: {
    tex: String.raw`\begin{gathered} h = h_0\,e^{-t \ln 2/T_{1/2}} \\ h_0 = 17\ \text{cm}, \quad t = 360\ \text{s} \end{gathered}`,
    symbols: [HEIGHT, START, TIME, HALF],
  },
  line_height: {
    tex: String.raw`\begin{gathered} h = h_0 - t\,\frac{h_0}{2\,T_{1/2}} \\ h_0 = 14\ \text{cm}, \quad t = 200\ \text{s} \end{gathered}`,
    symbols: [HEIGHT, START, TIME, HALF],
  },
});
