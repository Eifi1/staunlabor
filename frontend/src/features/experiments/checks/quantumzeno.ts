import { exhibitChecks } from "../check-types";
import cases from "./quantumzeno.json";

const SHARE = { tex: "P_2", key: "quantumzeno_P2" };
const LOOKS = { tex: "n", key: "quantumzeno_n" };

export const CHECKS = exhibitChecks(cases, {
  eight: {
    tex: String.raw`P_2 = \tfrac12\left[1 - \cos^8\!\left(\tfrac{\pi}{8}\right)\right]`,
    symbols: [SHARE],
  },
  sixty_four: {
    tex: String.raw`P_2 = \tfrac12\left[1 - \cos^{64}\!\left(\tfrac{\pi}{64}\right)\right]`,
    symbols: [SHARE],
  },
  pulses: {
    tex: String.raw`P_2 = 0.095, \quad n = 16`,
    symbols: [SHARE, LOOKS],
  },
  observed: {
    tex: String.raw`P_2 = 0.194 \pm 0.02, \quad n = 8`,
    symbols: [SHARE, LOOKS],
  },
  never: {
    tex: String.raw`P_0 = \left[\cos^2\!\left(\tfrac{\pi}{2n}\right)\right]^n, \quad n = 64`,
    symbols: [{ tex: "P_0", key: "quantumzeno_P0" }, LOOKS],
  },
  full_turn: {
    tex: String.raw`P_2 = \tfrac12\left[1 - \cos^4\!\left(\tfrac{2\pi}{4}\right)\right]`,
    symbols: [SHARE],
  },
});
