import { exhibitChecks } from "../check-types";
import cases from "./carbondioxide.json";

const NOTE = { tex: String.raw`\tilde\nu`, key: "carbondioxide_nu", unit: "1/cm" };
const LIGHT = { tex: "c", key: "carbondioxide_c", unit: "cm/s" };
const OXYGEN = { tex: String.raw`m_\mathrm{O}`, key: "carbondioxide_mO", unit: "kg" };
const CARBON = { tex: String.raw`m_\mathrm{C}`, key: "carbondioxide_mC", unit: "kg" };
const BEND = { tex: String.raw`k_\mathrm{b}`, key: "carbondioxide_kb", unit: "N/m" };
const GIVES = { tex: "A", key: "carbondioxide_A", unit: "1/s" };

const BENDING = {
  tex: String.raw`\tilde\nu = \frac{1}{2\pi c}\sqrt{\frac{2\,k_\mathrm{b}}{m_\mathrm{O}}\Bigl(1 + \frac{2\,m_\mathrm{O}}{m_\mathrm{C}}\Bigr)}`,
  symbols: [NOTE, LIGHT, BEND, OXYGEN, CARBON],
};

export const CHECKS = exhibitChecks(cases, {
  bend: BENDING,
  in_step: {
    tex: String.raw`\tilde\nu = \frac{1}{2\pi c}\sqrt{\frac{k}{m_\mathrm{O}}}`,
    symbols: [NOTE, LIGHT, { tex: "k", key: "carbondioxide_k", unit: "N/m" }, OXYGEN],
  },
  carbon13: BENDING,
  gives_back: {
    tex: String.raw`A = 8\pi\,c\,\tilde\nu^2\,\frac{S}{2}`,
    symbols: [GIVES, LIGHT, NOTE, { tex: "S", key: "carbondioxide_S", unit: "cm" }],
  },
  wait: {
    tex: String.raw`t = \frac{e^{h c \tilde\nu/(k_\mathrm{B} T)} - 1}{A}`,
    symbols: [
      { tex: "t", key: "carbondioxide_t", unit: "s" },
      { tex: "h", key: "carbondioxide_h", unit: "J·s" },
      LIGHT,
      NOTE,
      { tex: String.raw`k_\mathrm{B}`, key: "carbondioxide_kB", unit: "J/K" },
      { tex: "T", key: "carbondioxide_T", unit: "K" },
      GIVES,
    ],
  },
  nitrogen: {
    tex: String.raw`q = 0 \;\Rightarrow\; S = 0`,
    symbols: [
      { tex: "q", key: "carbondioxide_q", unit: "C" },
      { tex: "S", key: "carbondioxide_S", unit: "cm" },
    ],
  },
});
