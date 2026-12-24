import { exhibitChecks } from "../check-types";
import cases from "./yeast.json";

export const CHECKS = exhibitChecks(cases, {
  pearl: {
    tex: String.raw`N(10) = \frac{K}{1 + e^{4.1896 - 0.5355 \cdot 10}}, \qquad K = 665`,
    symbols: [
      { tex: "N(10)", key: "yeast_N10" },
      { tex: "K", key: "yeast_K" },
    ],
  },
  steepest: {
    tex: String.raw`C_8 - C_7 = 350.7 - 257.3 \approx N(8) - N(7)`,
    symbols: [
      { tex: "C_7, C_8", key: "yeast_C78" },
      { tex: "N(7), N(8)", key: "yeast_N78" },
    ],
  },
  doubling: {
    tex: String.raw`t_2 = \frac{\ln 2}{r}`,
    symbols: [
      { tex: "t_2", key: "yeast_t2", unit: "h" },
      { tex: "r", key: "yeast_r", unit: "1/h" },
    ],
  },
  fastest: {
    tex: String.raw`H_{\max} = \frac{K\,r}{4}`,
    symbols: [
      { tex: String.raw`H_{\max}`, key: "yeast_Hmax", unit: "1/h" },
      { tex: "K", key: "yeast_K" },
      { tex: "r", key: "yeast_r", unit: "1/h" },
    ],
  },
  settles: {
    tex: String.raw`r\,N\left(1 - \frac{N}{K}\right) = H \ \Rightarrow\ N_+ = \frac{K}{2}\left(1 + \sqrt{1 - \frac{4H}{r\,K}}\right)`,
    symbols: [
      { tex: "N", key: "yeast_N" },
      { tex: "N_+", key: "yeast_Nplus" },
      { tex: "H", key: "yeast_H", unit: "1/h" },
      { tex: "K", key: "yeast_K" },
      { tex: "r", key: "yeast_r", unit: "1/h" },
    ],
  },
  emptied: {
    tex: String.raw`t_0 = 18 + \int_0^{N_{18}} \frac{\mathrm{d}N}{H - r\,N\,(1 - N/K)}`,
    symbols: [
      { tex: "t_0", key: "yeast_t0", unit: "h" },
      { tex: "N_{18}", key: "yeast_N18" },
      { tex: "N", key: "yeast_N" },
      { tex: "H", key: "yeast_H", unit: "1/h" },
      { tex: "K", key: "yeast_K" },
      { tex: "r", key: "yeast_r", unit: "1/h" },
    ],
  },
});
