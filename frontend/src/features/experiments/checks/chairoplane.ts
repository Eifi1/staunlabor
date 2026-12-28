import { exhibitChecks } from "../check-types";
import cases from "./chairoplane.json";

const THETA = { tex: String.raw`\theta`, key: "chairoplane_theta", unit: "°" };
const TURN = { tex: "T", key: "chairoplane_T", unit: "s" };
const ARM = { tex: "R", key: "chairoplane_R", unit: "m" };
const CHAIN = { tex: "L", key: "chairoplane_L", unit: "m" };
const GRAVITY = { tex: "g", key: "chairoplane_g", unit: "m/s²" };

/** The angle from the time of a turn, for the two rides of the table. */
const FROM_TURN = {
  tex: String.raw`\begin{gathered}\tan\theta = \\ \frac{4\pi^2}{T^2}\cdot\frac{R + L\sin\theta}{g}\end{gathered}`,
  symbols: [THETA, TURN, ARM, CHAIN, GRAVITY],
};

export const CHECKS = exhibitChecks(cases, {
  pendulum: {
    tex: String.raw`T = 2\pi\sqrt{\frac{L\cos\theta}{g}}`,
    symbols: [TURN, CHAIN, THETA, GRAVITY],
  },
  copenhagen: FROM_TURN,
  gothenburg: FROM_TURN,
  timed: {
    tex: String.raw`n = \frac{1}{\cos\theta}`,
    symbols: [{ tex: "n", key: "chairoplane_n" }, THETA],
  },
  turn: {
    tex: String.raw`\begin{gathered}T = 2\pi\sqrt{\frac{R + L\sin\theta}{g\tan\theta}} \\ = 6.19\ \text{s}\end{gathered}`,
    symbols: [TURN, ARM, CHAIN, THETA, GRAVITY],
  },
  riders: {
    tex: String.raw`\frac{S_2}{S_1} = \frac{m_2\,g/\cos\theta}{m_1\,g/\cos\theta} = \frac{m_2}{m_1}`,
    symbols: [
      { tex: "S_1,\\ S_2", key: "chairoplane_S", unit: "N" },
      { tex: "m_1,\\ m_2", key: "chairoplane_m", unit: "kg" },
      GRAVITY,
      THETA,
    ],
  },
});
