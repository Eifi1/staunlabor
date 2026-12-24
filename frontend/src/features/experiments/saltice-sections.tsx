/**
 * The text below the salted ice's play: `SalticeModel`, `SalticeComputed`, `SalticeTrick`.
 *
 * Apart from `saltice-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `saltice-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { LineView, RoadView } from "./saltice-views";

/** Every symbol of the page's formulas, its unit; its meaning is `experiments.saltice.symbols.<key>`. */
const SYMBOLS = {
  dT: { tex: String.raw`\Delta T`, unit: "K" },
  i: { tex: "i" },
  Kf: { tex: "K_f", unit: "K·kg/mol" },
  b: { tex: "b", unit: "mol/kg" },
  M: { tex: "M", unit: "g" },
  S: { tex: "S", unit: "g" },
  p: { tex: "p", unit: "%" },
  L: { tex: "L", unit: "J/g" },
  q: { tex: "q", unit: "J/g" },
  C: { tex: "C", unit: "J/K" },
  T: { tex: "T", unit: "°C" },
  T0: { tex: "T_0", unit: "°C" },
  Q: { tex: "Q", unit: "J" },
  H: { tex: "H", unit: "J" },
  m: { tex: "m", unit: "g" },
  s: { tex: "s", unit: "g" },
  ci: { tex: "c_i, c_s, c_b", unit: "J/(g·K)" },
} as const;
type SymbolKey = keyof typeof SYMBOLS;

/** One formula, its sentence, and every symbol in it with its meaning and unit. */
function Formula({ tex, reads, symbols }: { tex: string; reads: string; symbols: readonly SymbolKey[] }) {
  const { t } = useTranslation();
  return (
    <Equation
      tex={tex}
      reads={t(`experiments.saltice.${reads}`)}
      symbols={symbols.map((key) => ({ ...SYMBOLS[key], meaning: t(`experiments.saltice.symbols.${key}`) }))}
    />
  );
}

export function SalticeModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.saltice.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Formula tex={String.raw`\Delta T = i\,K_f\,b`} reads="model.line" symbols={["dT", "i", "Kf", "b"]} />
      <p>{m("line_numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <LineView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.saltice.line_view.caption")}
        </figcaption>
      </figure>
      <Formula tex={String.raw`M = S \cdot \frac{100 - p}{p}`} reads="model.lever" symbols={["M", "S", "p"]} />
      <p>{m("lever_numbers")}</p>
      <Formula
        tex={String.raw`M L + S q = C \cdot (0\,^\circ\mathrm{C} - T)`}
        reads="model.closed"
        symbols={["M", "L", "S", "q", "C", "T"]}
      />
      <p>{m("closed_numbers")}</p>
      <p>{m("end")}</p>
    </>
  );
}

export function SalticeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.saltice.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Formula
        tex={String.raw`\begin{gathered} H(T, M, S) = H(T_0, 0, 0) + Q \\ H = M L + S q \\ {} + (m - M)\,c_i\,T + (s - S)\,c_s\,T \\ {} + (M + S)\,c_b\,T \end{gathered}`}
        reads="computed.balance"
        symbols={["H", "T", "T0", "M", "S", "m", "s", "Q", "L", "q", "ci"]}
      />
      <p>{c("solved")}</p>
      <p>{c("table")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SalticeTrick() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.saltice.sweet.${key}`);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("numbers")}</p>
      <p>{s("road")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <RoadView />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.saltice.road_view.caption")}
        </figcaption>
      </figure>
      <p>{s("practice")}</p>
    </>
  );
}
