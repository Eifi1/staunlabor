import { exhibitChecks } from "../check-types";
import cases from "./dizzy.json";

export const CHECKS = exhibitChecks(cases, {
  untrained: {
    tex: String.raw`f(t) = f_0\,e^{-t/\tau}`,
    symbols: [
      { tex: "f", key: "dizzy_f", unit: "°/s" },
      { tex: "f_0", key: "dizzy_f0", unit: "°/s" },
      { tex: "t", key: "dizzy_t", unit: "s" },
      { tex: String.raw`\tau`, key: "dizzy_tau", unit: "s" },
    ],
  },
  dancers: {
    tex: String.raw`\tau = \frac{t_2 - t_1}{\ln\dfrac{f(t_1)}{f(t_2)}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "dizzy_tau", unit: "s" },
      { tex: "t_1,\\ t_2", key: "dizzy_t12", unit: "s" },
      { tex: "f", key: "dizzy_f", unit: "°/s" },
    ],
  },
  cupula: {
    tex: String.raw`z(t) = z_0\,e^{-t/T_2}`,
    symbols: [
      { tex: "z", key: "dizzy_z", unit: "°" },
      { tex: "z_0", key: "dizzy_z0", unit: "°" },
      { tex: "t", key: "dizzy_t", unit: "s" },
      { tex: "T_2", key: "dizzy_T2", unit: "s" },
    ],
  },
  mirror: {
    tex: String.raw`-\frac{f_\text{stop}}{f_\text{start}} = 1`,
    symbols: [
      { tex: String.raw`f_\text{stop}`, key: "dizzy_fstop", unit: "°/s" },
      { tex: String.raw`f_\text{start}`, key: "dizzy_fstart", unit: "°/s" },
    ],
  },
  pendulum: {
    tex: String.raw`\begin{aligned} \ddot z = {}&-\dot\omega - \frac{z}{T_1 T_2} \\ &- \left(\frac{1}{T_1} + \frac{1}{T_2}\right)\dot z \end{aligned}`,
    symbols: [
      { tex: "z", key: "dizzy_z", unit: "°" },
      { tex: String.raw`\omega`, key: "dizzy_omega", unit: "°/s" },
      { tex: "T_1", key: "dizzy_T1", unit: "s" },
      { tex: "T_2", key: "dizzy_T2", unit: "s" },
    ],
  },
  felt_turns: {
    tex: String.raw`\begin{gathered} \dot f = \dot\omega - \frac{f}{\tau} \\ N = \frac{1}{360^\circ} \int_{f>0} f\,dt \end{gathered}`,
    symbols: [
      { tex: "f", key: "dizzy_f", unit: "°/s" },
      { tex: String.raw`\omega`, key: "dizzy_omega", unit: "°/s" },
      { tex: String.raw`\tau`, key: "dizzy_tau", unit: "s" },
      { tex: "N", key: "dizzy_N" },
    ],
  },
});
