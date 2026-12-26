import { exhibitChecks } from "../check-types";
import cases from "./smokefilter.json";

const S = { tex: "s", key: "smokefilter_s", unit: "m" };
const T = { tex: "T", key: "smokefilter_T", unit: "K" };
const D = { tex: "d", key: "smokefilter_d", unit: "m" };
const E = { tex: "E", key: "smokefilter_E", unit: "V/m" };
const TIME = { tex: "t", key: "smokefilter_t", unit: "s" };
const SHARE = { tex: "n/n_0", key: "smokefilter_share" };
const DRIFT = { tex: "w", key: "smokefilter_w", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  spark: {
    tex: String.raw`\begin{gathered} U_\mathrm{s} = 6.3 \cdot 10^5 \left(\frac{273}{T}\right)^{1.65} s \\ T = 422\ \text{K} \\ s = 0.114\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`U_\mathrm{s}`, key: "smokefilter_Us", unit: "V" }, T, S],
  },
  onset: {
    tex: String.raw`\begin{gathered} U_\mathrm{c} = E_\mathrm{c}\,r\,\ln\frac{4s}{\pi r} \\ E_\mathrm{c} = 0.6 \cdot 3.126 \cdot 10^6\,\delta \\ \cdot \left(1 + 0.0301\sqrt{\delta/r}\right) \\ \delta = \frac{293}{T} \end{gathered}`,
    symbols: [
      { tex: String.raw`U_\mathrm{c}`, key: "smokefilter_Uc", unit: "V" },
      { tex: String.raw`E_\mathrm{c}`, key: "smokefilter_Ec", unit: "V/m" },
      { tex: "r", key: "smokefilter_r", unit: "m" },
      S,
      { tex: String.raw`\delta`, key: "smokefilter_delta" },
      T,
    ],
  },
  charge: {
    tex: String.raw`\begin{aligned} z ={}& \frac{3\pi\varepsilon_0 d^2 E}{e}\,\frac{t}{t + \tau} \\ &+ \frac{2\pi\varepsilon_0 d\,k\,T}{e^2}\,\ln\!\left(1 + \frac{t}{t_0}\right) \end{aligned}`,
    symbols: [
      { tex: "z", key: "smokefilter_z" },
      D,
      E,
      TIME,
      { tex: String.raw`\tau`, key: "smokefilter_tau", unit: "s" },
      { tex: "t_0", key: "smokefilter_t0", unit: "s" },
      { tex: String.raw`\varepsilon_0`, key: "smokefilter_eps0", unit: "F/m" },
      { tex: "k", key: "smokefilter_k", unit: "J/K" },
      T,
      { tex: "e", key: "smokefilter_e", unit: "C" },
    ],
  },
  steps: {
    tex: String.raw`\begin{gathered} \frac{n}{n_0} = \prod_{i} \exp\!\left(-\frac{w(t_i)\,\Delta t}{s}\right) \\ \Delta t = \frac{8\ \text{s}}{20\,000} \end{gathered}`,
    symbols: [
      SHARE,
      { tex: "w(t_i)", key: "smokefilter_wi", unit: "m/s" },
      { tex: String.raw`\Delta t`, key: "smokefilter_dt", unit: "s" },
      S,
    ],
  },
  hardest: {
    tex: String.raw`w(d) \text{ min} \ \Rightarrow\ d \approx 0.5\ \text{µm}`,
    symbols: [DRIFT, D],
  },
  plant: {
    tex: String.raw`\begin{gathered} 1 - \frac{n}{n_0} \approx 0.91 \\ d = 0.4\ \text{µm} \\ A/Q = 70\ \text{s/m} \end{gathered}`,
    symbols: [SHARE, D, { tex: "A/Q", key: "smokefilter_AQ", unit: "s/m" }],
  },
});
