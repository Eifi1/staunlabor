import { exhibitChecks } from "../check-types";
import cases from "./nightdark.json";

export const CHECKS = exhibitChecks(cases, {
  kelvin: {
    tex: String.raw`\Sigma = \frac{3N}{4}\left(\frac{R}{r}\right)^2`,
    symbols: [
      { tex: String.raw`\Sigma`, key: "nightdark_sum" },
      { tex: "N", key: "nightdark_N" },
      { tex: "R", key: "nightdark_R", unit: "km" },
      { tex: "r", key: "nightdark_r", unit: "km" },
    ],
  },
  free: {
    tex: String.raw`\ell = \frac{1}{n\,\pi R^2}`,
    symbols: [
      { tex: String.raw`\ell`, key: "nightdark_l", unit: "m" },
      { tex: "n", key: "nightdark_n", unit: "1/m³" },
      { tex: "R", key: "nightdark_R", unit: "m" },
    ],
  },
  wood: {
    tex: String.raw`A = 1 - e^{-n\,d\,r}`,
    symbols: [
      { tex: "A", key: "nightdark_A" },
      { tex: "n", key: "nightdark_trees", unit: "1/m²" },
      { tex: "d", key: "nightdark_d", unit: "m" },
      { tex: "r", key: "nightdark_r", unit: "m" },
    ],
  },
  bright: {
    tex: String.raw`S = \frac{1}{A_\odot}`,
    symbols: [
      { tex: "S", key: "nightdark_S" },
      { tex: String.raw`A_\odot`, key: "nightdark_a1" },
    ],
  },
  drawn: {
    tex: String.raw`A = 1 - e^{-r/\ell}`,
    symbols: [
      { tex: "A", key: "nightdark_A" },
      { tex: "r", key: "nightdark_r", unit: "m" },
      { tex: String.raw`\ell`, key: "nightdark_l", unit: "m" },
    ],
  },
});
