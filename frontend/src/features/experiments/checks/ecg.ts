import { exhibitChecks } from "../check-types";
import cases from "./ecg.json";

export const CHECKS = exhibitChecks(cases, {
  along: {
    tex: String.raw`\begin{gathered} \frac{U_{II}}{p} = \cos(\alpha - 60^\circ), \\[0.4em] \alpha = 60^\circ \end{gathered}`,
    symbols: [
      { tex: "U_{II}", key: "ecg_U2", unit: "mV" },
      { tex: "p", key: "ecg_p", unit: "mV" },
      { tex: String.raw`\alpha`, key: "ecg_alpha", unit: "°" },
    ],
  },
  across: {
    tex: String.raw`\frac{U_I}{p} = \cos\alpha, \qquad \alpha = 90^\circ`,
    symbols: [
      { tex: "U_I", key: "ecg_U1", unit: "mV" },
      { tex: "p", key: "ecg_p", unit: "mV" },
      { tex: String.raw`\alpha`, key: "ecg_alpha", unit: "°" },
    ],
  },
  sum: {
    tex: String.raw`\begin{gathered} \frac{U_{II}}{p} = \frac{U_I + U_{III}}{p} \\[0.4em] = \cos\alpha + \cos(\alpha - 120^\circ), \\[0.4em] \alpha = 20^\circ \end{gathered}`,
    symbols: [
      { tex: "U_{II}", key: "ecg_U2", unit: "mV" },
      { tex: "U_I", key: "ecg_U1", unit: "mV" },
      { tex: "U_{III}", key: "ecg_U3", unit: "mV" },
      { tex: "p", key: "ecg_p", unit: "mV" },
      { tex: String.raw`\alpha`, key: "ecg_alpha", unit: "°" },
    ],
  },
  read: {
    tex: String.raw`\begin{gathered} \alpha = \arctan\frac{2\,U_{II} - U_I}{\sqrt{3}\;U_I}, \\[0.4em] U_I = \cos 25^\circ, \quad U_{II} = \cos 85^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "ecg_alpha", unit: "°" },
      { tex: "U_I", key: "ecg_U1_share" },
      { tex: "U_{II}", key: "ecg_U2_share" },
    ],
  },
  swapped: {
    tex: String.raw`\begin{gathered} \alpha' = 180^\circ \\ {} + \arctan\frac{2\,U'_{II} - U'_I}{\sqrt{3}\;U'_I}, \\[0.4em] U'_I = -\cos 60^\circ, \\[0.4em] U'_{II} = \cos(60^\circ - 120^\circ) \end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha'`, key: "ecg_alpha_swapped", unit: "°" },
      { tex: "U'_I", key: "ecg_U1_swapped" },
      { tex: "U'_{II}", key: "ecg_U2_swapped" },
    ],
  },
  lasts: {
    tex: String.raw`t = 80 \ldots 100\ \text{ms}`,
    symbols: [{ tex: "t", key: "ecg_t", unit: "ms" }],
  },
});
