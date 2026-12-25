import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./foucault.json";
import { G, T_PERIOD } from "./symbols";

const PLANE_RATE: CheckSymbol = { tex: String.raw`\omega_F`, key: "plane_rate", unit: "°/h" };
const EARTH_RATE: CheckSymbol = { tex: String.raw`\Omega`, key: "earth_rate", unit: "rad/s" };
const LATITUDE: CheckSymbol = { tex: String.raw`\varphi`, key: "latitude", unit: "°" };
const STELLAR_DAY: CheckSymbol = { tex: String.raw`T_\star`, key: "stellar_day", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  winterthur: {
    tex: String.raw`\omega_F = \Omega\,\sin\varphi = \frac{360^\circ\,\sin\varphi}{T_\star}`,
    symbols: [PLANE_RATE, EARTH_RATE, LATITUDE, STELLAR_DAY],
  },
  pole: {
    tex: String.raw`T_{360} = \frac{2\pi}{\Omega\,\sin 90^\circ} = T_\star`,
    symbols: [{ tex: String.raw`T_{360}`, key: "full_turn", unit: "h" }, EARTH_RATE, STELLAR_DAY],
  },
  south: {
    tex: String.raw`\omega_F = \frac{360^\circ\,\sin\varphi}{T_\star} < 0 \quad \text{for} \quad \varphi < 0`,
    symbols: [PLANE_RATE, LATITUDE, STELLAR_DAY],
  },
  period: {
    tex: String.raw`T = 2\pi\sqrt{\frac{L}{g}}`,
    symbols: [T_PERIOD, { tex: "L", key: "foucault_length", unit: "m" }, G],
  },
});
