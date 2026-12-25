import { exhibitChecks } from "../check-types";
import cases from "./shower.json";

export const CHECKS = exhibitChecks(cases, {
  under_way: {
    tex: String.raw`\tau = \frac{V}{Q} = \frac{0.13\ \text{l/m} \cdot 10\ \text{m}}{10\ \text{l/min}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
      { tex: "V", key: "shower_V", unit: "l" },
      { tex: "Q", key: "shower_Q", unit: "l/min" },
    ],
  },
  creeps: {
    tex: String.raw`k\,\tau = \frac{1}{e}`,
    symbols: [
      { tex: "k", key: "shower_k", unit: "1/s" },
      { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
    ],
  },
  grows: {
    tex: String.raw`k\,\tau = \frac{\pi}{2}`,
    symbols: [
      { tex: "k", key: "shower_k", unit: "1/s" },
      { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
    ],
  },
  period: {
    tex: String.raw`\frac{P}{\tau} = 4`,
    symbols: [
      { tex: "P", key: "shower_P", unit: "s" },
      { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
    ],
  },
  half: {
    tex: String.raw`T_{\max} = T^* + \tfrac{1}{2}\,(T^* - T_0)`,
    symbols: [
      { tex: String.raw`T_{\max}`, key: "shower_Tmax", unit: "°C" },
      { tex: "T^*", key: "shower_Twish", unit: "°C" },
      { tex: "T_0", key: "shower_T0", unit: "°C" },
    ],
  },
  remembers: {
    tex: String.raw`T\!\left(\tau + \tfrac{1}{k}\right) = T^* - \frac{T^* - T_0}{e}`,
    symbols: [
      { tex: "T", key: "shower_T", unit: "°C" },
      { tex: String.raw`\tau`, key: "shower_tau", unit: "s" },
      { tex: "k", key: "shower_k", unit: "1/s" },
      { tex: "T^*", key: "shower_Twish", unit: "°C" },
      { tex: "T_0", key: "shower_T0", unit: "°C" },
    ],
  },
});
