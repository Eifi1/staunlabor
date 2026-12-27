import { exhibitChecks } from "../check-types";
import cases from "./chilli.json";

const MIDDLE = { tex: String.raw`V_{1/2}`, key: "chilli_middle", unit: "mV" };
const SHIFT = { tex: String.raw`\Delta V`, key: "chilli_shift", unit: "mV" };
const HALF = { tex: String.raw`T_{1/2}`, key: "chilli_half", unit: "°C" };
const RATIO = { tex: "K", key: "chilli_ratio" };
const LIKE = { tex: "T^*", key: "chilli_like", unit: "K" };
const COOL = { tex: String.raw`T_{\mathrm k}`, key: "chilli_cool", unit: "K" };
const ENERGY = { tex: "E", key: "chilli_energy", unit: "J/mol" };
const CHARGE = { tex: "z", key: "chilli_charge" };
const FARADAY = { tex: "F", key: "chilli_faraday", unit: "C/mol" };

export const CHECKS = exhibitChecks(cases, {
  middle: {
    tex: String.raw`V_{1/2}(22\ \text{°C}) = 118 \pm 14\ \text{mV}`,
    symbols: [MIDDLE],
  },
  shift: {
    tex: String.raw`\Delta V = 152 \pm 19\ \text{mV}`,
    symbols: [SHIFT],
  },
  threshold: {
    tex: String.raw`T_{1/2} \approx 43\ \text{°C}`,
    symbols: [HALF],
  },
  steep: {
    tex: String.raw`\frac{K(35\ \text{°C})}{K(25\ \text{°C})} \approx \frac{14.8}{1.35}`,
    symbols: [RATIO],
  },
  like: {
    tex: String.raw`\begin{gathered} T^* = 310.15\ \text{K} \cdot \frac{E}{E - zF\,\Delta V} \\[4pt] \Delta V = 200\ \text{mV} \cdot \tfrac{10}{38.5} \end{gathered}`,
    symbols: [LIKE, ENERGY, SHIFT, CHARGE, FARADAY],
  },
  cool: {
    tex: String.raw`\begin{gathered} T_{\mathrm k} = 310.15\ \text{K} \cdot \frac{E - zF\,\Delta V}{E} \\[4pt] \Delta V = 200\ \text{mV} \cdot \tfrac{10}{38.5} \end{gathered}`,
    symbols: [COOL, ENERGY, SHIFT, CHARGE, FARADAY],
  },
});
