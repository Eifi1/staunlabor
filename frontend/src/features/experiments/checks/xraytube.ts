import { exhibitChecks } from "../check-types";
import cases from "./xraytube.json";

const VOLTAGE = { tex: "U", key: "xraytube_U", unit: "kV" };
const NUMBER = { tex: "Z", key: "xraytube_Z" };
const SHARE = [
  { tex: "W", key: "xraytube_W", unit: "J" },
  { tex: String.raw`\eta`, key: "xraytube_eta" },
];

export const CHECKS = exhibitChecks(cases, {
  end: {
    tex: String.raw`\begin{aligned} \lambda_{\min} &= \frac{1239.8\ \text{kV}\cdot\text{pm}}{U} \\ U &= 60\ \text{kV} \end{aligned}`,
    symbols: [{ tex: String.raw`\lambda_{\min}`, key: "xraytube_lambda", unit: "pm" }, VOLTAGE],
  },
  share: {
    tex: String.raw`\begin{aligned} W &= 1000\ \text{J}\cdot\eta \\ \eta &= U\,Z\cdot 10^{-6}\ \text{kV}^{-1} \\ U &= 100\ \text{kV}, \quad Z = 74 \end{aligned}`,
    symbols: [...SHARE, VOLTAGE, NUMBER],
  },
  nicholas: {
    tex: String.raw`\begin{aligned} W &= 1000\ \text{J}\cdot\eta \\ \eta &= 0.0039 \end{aligned}`,
    symbols: SHARE,
  },
  moseley: {
    tex: String.raw`\begin{aligned} E &\approx \tfrac{3}{4}\,(Z - 1)^2 \cdot 13.6\ \text{eV} \\ Z &= 29 \end{aligned}`,
    symbols: [{ tex: "E", key: "xraytube_E", unit: "keV" }, NUMBER],
  },
  lines: {
    tex: String.raw`\begin{aligned} N &= 10^6\,\frac{4\pi\,C_K}{n_e} \\ &\quad \cdot \left(\frac{U}{U_K} - 1\right)^{1.67} \\ U &= 100\ \text{kV} \\ U_K &= 69.525\ \text{kV} \end{aligned}`,
    symbols: [
      { tex: "N", key: "xraytube_N" },
      { tex: "C_K", key: "xraytube_C", unit: "1/(s·mA·sr)" },
      { tex: "n_e", key: "xraytube_n", unit: "1/(s·mA)" },
      VOLTAGE,
      { tex: "U_K", key: "xraytube_UK", unit: "kV" },
    ],
  },
  shadow: {
    tex: String.raw`\begin{aligned} C &= 1 - \frac{\int s\,e^{-4\mu_F - \mu_B}\,\mathrm{d}E}{\int s\,e^{-5\mu_F}\,\mathrm{d}E} \\ s &= (60\ \text{keV} - E)\,e^{-0.25\mu_A} \end{aligned}`,
    symbols: [
      { tex: "C", key: "xraytube_contrast" },
      { tex: "s", key: "xraytube_s" },
      { tex: "E", key: "xraytube_ray", unit: "keV" },
      { tex: String.raw`\mu_A,\ \mu_F,\ \mu_B`, key: "xraytube_mu", unit: "1/cm" },
    ],
  },
});
