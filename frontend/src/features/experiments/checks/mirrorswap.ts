import { exhibitChecks } from "../check-types";
import cases from "./mirrorswap.json";

const FROM = { tex: String.raw`x,\,y,\,z`, key: "mirrorswap_xyz" };
const IMAGE = { tex: "M", key: "mirrorswap_M" };

export const CHECKS = exhibitChecks(cases, {
  front: {
    tex: String.raw`(x,\,y,\,z) \to (x,\,y,\,-z)`,
    symbols: [FROM],
  },
  lake: {
    tex: String.raw`(x,\,y,\,z) \to (x,\,-y,\,z)`,
    symbols: [FROM],
  },
  round: {
    tex: String.raw`\begin{aligned} R\,(x,\,y,\,z) &= (-x,\,y,\,-z) \\ M\,(x,\,y,\,z) &= (x,\,y,\,-z) \end{aligned}`,
    symbols: [{ tex: "R", key: "mirrorswap_R" }, IMAGE, FROM],
  },
  hands: {
    tex: String.raw`\det M = -1`,
    symbols: [IMAGE],
  },
  rolled: {
    tex: String.raw`\gamma = 2\,\beta`,
    symbols: [
      { tex: String.raw`\gamma`, key: "mirrorswap_gamma", unit: "°" },
      { tex: String.raw`\beta`, key: "mirrorswap_beta", unit: "°" },
    ],
  },
  half: {
    tex: String.raw`\tan\delta = \frac{\sin\varphi}{1 + \cos\varphi}`,
    symbols: [
      { tex: String.raw`\delta`, key: "mirrorswap_delta", unit: "°" },
      { tex: String.raw`\varphi`, key: "mirrorswap_phi", unit: "°" },
    ],
  },
});
