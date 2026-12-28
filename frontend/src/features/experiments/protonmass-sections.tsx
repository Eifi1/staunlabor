/**
 * The text below the play of the page on where mass comes from: `ProtonmassModel`, `ProtonmassComputed`, `ProtonmassTrick`.
 *
 * Apart from `protonmass-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `protonmass-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry } from "./exhibits";
import { PartsChart } from "./protonmass-views";
import type { Setup } from "./simulate/protonmass";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.protonmass.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.protonmass.${key}`), symbol };
}

export function ProtonmassModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`m = \frac{E}{c^2}`}
        reads={p("model.energy")}
        symbols={[symbol("m", "m", "kg"), symbol("E", "Eany", "J"), symbol("c", "c", "m/s")]}
      />
      <p>{p("model.nuclei")}</p>
      <Equation
        tex={String.raw`\begin{aligned} M_q &= 2\,m_u + m_d \\ &= 9.02\ \text{MeV}/c^2 \end{aligned}`}
        reads={p("model.sum")}
        symbols={[symbol("M_q", "Mq", "MeV/c²"), symbol("m_u", "mu", "MeV/c²"), symbol("m_d", "md", "MeV/c²")]}
      />
      <p>{p("model.neutron")}</p>
      <p>{p("model.scheme")}</p>
    </>
  );
}

export function ProtonmassComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`N = \frac{w\,M}{m_\text{a}}`}
        reads={p("computed.count")}
        symbols={[
          symbol("N", "Nel"),
          symbol("w", "w"),
          symbol("M", "M", "kg"),
          symbol(String.raw`m_\text{a}`, "ma", "kg"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} M_t &= N_p\,(2\,m_u + m_d + m_e) \\ &\quad + N_n\,(m_u + 2\,m_d) \end{aligned}`}
        reads={p("computed.add")}
        symbols={[
          symbol("M_t", "Mt", "kg"),
          symbol("N_p", "Np"),
          symbol("N_n", "Nn"),
          symbol("m_u", "mu", "MeV/c²"),
          symbol("m_d", "md", "MeV/c²"),
          symbol("m_e", "me", "MeV/c²"),
        ]}
      />
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The answer, the proton's mass by its parts, and how much energy a small cage alone makes. */
export function ProtonmassTrick({ setup }: { setup: Setup | null }) {
  const { p, symbol } = useWords();
  const { t } = useTranslation();
  const link = (exhibit: "binding" | "collider" | "pairmaking") => (
    <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
  );
  return (
    <>
      <p>{p("sweet.answer")}</p>
      {setup && (
        <figure className="mx-auto w-full max-w-xl space-y-1">
          <PartsChart setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("sweet.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.parts")}</p>
      <p>{p("sweet.small")}</p>
      <Equation
        tex={String.raw`E \approx \frac{\hbar c}{r}`}
        reads={p("sweet.cage")}
        symbols={[symbol("E", "E", "MeV"), symbol(String.raw`\hbar c`, "hc", "MeV·fm"), symbol("r", "r", "fm")]}
      />
      <p>{p("sweet.theory")}</p>
      <p>
        {p("sweet.links")} {link("binding")}, {link("collider")}, {link("pairmaking")}
      </p>
    </>
  );
}
