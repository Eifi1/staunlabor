/**
 * The text below the split picture's play: `SharesModel`, `SharesComputed`, `SharesTrick`.
 *
 * Apart from `shares-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `shares-test-card.tsx`
 * the second card, `shares-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./shares-views";

/** The sharing rule and what the two sheets show stacked. */
function ShareEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.shares.model.${key}`);
  const s = (key: string) => t(`experiments.shares.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P(a_i = j) = \tfrac{1}{6}, \qquad b_i = \begin{cases} a_i, & x_i = 0 \\ \bar a_i, & x_i = 1 \end{cases}`}
        reads={m("share")}
        symbols={[
          { tex: "a_i", meaning: s("a") },
          { tex: "b_i", meaning: s("b") },
          { tex: String.raw`\bar a_i`, meaning: s("abar") },
          { tex: "x_i", meaning: s("x") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <Equation
        tex={String.raw`H(a \lor a) = 2, \qquad H(a \lor \bar a) = 4, \qquad \alpha = \frac{4 - 2}{m} = \frac{1}{2}, \quad m = 4`}
        reads={m("stack")}
        symbols={[
          { tex: "H", meaning: s("H") },
          { tex: String.raw`\lor`, meaning: s("or") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "m", meaning: s("m") },
        ]}
      />
      <p>{m("stack_numbers")}</p>
    </>
  );
}

/** One sheet alone, and the test a reader can run on it. */
function AloneEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.shares.model.${key}`);
  const s = (key: string) => t(`experiments.shares.symbols.${key}`);
  return (
    <>
      <p>{m("alone_intro")}</p>
      <Equation
        tex={String.raw`P(b_i = j \mid x_i = 0) = P(a_i = j) = \tfrac{1}{6} = P(\bar a_i = j) = P(b_i = j \mid x_i = 1)`}
        reads={m("alone")}
        symbols={[
          { tex: "b_i", meaning: s("b") },
          { tex: "x_i", meaning: s("x") },
          { tex: "j", meaning: s("j") },
        ]}
      />
      <p>{m("test_intro")}</p>
      <Equation
        tex={String.raw`\chi^2 = \sum_{r,c} \frac{(O_{rc} - E_{rc})^2}{E_{rc}}, \quad E_{rc} = \frac{O_{r\cdot}\,O_{\cdot c}}{N}, \quad k = (2 - 1)(6 - 1) = 5`}
        reads={m("test")}
        symbols={[
          { tex: String.raw`\chi^2`, meaning: s("chi") },
          { tex: "O_{rc}", meaning: s("O") },
          { tex: "E_{rc}", meaning: s("E") },
          { tex: "N", meaning: s("N") },
          { tex: "k", meaning: s("k") },
        ]}
      />
      <p>{m("test_numbers")}</p>
    </>
  );
}

/** A shift, and the eye that merges the dots. */
function ShiftEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.shares.model.${key}`);
  const s = (key: string) => t(`experiments.shares.symbols.${key}`);
  return (
    <>
      <p>{m("shift_intro")}</p>
      <Equation
        tex={String.raw`P_s = 1 - \left(1 - \tfrac{1}{2}\right)\left(1 - \tfrac{1}{2}\right) = \tfrac{3}{4}`}
        reads={m("shift")}
        symbols={[{ tex: "P_s", meaning: s("Ps") }]}
      />
      <p>{m("shift_numbers")}</p>
      <p>{m("eye_intro")}</p>
      <Equation
        tex={String.raw`V = 2\arctan\frac{S}{2D} \ \Rightarrow\ D = \frac{S}{2\tan(V/2)}, \qquad V = 1' = \frac{\pi}{10\,800}\ \text{rad}`}
        reads={m("eye")}
        symbols={[
          { tex: "V", meaning: s("V"), unit: "rad" },
          { tex: "S", meaning: s("S"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{m("eye_numbers")}</p>
    </>
  );
}

export function SharesModel() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.shares.model.intro")}</p>
      <ShareEquations />
      <AloneEquations />
      <ShiftEquations />
    </>
  );
}

export function SharesComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.shares.computed.${key}`);
  const s = (key: string) => t(`experiments.shares.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`a_i = \left\lfloor 6\,u_i \right\rfloor, \qquad u_i \in [0, 1)`}
        reads={c("draw")}
        symbols={[
          { tex: "a_i", meaning: s("a") },
          { tex: "u_i", meaning: s("u") },
        ]}
      />
      <Equation
        tex={String.raw`p = Q\!\left(\tfrac{k}{2}, y\right) = \operatorname{erfc}\sqrt{y} + e^{-y} \sum_{j=1}^{(k-1)/2} \frac{y^{\,j - 1/2}}{\Gamma(j + \tfrac{1}{2})}, \qquad y = \frac{\chi^2}{2}`}
        reads={c("pvalue")}
        symbols={[
          { tex: "p", meaning: s("p") },
          { tex: "k", meaning: s("k") },
          { tex: "y", meaning: s("y") },
          { tex: String.raw`\Gamma`, meaning: s("Gamma") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SharesTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.shares.sweet.trick")}</p>
      <p>{t("experiments.shares.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.shares.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
