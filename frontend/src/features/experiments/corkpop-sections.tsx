/**
 * The text below the play of the cork's page: `CorkpopModel`, `CorkpopComputed`, `CorkpopTrick`.
 *
 * Apart from `corkpop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `corkpop-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { EnergyView } from "./corkpop-views";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { figures, type Setup } from "./simulate/corkpop";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.corkpop.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.corkpop.${key}`), symbol };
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

export function CorkpopModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`T_f = T\left(\frac{P_0}{P}\right)^{(\gamma - 1)/\gamma}`}
        reads={p("model.cold")}
        symbols={[
          symbol("T_f", "Tf", "K"),
          symbol("T", "T", "K"),
          symbol("P_0", "P0", "Pa"),
          symbol("P", "P", "Pa"),
          symbol(String.raw`\gamma`, "gamma"),
        ]}
      />
      <p>{p("model.frost")}</p>
      <p>{p("model.jet")}</p>
      <p>{p("model.slow")}</p>
      <Equation
        tex={String.raw`\begin{aligned} W &= \frac{P\,V_G}{\gamma - 1}\left(1 - \frac{T_f}{T}\right) \\ u &= \sqrt{\frac{2\,\eta\,W}{m}} \end{aligned}`}
        reads={p("model.cork")}
        symbols={[
          symbol("W", "W", "J"),
          symbol("V_G", "VG", "m³"),
          symbol("u", "u", "m/s"),
          symbol(String.raw`\eta`, "eta"),
          symbol("m", "m", "kg"),
        ]}
      />
      <p>{p("model.bang")}</p>
      <Linked text={p("model.link_dryice")} exhibit="dryice" />
    </>
  );
}

export function CorkpopComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.held")}</p>
      <Equation
        tex={String.raw`P = \frac{n\,k\,(R\,T)^2\,V_W}{(V_G + k\,R\,T\,V_W)^2}`}
        reads={p("computed.pressure")}
        symbols={[
          symbol("P", "P", "Pa"),
          symbol("n", "n", "mol"),
          symbol("k", "k", "mol/(m³·Pa)"),
          symbol("R", "R", "J/(mol·K)"),
          symbol("T", "T", "K"),
          symbol("V_W", "VW", "m³"),
          symbol("V_G", "VG", "m³"),
        ]}
      />
      <Equation
        tex={String.raw`M = \sqrt{\frac{2}{\gamma - 1}\left(\frac{T}{T_f} - 1\right)}`}
        reads={p("computed.mach")}
        symbols={[
          symbol("M", "M"),
          symbol("T", "T", "K"),
          symbol("T_f", "Tf", "K"),
          symbol(String.raw`\gamma`, "gamma"),
        ]}
      />
      <Equation
        tex={String.raw`\begin{aligned} P(t) &= P\,(1 + \beta\,t)^{-2\gamma/(\gamma - 1)} \\ \beta &= \frac{\gamma - 1}{2}\left(\frac{2}{\gamma + 1}\right)^{\!\alpha}\frac{c\,A}{V_G} \\ \alpha &= \frac{\gamma + 1}{2(\gamma - 1)} \end{aligned}`}
        reads={p("computed.empties")}
        symbols={[
          symbol("P(t)", "Pt", "Pa"),
          symbol("t", "t", "s"),
          symbol(String.raw`\beta`, "beta", "1/s"),
          symbol(String.raw`\alpha`, "alpha"),
          symbol("c", "c", "m/s"),
          symbol("A", "A", "m²"),
          symbol("V_G", "VG", "m³"),
        ]}
      />
      <Equation
        tex={String.raw`f = \frac{c_f}{4\,(L + 0.3\,d)}`}
        reads={p("computed.tone")}
        symbols={[symbol("f", "f", "Hz"), symbol("c_f", "cf", "m/s"), symbol("L", "L", "m"), symbol("d", "d", "m")]}
      />
      <Linked text={p("computed.link_bottles")} exhibit="bottles" />
      <p>{p("computed.assumed")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function CorkpopTrick({ start }: { start: Setup | undefined }) {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      {start && (
        <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
          <EnergyView shown={figures(start)} />
          <figcaption className="text-center text-caption text-muted">{p("energy.caption")}</figcaption>
        </figure>
      )}
      <p>{p("sweet.share")}</p>
      <p>{p("sweet.eyes")}</p>
      <Linked text={p("sweet.link_soda")} exhibit="soda" />
    </>
  );
}
