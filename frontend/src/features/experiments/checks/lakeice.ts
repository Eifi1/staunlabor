import { exhibitChecks } from "../check-types";
import cases from "./lakeice.json";

const THICKNESS = { tex: "h", key: "lakeice_h", unit: "cm" };
const TONE = { tex: "f", key: "lakeice_f", unit: "Hz" };

export const CHECKS = exhibitChecks(cases, {
  film: { tex: String.raw`f = 725\ \text{Hz}, \quad h = 4.3\ \text{cm}`, symbols: [TONE, THICKNESS] },
  quake: { tex: String.raw`f = 195\ \text{Hz}, \quad h = 16\ \text{cm}`, symbols: [TONE, THICKNESS] },
  storvatnet: { tex: String.raw`f = 163.9\ \text{Hz}, \quad h = 18\ \text{cm}`, symbols: [TONE, THICKNESS] },
  langvannet: { tex: String.raw`f = 129.5\ \text{Hz}, \quad h = 22.5\ \text{cm}`, symbols: [TONE, THICKNESS] },
  kraakskarvatnet: { tex: String.raw`f = 131.7\ \text{Hz}, \quad h = 24.5\ \text{cm}`, symbols: [TONE, THICKNESS] },
  lead: {
    tex: String.raw`\begin{gathered} \Delta t = \frac{r}{c} - \frac{r}{v} \\[4pt] r = 100\ \text{m}, \quad c = 329\ \text{m/s} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "lakeice_dt", unit: "s" },
      { tex: "r", key: "lakeice_r", unit: "m" },
      { tex: "c", key: "lakeice_c", unit: "m/s" },
      { tex: "v", key: "lakeice_v", unit: "m/s" },
    ],
  },
});
