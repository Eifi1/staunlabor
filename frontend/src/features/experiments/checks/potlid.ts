import { exhibitChecks } from "../check-types";
import cases from "./potlid.json";

const P = { tex: "P", key: "potlid_P", unit: "W" };
const PhiV = { tex: String.raw`\Phi_V`, key: "potlid_PhiV", unit: "W" };
const L = { tex: "L", key: "potlid_L", unit: "J/kg" };

const HEATING = {
  tex: String.raw`m\,c\,\frac{\mathrm{d}T}{\mathrm{d}t} = P - \Phi(T)`,
  symbols: [
    { tex: "m", key: "potlid_m", unit: "kg" },
    { tex: "c", key: "potlid_c", unit: "J/(kg·K)" },
    { tex: "T", key: "potlid_T", unit: "°C" },
    { tex: "t", key: "potlid_t", unit: "s" },
    P,
    { tex: String.raw`\Phi(T)`, key: "potlid_Phi", unit: "W" },
  ],
};
const KEEPING = {
  tex: String.raw`P = \Phi_V + \Phi_O + \Phi_W`,
  symbols: [
    P,
    PhiV,
    { tex: String.raw`\Phi_O`, key: "potlid_PhiO", unit: "W" },
    { tex: String.raw`\Phi_W`, key: "potlid_PhiW", unit: "W" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  heat_open: HEATING,
  heat_lid: HEATING,
  keep_open: KEEPING,
  keep_lid: KEEPING,
  lost: {
    tex: String.raw`m_V = \int_0^t \frac{\Phi_V}{L}\,\mathrm{d}t`,
    symbols: [{ tex: "m_V", key: "potlid_mV", unit: "kg" }, PhiV, L, { tex: "t", key: "potlid_t", unit: "s" }],
  },
  vapour: {
    tex: String.raw`\Phi_V = L\,A\,\beta\,(\varrho_S - \varrho_R)`,
    symbols: [
      PhiV,
      L,
      { tex: "A", key: "potlid_A", unit: "m²" },
      { tex: String.raw`\beta`, key: "potlid_beta", unit: "m/s" },
      { tex: String.raw`\varrho_S`, key: "potlid_rhoS", unit: "kg/m³" },
      { tex: String.raw`\varrho_R`, key: "potlid_rhoR", unit: "kg/m³" },
    ],
  },
});
