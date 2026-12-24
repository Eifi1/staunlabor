/**
 * The text below the play of "How old is Ötzi?": `CarbonModel`, `CarbonComputed`,
 * `CarbonTrick`.
 *
 * `carbon-page.tsx` holds the state and the play, `carbon-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import type { CarbonRequest } from "@/shared/types/experiments";
import { TreeChart } from "./carbon-views";

function useWords() {
  const { t } = useTranslation();
  return {
    m: (key: string) => t(`experiments.carbon.model.${key}`),
    c: (key: string) => t(`experiments.carbon.computed.${key}`),
    s: (key: string) => t(`experiments.carbon.symbols.${key}`),
  };
}

/** What several formulas share, each symbol with its meaning and unit. */
function useSymbols() {
  const { s } = useWords();
  return {
    F: { tex: "F", meaning: s("F") },
    t: { tex: "t", meaning: s("t"), unit: "a" },
    N: { tex: "N", meaning: s("N") },
    B: { tex: "B", meaning: s("B") },
    r: { tex: "r", meaning: s("r"), unit: "1/min" },
    T: { tex: "T", meaning: s("T"), unit: "min" },
    sF: { tex: String.raw`\sigma_F`, meaning: s("sF") },
    st: { tex: String.raw`\sigma_t`, meaning: s("st"), unit: "a" },
  };
}

/** The clock itself: what is left, and the age laboratories agreed to state. */
function ClockEquations() {
  const { m, s } = useWords();
  const { F, t } = useSymbols();
  return (
    <>
      <Equation
        tex={String.raw`F = \left(\tfrac{1}{2}\right)^{\tau / T_{1/2}}`}
        reads={m("half")}
        symbols={[
          F,
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "a" },
          { tex: String.raw`T_{1/2}`, meaning: s("half"), unit: "a" },
        ]}
      />
      <p>{m("half_numbers")}</p>
      <Equation
        tex={String.raw`t = -8033\,\mathrm{a} \cdot \ln F`}
        reads={m("age")}
        symbols={[t, F, { tex: String.raw`8033\,\mathrm{a}`, meaning: s("libby"), unit: "a" }]}
      />
      <p>{m("age_numbers")}</p>
    </>
  );
}

/** Counting, and why a count is never exact. */
function CountEquations() {
  const { m, s } = useWords();
  const { F, N, B, r, T, sF, st } = useSymbols();
  return (
    <>
      <p>{m("trace")}</p>
      <Equation tex={String.raw`F = \frac{N - B}{r\,T}`} reads={m("share")} symbols={[F, N, B, r, T]} />
      <p>{m("atoms")}</p>
      <Equation
        tex={String.raw`\sigma_F = \frac{\sqrt{N + B}}{r\,T}, \qquad \sigma_t = 8033\,\mathrm{a} \cdot \frac{\sigma_F}{F}`}
        reads={m("error")}
        symbols={[sF, st, N, B, r, T, F]}
      />
      <p>{m("error_numbers")}</p>
      <Equation
        tex={String.raw`F' = F\,(1 - c) + c`}
        reads={m("fresh")}
        symbols={[{ tex: "F'", meaning: s("Fc") }, F, { tex: "c", meaning: s("c") }]}
      />
      <p>{m("fresh_numbers")}</p>
      <p>{m("limit")}</p>
    </>
  );
}

export function CarbonModel() {
  const { m, s } = useWords();
  const { t, st } = useSymbols();
  return (
    <>
      <p>{m("intro")}</p>
      <ClockEquations />
      <CountEquations />
      <p>{m("air")}</p>
      <Equation
        tex={String.raw`p(J) \propto \exp\left(-\frac{\left(t - t_J\right)^2}{2\left(\sigma_t^2 + \sigma_J^2\right)}\right)`}
        reads={m("calendar")}
        symbols={[
          { tex: "p(J)", meaning: s("p") },
          { tex: "J", meaning: s("J") },
          t,
          st,
          { tex: "t_J", meaning: s("tJ"), unit: "a" },
          { tex: String.raw`\sigma_J`, meaning: s("sJ"), unit: "a" },
        ]}
      />
      <p>{m("calendar_numbers")}</p>
      <p>{m("credit")}</p>
    </>
  );
}

export function CarbonComputed() {
  const { c, s } = useWords();
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\mathrm{d}n}{\mathrm{d}\tau} = -\frac{n}{\tau_\mathrm{m}} \quad\Rightarrow\quad n(\tau) = n_0\,e^{-\tau/\tau_\mathrm{m}}`}
        reads={c("equation")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "n_0", meaning: s("n0") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "a" },
          { tex: String.raw`\tau_\mathrm{m}`, meaning: s("mean_life"), unit: "a" },
        ]}
      />
      <p>{c("drawn")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

export function CarbonTrick({ iceman }: { iceman: CarbonRequest | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.carbon.sweet.trick")}</p>
      <p>{t("experiments.carbon.sweet.numbers")}</p>
      {iceman && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <TreeChart age={iceman.age} error={iceman.error} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.carbon.sweet.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
