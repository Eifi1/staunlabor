import { exhibitChecks } from "../check-types";
import cases from "./nuclearbattery.json";

const POWER = { tex: "P", key: "nuclearbattery_P", unit: "W" };
const LAUNCH = { tex: "P_0", key: "nuclearbattery_P0", unit: "W" };
const YEARS = { tex: "t", key: "nuclearbattery_t", unit: "a" };
const HALF = { tex: "T", key: "nuclearbattery_T", unit: "a" };
const AGEING = { tex: "k", key: "nuclearbattery_k", unit: "1/a" };
const AREA = { tex: "A", key: "nuclearbattery_A", unit: "m²" };
const WEAKER = String.raw`P_0\,2^{-t/T}\,e^{-k\,t}`;
const JUNO = [
  { tex: "s", key: "nuclearbattery_s", unit: "W/m²" },
  { tex: String.raw`r_\text{J}`, key: "nuclearbattery_rJ", unit: "au" },
  { tex: "r", key: "nuclearbattery_r", unit: "au" },
];

export const CHECKS = exhibitChecks(cases, {
  gram: {
    tex: String.raw`p = \frac{\ln 2}{T}\,\frac{N_\text{A}}{M}\,E`,
    symbols: [
      { tex: "p", key: "nuclearbattery_p", unit: "W/g" },
      { tex: "T", key: "nuclearbattery_Ts", unit: "s" },
      { tex: String.raw`N_\text{A}`, key: "nuclearbattery_NA", unit: "1/mol" },
      { tex: "M", key: "nuclearbattery_M", unit: "g/mol" },
      { tex: "E", key: "nuclearbattery_E", unit: "J" },
    ],
  },
  decay: { tex: String.raw`P = P_0\,2^{-t/T}`, symbols: [POWER, LAUNCH, YEARS, HALF] },
  reading: { tex: `P = ${WEAKER}`, symbols: [POWER, LAUNCH, YEARS, HALF, AGEING] },
  yearly: {
    tex: String.raw`\Delta P = P(t) - P(t + 1\,\text{a})`,
    symbols: [{ tex: String.raw`\Delta P`, key: "nuclearbattery_dP", unit: "W" }, POWER, YEARS],
  },
  panel: {
    tex: String.raw`P = A\,s\left(\frac{r_\text{J}}{r}\right)^2`,
    symbols: [{ ...POWER, key: "nuclearbattery_Ps" }, { ...AREA, key: "nuclearbattery_As" }, ...JUNO],
  },
  area: {
    tex: String.raw`A = \frac{P}{s}\left(\frac{r}{r_\text{J}}\right)^2`,
    symbols: [AREA, POWER, ...JUNO],
  },
});
