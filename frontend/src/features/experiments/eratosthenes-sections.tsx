/**
 * The text below the play of "How big is the earth?": `EratosthenesModel`,
 * `EratosthenesComputed`, `EratosthenesTrick`.
 *
 * `eratosthenes-page.tsx` holds the state and the play, `eratosthenes-views.tsx`
 * the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { ShadowChart } from "./eratosthenes-views";
import type { Trial } from "./simulate/eratosthenes";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.eratosthenes.model.${key}`),
    c: (key: string) => t(`experiments.eratosthenes.computed.${key}`),
    s: (key: string) => t(`experiments.eratosthenes.symbols.${key}`),
  };
}

/** The shadow's angle, the girth, and what a wrong reading does to it. */
function MethodEquations() {
  const { m, s } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`z = \varphi - \delta, \qquad \tan z = \frac{s}{\ell}`}
        reads={m("shadow")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "°" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`U = D \cdot \frac{360^\circ}{\Delta z}, \qquad \Delta z = z_2 - z_1 = \varphi_2 - \varphi_1`}
        reads={m("girth")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: String.raw`\Delta z`, meaning: s("dz"), unit: "°" },
          { tex: "z_1, z_2", meaning: s("z12"), unit: "°" },
        ]}
      />
      <p>{m("numbers")}</p>
      <p>{m("stadion")}</p>
      <p>{m("wrong")}</p>
      <Equation
        tex={String.raw`U_{\min,\max} = D \cdot \frac{360^\circ}{\arctan\frac{s_2 \pm e}{\ell} - \arctan\frac{s_1 \mp e}{\ell}}`}
        reads={m("reading")}
        symbols={[
          { tex: "s_1, s_2", meaning: s("s12"), unit: "m" },
          { tex: "e", meaning: s("e"), unit: "m" },
          { tex: String.raw`\ell`, meaning: s("l"), unit: "m" },
        ]}
      />
      <p>{m("reading_numbers")}</p>
    </>
  );
}

/** The flat earth under a near sun, and the third stick. */
function DiscEquations() {
  const { m, s } = useWords();
  return (
    <>
      <p>{m("disc_intro")}</p>
      <Equation
        tex={String.raw`H = \frac{D}{\tan z_2 - \tan z_1}`}
        reads={m("disc")}
        symbols={[
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "z_1, z_2", meaning: s("z12"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`s_3^{\text{disc}} = s_1 + \ell\,\frac{D_{13}}{H}, \qquad s_3^{\text{ball}} = \ell\,\tan(\varphi_3 - \delta)`}
        reads={m("third")}
        symbols={[
          { tex: "s_3", meaning: s("s3"), unit: "m" },
          { tex: "D_{13}", meaning: s("D13"), unit: "m" },
          { tex: String.raw`\varphi_3`, meaning: s("phi3"), unit: "°" },
        ]}
      />
      <p>{m("disc_numbers")}</p>
    </>
  );
}

export function EratosthenesModel() {
  const { m } = useWords();
  return (
    <>
      <p>{m("intro")}</p>
      <MethodEquations />
      <DiscEquations />
      <p>{m("earth")}</p>
    </>
  );
}

export function EratosthenesComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`D = \int_{\varphi_1}^{\varphi_2} \frac{a\,(1 - e^2)}{\left(1 - e^2 \sin^2\varphi\right)^{3/2}}\,\mathrm{d}\varphi, \quad a = 6\,378\,137\ \text{m}, \quad e^2 = f\,(2 - f), \quad f = \frac{1}{298.257223563}`}
        reads={c("arc")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "e", meaning: s("ecc") },
          { tex: "f", meaning: s("f") },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
        ]}
      />
      <p>{c("solved")}</p>
      <Equation
        tex={String.raw`\Delta z' = \Delta z + p(z_2) - p(z_1), \qquad \tan p(z) = \frac{R \sin z}{r - R \cos z}`}
        reads={c("rays")}
        symbols={[
          { tex: String.raw`\Delta z'`, meaning: s("dzp"), unit: "°" },
          { tex: "p", meaning: s("p"), unit: "°" },
          { tex: "R", meaning: s("R"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <p>{c("left_out")}</p>
    </>
  );
}

export function EratosthenesTrick({ trial }: { trial: Trial | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.eratosthenes.sweet.trick")}</p>
      <p>{t("experiments.eratosthenes.sweet.numbers")}</p>
      {trial && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <ShadowChart trial={trial} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.eratosthenes.chart.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
