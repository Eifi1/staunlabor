/**
 * The text below the play of the oil on the waves: `OilwaveModel`, `OilwaveComputed`, `OilwaveTrick`.
 *
 * Apart from `oilwave-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `oilwave-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.oilwave.symbols.${key}`),
    unit,
  });
  return {
    p: (key: string) => t(`experiments.oilwave.${key}`),
    symbol,
    k: symbol("k", "k", "1/m"),
    omega: symbol(String.raw`\omega`, "omega", "1/s"),
    rho: symbol(String.raw`\varrho`, "rho", "kg/m³"),
    eta: symbol(String.raw`\eta`, "eta", "Pa·s"),
    film: symbol("E", "E", "N/m"),
  };
}

function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function OilwaveModel() {
  const { p, symbol, k, omega, rho, eta, film } = useWords();
  return (
    <>
      <p>{p("model.wave_intro")}</p>
      <Equation
        tex={String.raw`\omega^2 = g\,k + \frac{\sigma\,k^3}{\varrho}, \qquad k = \frac{2\pi}{\lambda}`}
        reads={p("model.wave")}
        symbols={[
          omega,
          k,
          symbol(String.raw`\lambda`, "lambda", "m"),
          symbol("g", "g", "m/s²"),
          symbol(String.raw`\sigma`, "sigma", "N/m"),
          rho,
        ]}
      />
      <p>{p("model.clean_intro")}</p>
      <Equation
        tex={String.raw`h = h_0\,e^{-2\nu k^2 t}, \qquad \nu = \frac{\eta}{\varrho}`}
        reads={p("model.clean")}
        symbols={[
          symbol("h", "h", "m"),
          symbol("h_0", "h0", "m"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
          k,
          symbol("t", "t", "s"),
          eta,
          rho,
        ]}
      />
      <p>{p("model.film_intro")}</p>
      <p>{p("model.film_rub")}</p>
      <Equation
        tex={String.raw`y = \frac{1 - X + X\,Y}{1 - 2X + 2X^2}`}
        reads={p("model.film")}
        symbols={[symbol("y", "y"), symbol("X", "X"), symbol("Y", "Y")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} X &= \frac{E\,k^2}{\sqrt{2\,\varrho\,\eta\,\omega^3}} \\ Y &= \frac{E\,k}{4\,\omega\,\eta} \end{aligned}`}
        reads={p("model.ratios")}
        symbols={[symbol("X", "X"), symbol("Y", "Y"), film, k, omega, eta, rho]}
      />
      <p>{p("model.swell")}</p>
      <p>{p("model.wind")}</p>
      <p>{p("model.real")}</p>
      <Linked text={p("model.to_oilfilm")} exhibit="oilfilm" />
      <Linked text={p("model.to_soapboat")} exhibit="soapboat" />
      <Linked text={p("model.to_swell")} exhibit="swell" />
    </>
  );
}

export function OilwaveComputed() {
  const { p, symbol, omega } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{gathered} u = e^{-kz} - D\,e^{-(1 - i)\,z/\delta} \\ D = \frac{2X}{2X - 1 - i}, \quad \delta = \sqrt{\frac{2\nu}{\omega}} \end{gathered}`}
        reads={p("computed.layer")}
        symbols={[
          symbol("u", "u"),
          symbol("z", "z", "m"),
          symbol("k", "k", "1/m"),
          symbol("D", "D"),
          symbol(String.raw`\delta`, "delta", "m"),
          symbol("i", "i"),
          symbol("X", "X"),
          symbol(String.raw`\nu`, "nu", "m²/s"),
          omega,
        ]}
      />
      <p>{p("computed.near")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function OilwaveTrick() {
  const { p, k, omega, rho, eta, film } = useWords();
  return (
    <>
      <p>{p("sweet.thin")}</p>
      <p>{p("sweet.stiff")}</p>
      <Equation
        tex={String.raw`E \approx \frac{\sqrt{2\,\varrho\,\eta\,\omega^3}}{k^2}`}
        reads={p("sweet.best")}
        symbols={[film, rho, eta, omega, k]}
      />
      <p>{p("sweet.long")}</p>
    </>
  );
}
