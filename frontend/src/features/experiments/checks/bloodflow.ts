import { exhibitChecks } from "../check-types";
import cases from "./bloodflow.json";

const SHIFT = { tex: String.raw`\Delta f`, key: "bloodflow_shift", unit: "Hz" };
const READ = { tex: String.raw`\Delta f'`, key: "bloodflow_read", unit: "Hz" };
const PITCH = { tex: "f_0", key: "bloodflow_f0", unit: "MHz" };
const SPEED = { tex: "v", key: "bloodflow_v", unit: "cm/s" };
const ANGLE = { tex: String.raw`\theta`, key: "bloodflow_theta", unit: "°" };
const SOUND = { tex: "c", key: "bloodflow_c", unit: "m/s" };
const RATE = { tex: String.raw`f_\text{P}`, key: "bloodflow_rate", unit: "1/s" };

export const CHECKS = exhibitChecks(cases, {
  echo: {
    tex: String.raw`\begin{gathered} \Delta f = \frac{2\,f_0\,v}{c} \\[4pt] f_0 = 2.50\ \text{MHz} \\ v = 20.0\ \text{cm/s} \end{gathered}`,
    symbols: [SHIFT, PITCH, SPEED, SOUND],
  },
  across: {
    tex: String.raw`\begin{gathered} \Delta f \propto \cos\theta \\ \cos 90^\circ = 0 \end{gathered}`,
    symbols: [SHIFT, ANGLE],
  },
  twice: {
    tex: String.raw`\begin{gathered} f_\text{P} \ge 2\,\Delta f \\ f_\text{P} = 2000\ \text{1/s} \end{gathered}`,
    symbols: [RATE, SHIFT],
  },
  backwards: {
    tex: String.raw`\begin{gathered} \Delta f' = \Delta f - f_\text{P} \\ \Delta f = 3600\ \text{Hz} \\ f_\text{P} = 6000\ \text{1/s} \end{gathered}`,
    symbols: [READ, SHIFT, RATE],
  },
  depth: {
    tex: String.raw`\begin{gathered} d = \frac{c}{2\,f_\text{P}} \\[4pt] f_\text{P} = 8000\ \text{1/s} \end{gathered}`,
    symbols: [{ tex: "d", key: "bloodflow_d", unit: "cm" }, SOUND, RATE],
  },
  angle: {
    tex: String.raw`\begin{gathered} q = \frac{\cos\theta}{\cos(\theta + 5^\circ)} - 1 \\[4pt] \theta = 60^\circ \end{gathered}`,
    symbols: [{ tex: "q", key: "bloodflow_q" }, ANGLE],
  },
});
