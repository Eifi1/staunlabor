import { exhibitChecks } from "../check-types";
import cases from "./browning.json";

export const CHECKS = exhibitChecks(cases, {
  fuji: {
    tex: String.raw`\begin{aligned} \Delta E &= B\,\bigl(1 - e^{-k\,t}\bigr) \\ &= 33.4\,\bigl(1 - e^{-0.258 \cdot 10}\bigr) \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "browning_shade" },
      { tex: "B", key: "browning_extent" },
      { tex: "k", key: "browning_rate", unit: "1/min" },
      { tex: "t", key: "browning_time", unit: "min" },
    ],
  },
  hour: {
    tex: String.raw`\Delta E(60\,\mathrm{min}) = 25.3`,
    symbols: [{ tex: String.raw`\Delta E`, key: "browning_shade" }],
  },
  juice: {
    tex: String.raw`\mathrm{pH} = 2.2`,
    symbols: [{ tex: String.raw`\mathrm{pH}`, key: "browning_ph" }],
  },
  mixture: {
    tex: String.raw`\begin{aligned} n_K + n_H &= n_M\,z_M + n_Z\,z_Z \\ &\quad + n_C\,z_C \end{aligned}`,
    symbols: [
      { tex: "n_K", key: "browning_potassium", unit: "mmol" },
      { tex: "n_H", key: "browning_hydrogen", unit: "mmol" },
      { tex: "n_M,\\ n_Z,\\ n_C", key: "browning_acids", unit: "mmol" },
      { tex: "z_M,\\ z_Z,\\ z_C", key: "browning_charges" },
    ],
  },
  pause: {
    tex: String.raw`t_h = \frac{A}{s\,k\,P}`,
    symbols: [
      { tex: "t_h", key: "browning_hold", unit: "min" },
      { tex: "A", key: "browning_vitamin", unit: "mmol" },
      { tex: "s", key: "browning_speed" },
      { tex: "k", key: "browning_rate", unit: "1/min" },
      { tex: "P", key: "browning_phenol", unit: "mmol" },
    ],
  },
  stepped: {
    tex: String.raw`\begin{aligned} \frac{dA}{dt} &= -s\,k\,P \cdot \frac{A}{A + a} \\ \frac{dP}{dt} &= -s\,k\,P \cdot \frac{a}{A + a} \\ \Delta E &= B\,\Bigl(1 - \frac{P}{P_0}\Bigr) \end{aligned}`,
    symbols: [
      { tex: "A", key: "browning_vitamin", unit: "mmol" },
      { tex: "P", key: "browning_phenol", unit: "mmol" },
      { tex: "P_0", key: "browning_phenol_start", unit: "mmol" },
      { tex: "s", key: "browning_speed" },
      { tex: "k", key: "browning_rate", unit: "1/min" },
      { tex: "t", key: "browning_time", unit: "min" },
      { tex: "a", key: "browning_missed", unit: "mmol" },
      { tex: String.raw`\Delta E`, key: "browning_shade" },
      { tex: "B", key: "browning_extent" },
    ],
  },
});
