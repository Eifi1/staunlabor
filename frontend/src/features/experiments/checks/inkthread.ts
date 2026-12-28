import { exhibitChecks } from "../check-types";
import cases from "./inkthread.json";

const RE = { tex: String.raw`\mathrm{Re}`, key: "inkthread_Re" };
const DENSITY = { tex: String.raw`\rho`, key: "inkthread_rho", unit: "kg/m³" };
const SPEED = { tex: "v", key: "inkthread_v", unit: "m/s" };
const WIDTH = { tex: "D", key: "inkthread_D", unit: "m" };
const VISCOSITY = { tex: String.raw`\eta`, key: "inkthread_eta", unit: "Pa·s" };
const LOSS = { tex: String.raw`\frac{\Delta p}{L}`, key: "inkthread_dp", unit: "Pa/m" };
const EDGE = { tex: String.raw`v_\mathrm{k}`, key: "inkthread_vk", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  number: {
    tex: String.raw`\mathrm{Re} = \frac{\rho\,v\,D}{\eta}`,
    symbols: [RE, DENSITY, SPEED, WIDTH, VISCOSITY],
  },
  edge: {
    tex: String.raw`v_\mathrm{k} = \frac{2300\,\eta}{\rho\,D}`,
    symbols: [EDGE, VISCOSITY, DENSITY, WIDTH],
  },
  calm: {
    tex: String.raw`\begin{aligned} v_\mathrm{k} &= \frac{P}{43.79\,D} \\[4pt] \frac{1}{P} &= 1 + 0.0336793\,T \\ &\quad + 0.000220992\,T^2 \end{aligned}`,
    symbols: [EDGE, { tex: "P", key: "inkthread_P" }, WIDTH, { tex: "T", key: "inkthread_T", unit: "°C" }],
  },
  straight: {
    tex: String.raw`\frac{\Delta p}{L} = \frac{64}{\mathrm{Re}}\,\frac{\rho\,v^2}{2\,D}`,
    symbols: [LOSS, RE, DENSITY, SPEED, WIDTH],
  },
  torn: {
    tex: String.raw`\frac{\Delta p}{L} = \frac{0.3164}{\mathrm{Re}^{1/4}}\,\frac{\rho\,v^2}{2\,D}`,
    symbols: [LOSS, RE, DENSITY, SPEED, WIDTH],
  },
  slope: {
    tex: String.raw`n = \log_2 \frac{\Delta p(2v)}{\Delta p(v)}`,
    symbols: [
      { tex: "n", key: "inkthread_n" },
      { tex: String.raw`\Delta p(v)`, key: "inkthread_dpv", unit: "Pa" },
    ],
  },
});
