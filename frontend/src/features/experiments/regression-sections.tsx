/**
 * The text below the play of "After the best comes the middling": `RegressionModel`, `RegressionComputed`,
 * `RegressionTrick`.
 *
 * Apart from `regression-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `regression-views.tsx` the drawings.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { BackView, GaltonView } from "./regression-views";
import { backwards, figures, type Crowd } from "./simulate/regression";

export function RegressionModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.regression.model.${key}`);
  const s = (key: string) => t(`experiments.regression.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <Equation
        tex={String.raw`X_1 = 50 + 10\,(\sqrt{r}\,S + \sqrt{1-r}\,U_1), \qquad X_2 = 50 + 10\,(\sqrt{r}\,S + \sqrt{1-r}\,U_2)`}
        reads={m("scores")}
        symbols={[
          { tex: "X_1, X_2", meaning: s("X") },
          { tex: "S", meaning: s("S") },
          { tex: "U_1, U_2", meaning: s("U") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <Equation
        tex={String.raw`E(X_2 \mid X_1 = x) = 50 + r\,(x - 50)`}
        reads={m("foreseen")}
        symbols={[
          { tex: String.raw`E(X_2 \mid X_1 = x)`, meaning: s("E") },
          { tex: "x", meaning: s("x") },
          { tex: "r", meaning: s("r") },
        ]}
      />
      <p>{m("foreseen_numbers")}</p>
      <Equation
        tex={String.raw`i = \frac{\varphi(\alpha)}{p}, \qquad \Delta = -10\,(1 - r)\,i`}
        reads={m("group")}
        symbols={[
          { tex: "i", meaning: s("i") },
          { tex: "p", meaning: s("p") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\varphi`, meaning: s("phi") },
          { tex: String.raw`\Delta`, meaning: s("delta") },
        ]}
      />
      <p>{m("group_numbers")}</p>
      <Equation
        tex={String.raw`P(X_2 < x \mid X_1 = x) = \Phi\!\left(\frac{x - 50}{10}\sqrt{\frac{1 - r}{1 + r}}\right)`}
        reads={m("less")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: String.raw`\Phi`, meaning: s("Phi") },
        ]}
      />
      <p>{m("less_numbers")}</p>
      <p>{m("spread")}</p>
    </>
  );
}

export function RegressionComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.regression.computed.${key}`);
  const s = (key: string) => t(`experiments.regression.symbols.${key}`);
  return (
    <>
      <p>{c("drawn")}</p>
      <Equation
        tex={String.raw`d = 10\,\sqrt{1 - r^2\,i\,(i - \alpha)}\;\sqrt{\frac{1}{n_1} + \frac{1}{n_2}}`}
        reads={c("doubt")}
        symbols={[
          { tex: "d", meaning: s("d") },
          { tex: "r", meaning: s("r") },
          { tex: "i", meaning: s("i") },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: "n_1, n_2", meaning: s("n") },
        ]}
      />
      <p>{c("table")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** Why no cause is needed: the same fall backwards in time; what the lot is for; Galton's families. */
export function RegressionTrick({ crowd }: { crowd: Crowd | null }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.regression.sweet.${key}`);
  const ways = useMemo(() => {
    if (!crowd) return null;
    const { best } = figures(crowd);
    return { forth: [best.first, best.second] as [number, number], back: backwards(crowd) };
  }, [crowd]);
  return (
    <>
      <p>{s("trick")}</p>
      <p>{s("back")}</p>
      {ways && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <BackView forth={ways.forth} back={ways.back} />
          <figcaption className="text-center text-caption text-muted">{s("caption_back")}</figcaption>
        </figure>
      )}
      <p>{s("lot")}</p>
      <p>{s("galton")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GaltonView />
        <figcaption className="text-center text-caption text-muted">{s("caption_galton")}</figcaption>
      </figure>
      <p>{s("heights")}</p>
    </>
  );
}
