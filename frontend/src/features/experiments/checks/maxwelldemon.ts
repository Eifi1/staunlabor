import { exhibitChecks } from "../check-types";
import cases from "./maxwelldemon.json";

const HEAT = { tex: "Q", key: "maxwelldemon_heat", unit: "J" };
const BOLTZMANN = { tex: "k", key: "maxwelldemon_boltzmann", unit: "J/K" };
const TEMPERATURE = { tex: "T", key: "maxwelldemon_temperature", unit: "K" };
const ENERGY = { tex: String.raw`\varepsilon`, key: "maxwelldemon_energy" };
const WORK = { tex: "W", key: "maxwelldemon_work", unit: "J" };
const SHARE = { tex: "p_i", key: "maxwelldemon_share" };
const MEAN = { tex: String.raw`\varepsilon_i`, key: "maxwelldemon_mean" };

export const CHECKS = exhibitChecks(cases, {
  bit: {
    tex: String.raw`Q = k\,T \ln 2 \approx 3 \cdot 10^{-21}\ \text{J}`,
    symbols: [HEAT, BOLTZMANN, TEMPERATURE],
  },
  measured: {
    tex: String.raw`\frac{Q}{k\,T} = 0.72 \pm 0.15`,
    symbols: [HEAT, BOLTZMANN, TEMPERATURE],
  },
  hot: {
    tex: String.raw`T_{\mathrm r} = 300\ \text{K} \cdot \frac{\int_1^\infty \varepsilon\, e^{-\varepsilon}\, d\varepsilon}{\int_1^\infty e^{-\varepsilon}\, d\varepsilon}`,
    symbols: [{ tex: String.raw`T_{\mathrm r}`, key: "maxwelldemon_right", unit: "K" }, ENERGY],
  },
  cold: {
    tex: String.raw`T_{\mathrm l} = 300\ \text{K} \cdot \frac{\int_0^1 \varepsilon\, e^{-\varepsilon}\, d\varepsilon}{\int_0^1 e^{-\varepsilon}\, d\varepsilon}`,
    symbols: [{ tex: String.raw`T_{\mathrm l}`, key: "maxwelldemon_left", unit: "K" }, ENERGY],
  },
  worth: {
    tex: String.raw`W = -60\,k\,T \sum_i p_i \ln \frac{\varepsilon_i}{2\,p_i}`,
    symbols: [WORK, BOLTZMANN, TEMPERATURE, SHARE, MEAN],
  },
  bill: {
    tex: String.raw`Q = 412 \cdot k\,T \ln 2`,
    symbols: [HEAT, BOLTZMANN, TEMPERATURE],
  },
});
