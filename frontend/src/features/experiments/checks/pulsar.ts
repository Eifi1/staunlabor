import { exhibitChecks } from "../check-types";
import cases from "./pulsar.json";

export const CHECKS = exhibitChecks(cases, {
  times: {
    tex: String.raw`n = \left(\frac{R_0}{R}\right)^2 = 112.5^2`,
    symbols: [
      { tex: "n", key: "pulsar_n" },
      { tex: "R_0", key: "pulsar_R0", unit: "m" },
      { tex: "R", key: "pulsar_R", unit: "m" },
    ],
  },
  simulated: {
    tex: String.raw`P = \frac{2\pi\,I}{J}`,
    symbols: [
      { tex: "P", key: "pulsar_P", unit: "s" },
      { tex: "I", key: "pulsar_I", unit: "kg·m²" },
      { tex: "J", key: "pulsar_J", unit: "kg·m²/s" },
    ],
  },
  breakup: {
    tex: String.raw`\nu_K = \frac{1}{2\pi}\sqrt{\frac{G M}{R^3}}`,
    symbols: [
      { tex: String.raw`\nu_K`, key: "pulsar_nuK", unit: "1/s" },
      { tex: "GM", key: "pulsar_GM", unit: "m³/s²" },
      { tex: "R", key: "pulsar_R", unit: "m" },
    ],
  },
  crab_age: {
    tex: String.raw`\tau = \frac{P}{2\dot P} = \frac{\nu}{2\,|\dot\nu|}`,
    symbols: [
      { tex: String.raw`\tau`, key: "pulsar_tau", unit: "s" },
      { tex: "P", key: "pulsar_P", unit: "s" },
      { tex: String.raw`\dot P`, key: "pulsar_Pdot", unit: "s/s" },
      { tex: String.raw`\nu`, key: "pulsar_nu", unit: "1/s" },
      { tex: String.raw`\dot\nu`, key: "pulsar_nudot", unit: "1/s²" },
    ],
  },
  longer: {
    tex: String.raw`\dot P = \frac{|\dot\nu|}{\nu^2}`,
    symbols: [
      { tex: String.raw`\dot P`, key: "pulsar_Pdot", unit: "s/s" },
      { tex: String.raw`\nu`, key: "pulsar_nu", unit: "1/s" },
      { tex: String.raw`\dot\nu`, key: "pulsar_nudot", unit: "1/s²" },
    ],
  },
  birth: {
    tex: String.raw`P_b = \sqrt{P^2 - 2\,P\dot P\,t}`,
    symbols: [
      { tex: "P_b", key: "pulsar_Pb", unit: "s" },
      { tex: "P", key: "pulsar_P", unit: "s" },
      { tex: String.raw`\dot P`, key: "pulsar_Pdot", unit: "s/s" },
      { tex: "t", key: "pulsar_t", unit: "s" },
    ],
  },
});
