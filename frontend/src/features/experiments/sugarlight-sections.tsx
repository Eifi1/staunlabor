/**
 * The text below the play of sugar turning the light: `SugarlightModel`,
 * `SugarlightComputed`, `SugarlightTrick`.
 *
 * Apart from `sugarlight-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `sugarlight-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { Tube } from "./simulate/sugarlight";
import { DispersionView, HandsView } from "./sugarlight-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.sugarlight.${part}.${key}`);
}

/** The symbols more than one formula names. */
function useSymbols() {
  const s = useWords("symbols");
  return {
    s,
    alpha: { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
    specific: { tex: String.raw`[\alpha]`, meaning: s("specific"), unit: "°·ml/(g·dm)" },
    l: { tex: "l", meaning: s("l"), unit: "dm" },
    c: { tex: "c", meaning: s("c"), unit: "g/ml" },
    lambda: { tex: String.raw`\lambda`, meaning: s("lambda"), unit: "nm" },
  };
}

export function SugarlightModel() {
  const m = useWords("model");
  const { s, alpha, specific, l, c, lambda } = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <Equation tex={String.raw`\alpha = [\alpha]\,l\,c`} reads={m("biot")} symbols={[alpha, specific, l, c]} />
      <p>{m("sides")}</p>
      <Equation
        tex={String.raw`[\alpha] = \frac{A}{\lambda^2 - \lambda_0^2}`}
        reads={m("drude")}
        symbols={[
          specific,
          { tex: "A", meaning: s("A"), unit: "°·ml·nm²/(g·dm)" },
          lambda,
          { tex: String.raw`\lambda_0`, meaning: s("lambda0"), unit: "nm" },
        ]}
      />
      <Equation
        tex={String.raw`I \propto \sin^2 \chi`}
        reads={m("side")}
        symbols={[
          { tex: "I", meaning: s("I") },
          { tex: String.raw`\chi`, meaning: s("chi"), unit: "°" },
        ]}
      />
      <p>{m("colours")}</p>
      <Equation
        tex={String.raw`\alpha = \frac{180^\circ}{\lambda}\,(n_\mathrm{L} - n_\mathrm{R})\,l`}
        reads={m("circular")}
        symbols={[
          alpha,
          { tex: String.raw`n_\mathrm{L},\ n_\mathrm{R}`, meaning: s("nLR") },
          { tex: "l", meaning: s("l_same"), unit: "nm" },
          lambda,
        ]}
      />
      <p>{m("back")}</p>
    </>
  );
}

export function SugarlightComputed() {
  const w = useWords("computed");
  const { s, alpha, specific, c } = useSymbols();
  return (
    <>
      <p>{w("curve")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <DispersionView />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
      <Equation
        tex={String.raw`L = \frac{180^\circ}{[\alpha]\,c}`}
        reads={w("stripe")}
        symbols={[{ tex: "L", meaning: s("L"), unit: "dm" }, specific, c]}
      />
      <Equation
        tex={String.raw`\delta = \arcsin h - \arcsin\frac{h}{n}`}
        reads={w("tilt")}
        symbols={[
          { tex: String.raw`\delta`, meaning: s("delta"), unit: "°" },
          { tex: "h", meaning: s("h") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`I = I_0\,\cos^2(q - p - \alpha)`}
        reads={w("malus")}
        symbols={[{ tex: "I,\\ I_0", meaning: s("I_malus") }, { tex: "p,\\ q", meaning: s("pq"), unit: "°" }, alpha]}
      />
      <p>{w("others")}</p>
      <p>{w("left_out")}</p>
    </>
  );
}

/** `tube`: the page's own at the start, drawn once more with the mirror molecules. */
export function SugarlightTrick({ tube }: { tube: Tube | null }) {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      {tube && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <HandsView tube={tube} />
          <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
        </figure>
      )}
      <p>{w("living")}</p>
      <p>{w("pasteur")}</p>
      <p>{w("split")}</p>
    </>
  );
}
