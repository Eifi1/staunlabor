/**
 * The text below the play of chance in heredity: `DriftModel`, `DriftComputed`,
 * `DriftTrick`.
 *
 * Apart from `drift-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `drift-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./drift-views";

/** One draw of a generation, how far it throws the share, and what a bottle without chance would keep. */
function DrawEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.drift.model.${key}`);
  const s = (key: string) => t(`experiments.drift.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`P(k \to j) = \binom{2N}{j}\,x^{j}\,(1 - x)^{2N - j}, \qquad x = \frac{k}{2N}`}
        reads={m("draw")}
        symbols={[
          { tex: "N", meaning: s("N") },
          { tex: "k", meaning: s("k") },
          { tex: "j", meaning: s("j") },
          { tex: "x", meaning: s("x") },
          { tex: String.raw`P(k \to j)`, meaning: s("Pkj") },
        ]}
      />
      <p>{m("draw_numbers")}</p>
      <Equation
        tex={String.raw`\overline{x'} = x, \qquad s = \sqrt{\frac{x\,(1 - x)}{2N}}`}
        reads={m("throw")}
        symbols={[
          { tex: String.raw`\overline{x'}`, meaning: s("xnext") },
          { tex: "s", meaning: s("s") },
        ]}
      />
      <p>{m("throw_numbers")}</p>
      <Equation
        tex={String.raw`x^2 + 2x\,(1 - x) + (1 - x)^2 = 1`}
        reads={m("hardy")}
        symbols={[
          { tex: "x^2", meaning: s("xx") },
          { tex: String.raw`2x\,(1 - x)`, meaning: s("xy") },
          { tex: "(1 - x)^2", meaning: s("yy") },
        ]}
      />
    </>
  );
}

/** What the draws add up to: the mixedness, the chance to take over, the time it takes. */
function LongRunEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.drift.model.${key}`);
  const s = (key: string) => t(`experiments.drift.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`H_g = H_0\left(1 - \frac{1}{2N}\right)^{g}`}
        reads={m("mixed")}
        symbols={[
          { tex: "H_g", meaning: s("Hg") },
          { tex: "H_0", meaning: s("H0") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("mixed_numbers")}</p>
      <Equation
        tex={String.raw`P_{\text{all}} = x_0`}
        reads={m("takes_over")}
        symbols={[
          { tex: String.raw`P_{\text{all}}`, meaning: s("Pall") },
          { tex: "x_0", meaning: s("x0") },
        ]}
      />
      <p>{m("newcomer")}</p>
      <Equation
        tex={String.raw`T \approx -\frac{4N\,(1 - x_0)\,\ln(1 - x_0)}{x_0}`}
        reads={m("time")}
        symbols={[{ tex: "T", meaning: s("T") }]}
      />
      <p>{m("time_numbers")}</p>
    </>
  );
}

export function DriftModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.drift.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <DrawEquations />
      <LongRunEquations />
      <p>{m("effective")}</p>
      <p>{m("wild")}</p>
    </>
  );
}

export function DriftComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.drift.computed.${key}`);
  const s = (key: string) => t(`experiments.drift.symbols.${key}`);
  return (
    <>
      <p>{c("dice")}</p>
      <Equation
        tex={String.raw`w_{g+1}(j) = \sum_{k=0}^{2N} w_g(k)\,P(k \to j)`}
        reads={c("handed_on")}
        symbols={[
          { tex: "w_g(k)", meaning: s("w") },
          { tex: "g", meaning: s("g") },
          { tex: String.raw`P(k \to j)`, meaning: s("Pkj") },
          { tex: "N", meaning: s("N") },
        ]}
      />
      <Equation
        tex={String.raw`T_k = 1 + \sum_{j=1}^{2N-1} P(k \to j)\,T_j`}
        reads={c("times")}
        symbols={[{ tex: "T_k", meaning: s("Tk") }]}
      />
      <p>{c("times_numbers")}</p>
      <p>{c("source")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function DriftTrick() {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.drift.sweet.trick")}</p>
      <p>{t("experiments.drift.sweet.numbers")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{t("experiments.drift.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
