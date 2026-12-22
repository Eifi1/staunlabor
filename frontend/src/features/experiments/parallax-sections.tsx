/**
 * The text below the play of "How far is a star?": `ParallaxModel`,
 * `ParallaxComputed`, `ParallaxTrick`.
 *
 * `parallax-page.tsx` holds the state and the play, `parallax-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { DriftChart } from "./parallax-views";
import type { Trial } from "./simulate/parallax";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.parallax.model.${key}`),
    c: (key: string) => t(`experiments.parallax.computed.${key}`),
    s: (key: string) => t(`experiments.parallax.symbols.${key}`),
  };
}

/** From the angle to the distance, and the ellipse of a year. */
function AngleEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\tan p = \frac{1\ \text{au}}{d}`}
        reads={m("triangle")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "″" },
          { tex: "d", meaning: s("d"), unit: "au" },
          { tex: String.raw`1\ \text{au}`, meaning: s("au") },
        ]}
      />
      <Equation
        tex={String.raw`d = \frac{1\ \text{pc}}{p / 1''}, \qquad 1\ \text{pc} = \frac{648\,000}{\pi}\ \text{au}`}
        reads={m("parsec")}
        symbols={[
          { tex: "d", meaning: s("d"), unit: "pc" },
          { tex: "p", meaning: s("p"), unit: "″" },
          { tex: String.raw`1\ \text{pc}`, meaning: s("pc") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`x = p\,\sin L, \qquad y = -p\,\sin\beta\,\cos L, \qquad L = \lambda_\odot - \lambda`}
        reads={m("ellipse")}
        symbols={[
          { tex: "x, y", meaning: s("xy"), unit: "″" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "°" },
          { tex: String.raw`\lambda_\odot`, meaning: s("sun"), unit: "°" },
          { tex: "L", meaning: s("L"), unit: "°" },
        ]}
      />
      <p>{m("ellipse_numbers")}</p>
    </>
  );
}

/** The three photographs, the error, and how far an instrument reaches. */
function PhotographEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("drift")}</p>
      <Equation
        tex={String.raw`2p\,k = \left|\vec r_2 - \frac{\vec r_1 + \vec r_3}{2}\right|, \qquad k = \sqrt{\sin^2 L_1 + \sin^2\!\beta\,\cos^2 L_1}`}
        reads={m("photos")}
        symbols={[
          { tex: String.raw`\vec r_1, \vec r_2, \vec r_3`, meaning: s("r"), unit: "″" },
          { tex: "k", meaning: s("k") },
          { tex: "L_1", meaning: s("L1"), unit: "°" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
        ]}
      />
      <p>{m("day")}</p>
      <Equation
        tex={String.raw`d_{\min} = \frac{1\ \text{au}}{\tan(p + e)}, \qquad d_{\max} = \frac{1\ \text{au}}{\tan(p - e)}`}
        reads={m("error")}
        symbols={[
          { tex: String.raw`d_{\min}, d_{\max}`, meaning: s("range"), unit: "au" },
          { tex: "e", meaning: s("e"), unit: "″" },
          { tex: "p", meaning: s("p"), unit: "″" },
        ]}
      />
      <p>{m("error_numbers")}</p>
      <Equation
        tex={String.raw`\frac{e}{p} \le \frac{1}{10} \quad\Rightarrow\quad d_{10} = \frac{1\ \text{au}}{\tan(10\,e)}`}
        reads={m("reach")}
        symbols={[
          { tex: "d_{10}", meaning: s("d10"), unit: "au" },
          { tex: "e", meaning: s("e"), unit: "″" },
        ]}
      />
      <p>{m("reach_numbers")}</p>
    </>
  );
}

export function ParallaxModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <AngleEquations />
      <PhotographEquations />
      <p>{m("tycho")}</p>
      <p>{m("bradley")}</p>
      <p>{m("more")}</p>
    </>
  );
}

export function ParallaxComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\vec r(t) = \vec\mu\,t + p \begin{pmatrix} \sin L(t) \\ -\sin\beta\,\cos L(t) \end{pmatrix}, \qquad L(t) = L_1 + 360^\circ\,t`}
        reads={c("seen")}
        symbols={[
          { tex: String.raw`\vec r`, meaning: s("seen"), unit: "″" },
          { tex: String.raw`\vec\mu`, meaning: s("mu"), unit: "″/a" },
          { tex: "t", meaning: s("t"), unit: "a" },
          { tex: "L_1", meaning: s("L1"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\beta = \cos\varepsilon\,\sin\delta - \sin\varepsilon\,\cos\delta\,\sin\alpha`}
        reads={c("turned")}
        symbols={[
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\alpha, \delta`, meaning: s("place"), unit: "°" },
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`v = \mu\,d`}
        reads={c("across")}
        symbols={[
          { tex: "v", meaning: s("v"), unit: "km/s" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "rad/s" },
          { tex: "d", meaning: s("d"), unit: "km" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function ParallaxTrick({ trial }: { trial: Trial | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.parallax.sweet.trick")}</p>
      <p>{t("experiments.parallax.sweet.numbers")}</p>
      {trial && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <DriftChart trial={trial} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.parallax.chart.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
