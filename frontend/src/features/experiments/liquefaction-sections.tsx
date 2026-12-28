/**
 * The text below the play of the page of the ground that turns to soup: `LiquefactionModel`, `LiquefactionComputed`, `LiquefactionTrick`.
 *
 * Apart from `liquefaction-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `liquefaction-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { GrainsView } from "./liquefaction-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.liquefaction.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.liquefaction.${key}`), symbol };
}

/** A paragraph that ends in a link to another exhibit. */
function Linked({ text, exhibit }: { text: string; exhibit: Exhibit }) {
  const { t } = useTranslation();
  return (
    <p>
      {text} <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
    </p>
  );
}

export function LiquefactionModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} \sigma' &= \sigma - u \\ \sigma &= \gamma_1\,d + \gamma_2\,(z - d) \end{aligned}`}
        reads={p("model.effective")}
        symbols={[
          symbol(String.raw`\sigma'`, "grains", "kPa"),
          symbol(String.raw`\sigma`, "load", "kPa"),
          symbol("u", "u", "kPa"),
          symbol(String.raw`\gamma_1`, "g1", "kN/m³"),
          symbol(String.raw`\gamma_2`, "g2", "kN/m³"),
          symbol("d", "d", "m"),
          symbol("z", "z", "m"),
        ]}
      />
      <p>{p("model.shaken")}</p>
      <Equation
        tex={String.raw`\begin{aligned} r &= \tfrac12 + \tfrac1\pi \arcsin(2\,q - 1) \\ q &= (N/N_L)^{1/0.7} \end{aligned}`}
        reads={p("model.share")}
        symbols={[symbol("r", "r"), symbol("q", "q"), symbol("N", "N"), symbol("N_L", "NL")]}
      />
      <p>{p("model.after")}</p>
      <p>{p("model.floats")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \gamma_1\,d + \gamma_2\,(z_s - d) = \gamma_s\,h \\ e = h - z_s \end{gathered}`}
        reads={p("model.shaft")}
        symbols={[
          symbol("z_s", "zs", "m"),
          symbol(String.raw`\gamma_s`, "gs", "kN/m³"),
          symbol("h", "h", "m"),
          symbol("e", "e", "m"),
        ]}
      />
      <Linked text={p("model.link_archimedes")} exhibit="archimedes" />
      <Linked text={p("model.link_quicksand")} exhibit="quicksand" />
    </>
  );
}

export function LiquefactionComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.intro")}</p>
      <Equation
        tex={String.raw`S = 0.65\,a\,\frac{\sigma}{\sigma'_0}\,r_d`}
        reads={p("computed.shear")}
        symbols={[
          symbol("S", "S"),
          symbol("a", "a"),
          symbol(String.raw`\sigma'_0`, "grains0", "kPa"),
          symbol("r_d", "rd"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} R = \exp\Big[&\tfrac{B}{14.1} + \big(\tfrac{B}{126}\big)^2 - \big(\tfrac{B}{23.6}\big)^3 \\ &+ \big(\tfrac{B}{25.4}\big)^4 - 2.8\Big] \end{aligned}`}
        reads={p("computed.strength")}
        symbols={[symbol("R", "R"), symbol("B", "B")]}
      />
      <Equation
        tex={String.raw`\begin{aligned} k &= 6.9\,e^{-M/4} - 0.058 \\ n &= 15\,k^{-1/0.34} \end{aligned}`}
        reads={p("computed.length")}
        symbols={[symbol("k", "k"), symbol("M", "M"), symbol("n", "n")]}
      />
      <Equation
        tex={String.raw`\begin{gathered} N_L = 15\left(\frac{K R}{S}\right)^{1/0.34} \\ K = 1 - \frac{\ln(\sigma'_0/p_0)}{18.9 - 2.55\sqrt{B}} \end{gathered}`}
        reads={p("computed.cycles")}
        symbols={[symbol("N_L", "NL"), symbol("K", "K"), symbol("p_0", "p0", "kPa")]}
      />
      <Equation
        tex={String.raw`F = \frac{k\,K\,R}{S} = \left(\frac{N_L}{n}\right)^{0.34}`}
        reads={p("computed.safety")}
        symbols={[symbol("F", "F")]}
      />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
      <Linked text={p("computed.link_quake")} exhibit="quake" />
    </>
  );
}

export function LiquefactionTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <GrainsView />
        <figcaption className="text-center text-caption text-muted">{p("grains.caption")}</figcaption>
      </figure>
      <p>{p("sweet.loose")}</p>
      <p>{p("sweet.long")}</p>
    </>
  );
}
