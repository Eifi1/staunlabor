import { exhibitChecks } from "../check-types";
import cases from "./fleajump.json";

export const CHECKS = exhibitChecks(cases, {
  push_time: {
    tex: String.raw`t = \frac{2\,s}{v}`,
    symbols: [
      { tex: "t", key: "fleajump_t", unit: "ms" },
      { tex: "s", key: "fleajump_s", unit: "mm" },
      { tex: "v", key: "fleajump_v", unit: "m/s" },
    ],
  },
  range: {
    tex: String.raw`R = \frac{v^2\,\sin 2\theta}{g}`,
    symbols: [
      { tex: "R", key: "fleajump_R", unit: "m" },
      { tex: "v", key: "fleajump_v", unit: "m/s" },
      { tex: String.raw`\theta`, key: "fleajump_theta", unit: "°" },
      { tex: "g", key: "fleajump_g", unit: "m/s²" },
    ],
  },
  air_left: {
    tex: String.raw`\eta = \frac{h}{v^2/(2g)}`,
    symbols: [
      { tex: String.raw`\eta`, key: "fleajump_eta" },
      { tex: "h", key: "fleajump_h", unit: "m" },
      { tex: "v", key: "fleajump_v", unit: "m/s" },
      { tex: "g", key: "fleajump_g", unit: "m/s²" },
    ],
  },
  straight_up: {
    tex: String.raw`h = \frac{1}{2k}\,\ln\!\left(1 + \frac{k\,v^2}{g}\right)`,
    symbols: [
      { tex: "h", key: "fleajump_h", unit: "m" },
      { tex: "k", key: "fleajump_k", unit: "1/m" },
      { tex: "v", key: "fleajump_v", unit: "m/s" },
      { tex: "g", key: "fleajump_g", unit: "m/s²" },
    ],
  },
  mantis: {
    tex: String.raw`\begin{gathered} s = \tfrac{2}{3}\,v\,t \\ v_\text{M} = \sqrt[3]{3\,\varphi\,P\,s} \end{gathered}`,
    symbols: [
      { tex: "s", key: "fleajump_s", unit: "mm" },
      { tex: "v", key: "fleajump_v", unit: "m/s" },
      { tex: "t", key: "fleajump_t", unit: "ms" },
      { tex: String.raw`v_\text{M}`, key: "fleajump_vM", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "fleajump_phi" },
      { tex: "P", key: "fleajump_P", unit: "W/kg" },
    ],
  },
  power: {
    tex: String.raw`p = \frac{v^2/2}{\varphi\,t}`,
    symbols: [
      { tex: "p", key: "fleajump_p", unit: "W/kg" },
      { tex: "v", key: "fleajump_v", unit: "m/s" },
      { tex: String.raw`\varphi`, key: "fleajump_phi" },
      { tex: "t", key: "fleajump_t", unit: "ms" },
    ],
  },
});
