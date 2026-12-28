import { exhibitChecks } from "../check-types";
import cases from "./enigma.json";

const cables = { tex: "n", key: "enigma_n" };

export const CHECKS = exhibitChecks(cases, {
  lamp: { tex: String.raw`E(\text{G}) = \text{P} \to 16`, symbols: [{ tex: "E", key: "enigma_e" }] },
  double: {
    tex: String.raw`\begin{gathered} \text{ADU} \to \text{ADV} \\ {} \to \text{AEW} \to \text{BFX} \end{gathered}`,
    symbols: [{ tex: String.raw`\text{ADU}`, key: "enigma_windows" }],
  },
  plugs: {
    tex: String.raw`K_n = \frac{26!}{(26-2n)!\;n!\;2^n}`,
    symbols: [{ tex: "K_n", key: "enigma_kn" }, cables],
  },
  orders: { tex: String.raw`Z_0 = 5 \cdot 4 \cdot 3 \cdot 26^3`, symbols: [{ tex: "Z_0", key: "enigma_z0" }] },
  clashes: { tex: String.raw`c_5 = 3`, symbols: [{ tex: "c_5", key: "enigma_c5" }] },
  never: { tex: String.raw`h_{\text{A}} = 0`, symbols: [{ tex: String.raw`h_{\text{A}}`, key: "enigma_ha" }] },
});
