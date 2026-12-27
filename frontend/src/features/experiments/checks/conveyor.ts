import { exhibitChecks } from "../check-types";
import cases from "./conveyor.json";

const MASS = { tex: "m", key: "conveyor_m", unit: "kg" };
const SPEED = { tex: "v", key: "conveyor_v", unit: "m/s" };
const FRICTION = { tex: String.raw`\mu`, key: "conveyor_mu" };
const GRAVITY = { tex: "g", key: "conveyor_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  crate: {
    tex: String.raw`\begin{aligned} W &= m\,v^2 \\ m &= 300\ \text{kg}, \quad v = 1.2\ \text{m/s} \end{aligned}`,
    symbols: [{ tex: "W", key: "conveyor_W", unit: "J" }, MASS, SPEED],
  },
  heat: {
    tex: String.raw`\begin{aligned} Q &= \tfrac{1}{2}\,m\,v^2 \\ m &= 20\ \text{kg}, \quad v = 2\ \text{m/s} \end{aligned}`,
    symbols: [{ tex: "Q", key: "conveyor_Q", unit: "J" }, MASS, SPEED],
  },
  time: {
    tex: String.raw`\begin{aligned} t &= \frac{v}{\mu\,g} \\ v &= 3\ \text{m/s}, \quad \mu = 0.7 \end{aligned}`,
    symbols: [{ tex: "t", key: "conveyor_t", unit: "s" }, SPEED, FRICTION, GRAVITY],
  },
  rub: {
    tex: String.raw`\begin{aligned} \Delta s &= \frac{v^2}{2\,\mu\,g} \\ v &= 2\ \text{m/s}, \quad \mu = 0.3 \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta s`, key: "conveyor_ds", unit: "m" }, SPEED, FRICTION, GRAVITY],
  },
  twice: {
    tex: String.raw`\begin{aligned} s_B &= 2\,s_K = \mu\,g\,t^2 \\ t &= \frac{v}{\mu\,g}, \quad \mu = 0.1 \end{aligned}`,
    symbols: [
      { tex: "s_B", key: "conveyor_sB", unit: "m" },
      { tex: "s_K", key: "conveyor_sK", unit: "m" },
      { tex: "t", key: "conveyor_t", unit: "s" },
      SPEED,
      FRICTION,
      GRAVITY,
    ],
  },
  steps: {
    tex: String.raw`\begin{aligned} Q &= N\cdot\tfrac{1}{2}\,m\left(\frac{v}{N}\right)^{2} \\ N &= 4, \quad m = 20\ \text{kg} \\ v &= 2\ \text{m/s} \end{aligned}`,
    symbols: [
      { tex: "Q", key: "conveyor_Q", unit: "J" },
      { tex: "N", key: "conveyor_N" },
      MASS,
      { tex: "v", key: "conveyor_v", unit: "m/s" },
    ],
  },
});
