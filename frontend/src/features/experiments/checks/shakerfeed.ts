import { exhibitChecks } from "../check-types";
import cases from "./shakerfeed.json";

const WAY = { tex: String.raw`\eta`, key: "shakerfeed_eta", unit: "" };
const SPEED = { tex: "v", key: "shakerfeed_v", unit: "m/s" };
const OMEGA = { tex: String.raw`\omega`, key: "shakerfeed_omega", unit: "1/s" };
const SWING = { tex: "r", key: "shakerfeed_r", unit: "m" };
const SHAKE = { tex: String.raw`\beta`, key: "shakerfeed_beta", unit: "°" };
const SLOPE = { tex: String.raw`\alpha`, key: "shakerfeed_alpha", unit: "°" };
const MU = { tex: String.raw`\mu`, key: "shakerfeed_mu", unit: "" };
const GRAVITY = { tex: "g", key: "shakerfeed_g", unit: "m/s²" };

/** The table's three rows: the part's speed as a share of the track's highest along itself. */
const EFFICIENCY = {
  tex: String.raw`\eta = \frac{v}{\omega\,r\,\cos\beta}`,
  symbols: [WAY, SPEED, OMEGA, SWING, SHAKE],
};

export const CHECKS = exhibitChecks(cases, {
  climbs: EFFICIENCY,
  slips: EFFICIENCY,
  level: EFFICIENCY,
  half: {
    tex: String.raw`\begin{gathered} q = \frac{\cos 2\pi n + 2\pi^2 n^2 - 1}{2\pi n - \sin 2\pi n} \\[4pt] \Gamma = \sqrt{q^2 + 1} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Gamma`, key: "shakerfeed_Gamma", unit: "" },
      { tex: "n", key: "shakerfeed_n", unit: "" },
      { tex: "q", key: "shakerfeed_q", unit: "" },
    ],
  },
  sideways: { tex: String.raw`\eta = -\sin\frac{\pi\,\tan\alpha}{2\,\mu}`, symbols: [WAY, SLOPE, MU] },
  least: {
    tex: String.raw`r_+ = \frac{g}{\omega^2}\,\frac{\mu\cos\alpha + \sin\alpha}{\cos\beta + \mu\sin\beta}`,
    symbols: [{ tex: "r_+", key: "shakerfeed_rplus", unit: "m" }, GRAVITY, OMEGA, MU, SLOPE, SHAKE],
  },
});
