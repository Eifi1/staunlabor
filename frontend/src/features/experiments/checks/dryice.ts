import { exhibitChecks } from "../check-types";
import cases from "./dryice.json";

export const CHECKS = exhibitChecks(cases, {
  normal: {
    tex: String.raw`p_\mathrm{s}(T) = 101\,325\ \text{Pa}`,
    symbols: [
      { tex: String.raw`p_\mathrm{s}`, key: "dryice_ps", unit: "Pa" },
      { tex: "T", key: "dryice_T", unit: "K" },
    ],
  },
  triple: {
    tex: String.raw`p_\mathrm{t} = 5.185\ \text{bar}`,
    symbols: [{ tex: String.raw`p_\mathrm{t}`, key: "dryice_pt", unit: "bar" }],
  },
  own: {
    tex: String.raw`\begin{gathered}\log_{10} p_\mathrm{s} = A - \frac{B}{T + C} \\ A = 6.81228,\quad B = 1301.679 \\ C = -3.494,\quad T = 180\ \text{K}\end{gathered}`,
    symbols: [
      { tex: String.raw`p_\mathrm{s}`, key: "dryice_ps", unit: "bar" },
      { tex: "T", key: "dryice_T", unit: "K" },
      { tex: String.raw`A,\ B,\ C`, key: "dryice_ABC" },
    ],
  },
  bottle: {
    tex: String.raw`p_\mathrm{v}(T) = 60.795\ \text{bar}`,
    symbols: [
      { tex: String.raw`p_\mathrm{v}`, key: "dryice_pv", unit: "bar" },
      { tex: "T", key: "dryice_T", unit: "K" },
    ],
  },
  volume: {
    tex: String.raw`\begin{gathered}V = m\,v \\ m = 1\ \text{kg},\quad v = 0.54367\ \text{m}^3/\text{kg}\end{gathered}`,
    symbols: [
      { tex: "V", key: "dryice_V", unit: "m³" },
      { tex: "m", key: "dryice_m", unit: "kg" },
      { tex: "v", key: "dryice_v", unit: "m³/kg" },
    ],
  },
  room: {
    tex: String.raw`\begin{gathered}c = 1 - \mathrm{e}^{-V/V_\mathrm{r}} \\ V = 0.5466\ \text{m}^3,\quad V_\mathrm{r} = 10\ \text{m}^3\end{gathered}`,
    symbols: [
      { tex: "c", key: "dryice_c" },
      { tex: "V", key: "dryice_V", unit: "m³" },
      { tex: String.raw`V_\mathrm{r}`, key: "dryice_Vr", unit: "m³" },
    ],
  },
});
