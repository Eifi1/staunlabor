/**
 * The text below the play of the chain reaction on a leash: `ReactorModel`,
 * `ReactorComputed`, `ReactorTrick`.
 *
 * Apart from `reactor-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `reactor-views.tsx` the
 * drawings.
 */

import { useTranslation } from "react-i18next";
import { Equation } from "@eifi1/ui-kit/math";
import { TimesChart } from "./reactor-views";

function useWords(part: string) {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.reactor.${part}.${key}`);
}

/** Generation after generation, and what of the next one comes at once. */
function ChainEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`N_g = N_0\,k^{\,g}`}
        reads={m("chain")}
        symbols={[
          { tex: "N_g", meaning: s("Ng") },
          { tex: "N_0", meaning: s("N0") },
          { tex: "k", meaning: s("k") },
          { tex: "g", meaning: s("g") },
        ]}
      />
      <p>{m("late")}</p>
      <Equation
        tex={String.raw`k\,(1 - \beta) < 1 \le k`}
        reads={m("split")}
        symbols={[
          { tex: "k", meaning: s("k") },
          { tex: String.raw`\beta`, meaning: s("beta") },
        ]}
      />
    </>
  );
}

/** The power and the waiting nuclei through time, and the brake of warmth. */
function TimeEquations() {
  const m = useWords("model");
  const s = useWords("symbols");
  return (
    <>
      <Equation
        tex={String.raw`\begin{gathered} \frac{\mathrm{d}n}{\mathrm{d}t} = \frac{(\rho - \beta)\,n + \sum_{i=1}^{6} \beta_i\,c_i}{\Lambda}, \qquad \rho = \frac{k - 1}{k} \\ \frac{\mathrm{d}c_i}{\mathrm{d}t} = \lambda_i\,(n - c_i) \end{gathered}`}
        reads={m("kinetics")}
        symbols={[
          { tex: "n", meaning: s("n") },
          { tex: "c_i", meaning: s("ci") },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: String.raw`\beta_i`, meaning: s("betai") },
          { tex: String.raw`\lambda_i`, meaning: s("lambdai"), unit: "1/s" },
          { tex: String.raw`\Lambda`, meaning: s("Lambda"), unit: "s" },
        ]}
      />
      <p>{m("waiting")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \rho = \rho_\text{0} - a\,(w - 1), \qquad \frac{\mathrm{d}w}{\mathrm{d}t} = \frac{n - w}{\tau} \\ \Rightarrow\; n \to 1 + \frac{\rho_\text{0}}{a} \end{gathered}`}
        reads={m("brake")}
        symbols={[
          { tex: String.raw`\rho_\text{0}`, meaning: s("rho0") },
          { tex: "w", meaning: s("w") },
          { tex: "a", meaning: s("a") },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "n", meaning: s("n") },
        ]}
      />
    </>
  );
}

export function ReactorModel() {
  const m = useWords("model");
  return (
    <>
      <p>{m("intro")}</p>
      <ChainEquations />
      <TimeEquations />
      <p>{m("real")}</p>
    </>
  );
}

export function ReactorComputed() {
  const c = useWords("computed");
  const s = useWords("symbols");
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\rho = s\,\Lambda + \sum_{i=1}^{6} \frac{\beta_i\,s}{s + \lambda_i}, \qquad T_2 = \frac{\ln 2}{|s|}`}
        reads={c("inhour")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "1/s" },
          { tex: "T_2", meaning: s("T2"), unit: "s" },
          { tex: String.raw`\rho`, meaning: s("rho") },
          { tex: String.raw`\Lambda`, meaning: s("Lambda"), unit: "s" },
          { tex: String.raw`\beta_i`, meaning: s("betai") },
          { tex: String.raw`\lambda_i`, meaning: s("lambdai"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{n_\text{+}}{n} = \frac{\beta}{\beta - \rho}`}
        reads={c("jump")}
        symbols={[
          { tex: String.raw`n_\text{+}`, meaning: s("nplus") },
          { tex: "n", meaning: s("nbefore") },
          { tex: String.raw`\beta`, meaning: s("beta") },
          { tex: String.raw`\rho`, meaning: s("rho") },
        ]}
      />
      <p>{c("ends")}</p>
      <p>{c("left_out")}</p>
      <p>{c("afterheat")}</p>
    </>
  );
}

export function ReactorTrick() {
  const w = useWords("sweet");
  return (
    <>
      <p>{w("trick")}</p>
      <p>{w("leash")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TimesChart />
        <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
      </figure>
    </>
  );
}
