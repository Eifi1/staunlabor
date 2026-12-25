/**
 * The text below the magnet that turns: `EinsteindehaasModel`, `EinsteindehaasComputed`, `EinsteindehaasTrick`.
 *
 * Apart from `einsteindehaas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `einsteindehaas-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { TrickView } from "./einsteindehaas-views";
import { exhibitEntry, type Exhibit } from "./exhibits";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.einsteindehaas.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.einsteindehaas.${key}`), symbol };
}

function ExhibitLink({ to }: { to: Exhibit }) {
  const { t } = useTranslation();
  return <TextLink href={exhibitEntry(to).path}>{t(`experiments.exhibits.${to}.title`)}</TextLink>;
}

export function EinsteindehaasModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\Delta J = \lambda\,\Delta m, \qquad \lambda = \frac{2\,m_e}{e\,g'}`}
        reads={p("model.coupling")}
        symbols={[
          symbol(String.raw`\Delta J`, "dJ", "J·s"),
          symbol(String.raw`\Delta m`, "dm", "A·m²"),
          symbol(String.raw`\lambda`, "lambda", "kg/C"),
          symbol("m_e", "me", "kg"),
          symbol("e", "e", "C"),
          symbol("g'", "g"),
        ]}
      />
      <p>{p("model.carriers")}</p>
      <Equation
        tex={String.raw`\begin{aligned} Q\,\omega &= 2\,\lambda\,M\,V \\[4pt] \omega &= \frac{4\,\lambda\,M}{\varrho\,R^2\,(1 + x)} \end{aligned}`}
        reads={p("model.kick")}
        symbols={[
          symbol("Q", "Q", "kg·m²"),
          symbol(String.raw`\omega`, "omega", "rad/s"),
          symbol("M", "M", "A/m"),
          symbol("V", "V", "m³"),
          symbol(String.raw`\varrho`, "rho", "kg/m³"),
          symbol("R", "R", "m"),
          symbol("x", "x"),
        ]}
      />
      <p>{p("model.kick_numbers")}</p>
      <Equation
        tex={String.raw`\frac{M_s}{M} = \frac{(g' - 1)\,g}{(g - 1)\,g'}`}
        reads={p("model.share")}
        symbols={[symbol("M_s", "Ms", "A/m"), symbol("g", "gs")]}
      />
      <p>{p("model.history")}</p>
      <p>
        {p("model.chair")} <ExhibitLink to="swivel" />
      </p>
      <p>
        {p("model.spin")} <ExhibitLink to="spin" />
      </p>
      <p>
        {p("model.domains")} <ExhibitLink to="domains" />
      </p>
    </>
  );
}

export function EinsteindehaasComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\ddot a + 2\kappa\,\dot a + \omega_0^2\,a = 0`}
        reads={p("computed.swing")}
        symbols={[
          symbol("a", "a", "rad"),
          symbol(String.raw`\kappa`, "kappa", "1/s"),
          symbol(String.raw`\omega_0`, "omega0", "rad/s"),
        ]}
      />
      <p>{p("computed.jump")}</p>
      <Equation
        tex={String.raw`a_\infty \approx \frac{\omega}{\pi\,\kappa}`}
        reads={p("computed.settled")}
        symbols={[symbol(String.raw`a_\infty`, "ainf", "rad"), symbol(String.raw`\omega`, "omega", "rad/s")]}
      />
      <Equation
        tex={String.raw`b = 4\,a_\infty\,D`}
        reads={p("computed.band")}
        symbols={[symbol("b", "b", "m"), symbol("D", "D", "m")]}
      />
      <p>{p("computed.berlin")}</p>
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function EinsteindehaasTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <p>{p("sweet.spin")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.numbers")}</p>
      <p>
        {p("sweet.resonance")} <ExhibitLink to="resonance" />
      </p>
    </>
  );
}
