import { exhibitChecks } from "../check-types";
import cases from "./gasthermometer.json";

const ZERO = { tex: "t_0", key: "gasthermometer_t0", unit: "°C" };
const BETA = { tex: String.raw`\beta`, key: "gasthermometer_beta", unit: "1/°C" };

export const CHECKS = exhibitChecks(cases, {
  regnault: {
    tex: String.raw`t_0 = -\frac{1}{\beta} = -\frac{1}{0.003668}`,
    symbols: [ZERO, BETA],
  },
  limit: {
    tex: String.raw`t_0 = -\frac{1}{\beta} = -\frac{1}{0.0036617}`,
    symbols: [ZERO, BETA],
  },
  dioxide: {
    tex: String.raw`\begin{aligned} t_0 &= -(\theta_0 - \Delta) \\ &= -(273.05 - 4.6) \end{aligned}`,
    symbols: [
      ZERO,
      { tex: String.raw`\theta_0`, key: "gasthermometer_theta0", unit: "°C" },
      { tex: String.raw`\Delta`, key: "gasthermometer_delta", unit: "°C" },
    ],
  },
  amontons: {
    tex: String.raw`\begin{aligned} t_0 &= -100 \cdot \frac{h_0}{h_{100} - h_0} \\ &= -100 \cdot \frac{51.5}{73 - 51.5} \end{aligned}`,
    symbols: [ZERO, { tex: "h_0", key: "gasthermometer_h0" }, { tex: "h_{100}", key: "gasthermometer_h100" }],
  },
  sound: {
    tex: String.raw`c = \sqrt{\frac{7}{15}} \cdot \sqrt{\frac{3RT}{M}}`,
    symbols: [
      { tex: "c", key: "gasthermometer_c", unit: "m/s" },
      { tex: "R", key: "gasthermometer_R", unit: "J/(mol·K)" },
      { tex: "T", key: "gasthermometer_T", unit: "K" },
      { tex: "M", key: "gasthermometer_M", unit: "kg/mol" },
    ],
  },
  spread: {
    tex: String.raw`\begin{gathered} s_0 = \frac{s}{p_0\,\beta} \cdot w, \\[0.4em] w = \sqrt{\frac{1}{6} + \frac{(t_0 - 50)^2}{7000}} \end{gathered}`,
    symbols: [
      { tex: "s_0", key: "gasthermometer_s0", unit: "°C" },
      { tex: "s", key: "gasthermometer_s", unit: "bar" },
      { tex: "p_0", key: "gasthermometer_p0", unit: "bar" },
      BETA,
      { tex: "w", key: "gasthermometer_w" },
      ZERO,
    ],
  },
});
