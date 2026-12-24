/**
 * The text below the play of "The same grey twice": `SamegreyModel`, `SamegreyComputed`,
 * `SamegreyTrick`.
 *
 * Apart from `samegrey-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `samegrey-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { SpreadChart } from "./samegrey-views";
import type { Scene } from "./simulate/samegrey";

/** What the cell answers, and what it finds round a patch on a ground. */
function FilterEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.samegrey.model.${key}`);
  const s = (key: string) => t(`experiments.samegrey.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`E = g - w\,M`}
        reads={m("filter")}
        symbols={[
          { tex: "E", meaning: s("E") },
          { tex: "g", meaning: s("g") },
          { tex: "w", meaning: s("w") },
          { tex: "M", meaning: s("M") },
        ]}
      />
      <Equation
        tex={String.raw`M = P\,g + (1 - P)\,U, \qquad P = \operatorname{erf}\!\left(\frac{1}{2\sqrt{2}\,s}\right)^{\!2}`}
        reads={m("grounds")}
        symbols={[
          { tex: "P", meaning: s("P") },
          { tex: "U", meaning: s("U") },
          { tex: "s", meaning: s("s"), unit: s("widths") },
          { tex: String.raw`\operatorname{erf}`, meaning: s("erf") },
        ]}
      />
    </>
  );
}

/** The stripes, and the match the filter asks for in both. */
function MatchEquations() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.samegrey.model.${key}`);
  const s = (key: string) => t(`experiments.samegrey.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`D = \frac{w\,k\,(U_L - U_D)}{1 - w\,P}, \qquad k_{\text{I}} = 1 - P, \qquad k_{\text{II}} = 2A - 1 - P`}
        reads={m("match")}
        symbols={[
          { tex: "D", meaning: s("D") },
          { tex: "U_L,\\ U_D", meaning: s("ULD") },
          { tex: String.raw`k_{\text{I}},\ k_{\text{II}}`, meaning: s("k") },
          { tex: "A", meaning: s("A") },
        ]}
      />
      <p>{m("numbers")}</p>
      <Equation
        tex={String.raw`k_{\text{II}} = (A - P) - (1 - A)`}
        reads={m("flanks")}
        symbols={[
          { tex: "A - P", meaning: s("ends") },
          { tex: "1 - A", meaning: s("sides") },
        ]}
      />
    </>
  );
}

export function SamegreyModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.samegrey.model.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <FilterEquations />
      <MatchEquations />
      <p>{m("weight")}</p>
      <p>{m("fails")}</p>
    </>
  );
}

export function SamegreyComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.samegrey.computed.${key}`);
  const s = (key: string) => t(`experiments.samegrey.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`g = 116\,\sqrt[3]{Y} - 16, \qquad Y = \left(\frac{n/255 + 0.055}{1.055}\right)^{2.4}`}
        reads={c("lightness")}
        symbols={[
          { tex: "g", meaning: s("g") },
          { tex: "Y", meaning: s("Y") },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <p>{c("solved")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function SamegreyTrick({ scene }: { scene: Scene | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.samegrey.sweet.trick")}</p>
      <p>{t("experiments.samegrey.sweet.stripes")}</p>
      {scene && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <SpreadChart scene={scene} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.samegrey.chart.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
