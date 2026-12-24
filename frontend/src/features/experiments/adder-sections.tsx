/**
 * The text below the play on reckoning with switches: `AdderModel`, `AdderComputed`, `AdderTrick`.
 *
 * Apart from `adder-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `adder-views.tsx` and
 * `adder-trick.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { CircuitsView, CountView } from "./adder-trick";

/** The digits' values, the half adder, the full adder, and an exclusive or from four NAND. */
function PlaceEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.adder.model.${key}`);
  const s = (key: string) => t(`experiments.adder.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`A = \sum_{j=0}^{n-1} a_j\,2^j = a_0 + 2\,a_1 + 4\,a_2 + 8\,a_3`}
        reads={m("value")}
        symbols={[
          { tex: "A", meaning: s("A") },
          { tex: "a_j", meaning: s("aj") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("half_intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} x = a \oplus b, \qquad g = a\,b \\ a + b = 2\,g + x \end{gathered}`}
        reads={m("half")}
        symbols={[
          { tex: "a, b", meaning: s("ab") },
          { tex: "x", meaning: s("x") },
          { tex: "g", meaning: s("g") },
          { tex: String.raw`\oplus`, meaning: s("xor") },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} s = x \oplus c, \qquad c' = g \lor x\,c \\ a + b + c = 2\,c' + s \end{gathered}`}
        reads={m("full")}
        symbols={[
          { tex: "c", meaning: s("c") },
          { tex: "s", meaning: s("s") },
          { tex: "c'", meaning: s("c1") },
          { tex: String.raw`\lor`, meaning: s("or") },
        ]}
      />
      <p>{m("full_numbers")}</p>
      <Equation
        tex={String.raw`a \oplus b = \overline{\;\overline{a\,h}\;\,\overline{h\,b}\;}, \qquad h = \overline{a\,b}`}
        reads={m("nand")}
        symbols={[
          { tex: String.raw`\overline{a\,b}`, meaning: s("nand") },
          { tex: "h", meaning: s("h") },
        ]}
      />
      <p>{m("nand_numbers")}</p>
    </>
  );
}

/** The whole row, its slowest change, the reading with a minus sign, and how far a carry runs. */
function RowEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.adder.model.${key}`);
  const s = (key: string) => t(`experiments.adder.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`A + B + c_0 = 2^n\,c_n + S`}
        reads={m("row")}
        symbols={[
          { tex: "A, B", meaning: s("AB") },
          { tex: "c_0", meaning: s("c0") },
          { tex: "c_n", meaning: s("cn") },
          { tex: "S", meaning: s("S") },
        ]}
      />
      <p>{m("row_numbers")}</p>
      <Equation
        tex={String.raw`T_n = 3 + 2\,(n - 1) = 2\,n + 1`}
        reads={m("delay")}
        symbols={[
          { tex: "T_n", meaning: s("T") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{m("delay_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} A_{\pm} = -a_{n-1}\,2^{n-1} + \sum_{j=0}^{n-2} a_j\,2^j \\ -B \equiv \overline{B} + 1 \pmod{2^n} \end{gathered}`}
        reads={m("signed")}
        symbols={[
          { tex: String.raw`A_{\pm}`, meaning: s("Apm") },
          { tex: String.raw`\overline{B}`, meaning: s("Bbar") },
          { tex: String.raw`\bmod`, meaning: s("mod") },
        ]}
      />
      <p>{m("signed_numbers")}</p>
      <Equation
        tex={String.raw`\begin{gathered} a_n = \sum_{v=1}^{n} p_n(v) \le \log_2 n \quad (n \ge 2) \\ p_n(v) = p_{n-1}(v) + \frac{1 - p_{n-v}(v)}{2^{v+1}} \end{gathered}`}
        reads={m("mean")}
        symbols={[
          { tex: "a_n", meaning: s("an") },
          { tex: "p_n(v)", meaning: s("pn") },
          { tex: "v", meaning: s("v") },
        ]}
      />
      <p>{m("mean_numbers")}</p>
      <p>{m("history")}</p>
    </>
  );
}

export function AdderModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.adder.model.intro")}</p>
      <PlaceEquations />
      <RowEquations />
    </>
  );
}

export function AdderComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.adder.computed.${key}`);
  const s = (key: string) => t(`experiments.adder.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`y_i(k + 1) = f_i\big(u_i(k),\, w_i(k)\big)`}
        reads={c("step")}
        symbols={[
          { tex: "y_i", meaning: s("y") },
          { tex: "u_i, w_i", meaning: s("uw") },
          { tex: "f_i", meaning: s("f") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{c("wide")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The trick, for the place that is open in the play, at rest: its wires counted, its switches as wiring. */
export function AdderTrick({ a, b, c, value }: { a: number; b: number; c: number; value: number }) {
  const { t } = useTranslation();
  const w = (key: string, values?: Record<string, string>) => t(`experiments.adder.sweet.${key}`, values);
  return (
    <>
      <p>{w("count")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CountView count={a + b + c} />
        <figcaption className="text-center text-caption text-muted">
          {w("count_caption", { value: String(value) })}
        </figcaption>
      </figure>
      <p>{w("wiring")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <CircuitsView a={a} b={b} />
        <figcaption className="text-center text-caption text-muted">{w("wiring_caption")}</figcaption>
      </figure>
      <p>{w("relay")}</p>
    </>
  );
}
