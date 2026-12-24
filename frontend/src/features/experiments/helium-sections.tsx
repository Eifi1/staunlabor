/**
 * The text below the creeping helium's play: `HeliumModel`, `HeliumComputed`, `HeliumTrick`.
 *
 * Apart from `helium-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `helium-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { ShareChart } from "./helium-views";

/** The page's words, and an equation's symbol with its meaning and unit. */
function useWords() {
  const { t } = useTranslation();
  const symbol = (tex: string, key: string, unit?: string) => ({
    tex,
    meaning: t(`experiments.helium.symbols.${key}`),
    unit,
  });
  return { p: (key: string) => t(`experiments.helium.${key}`), symbol };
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

/** The film, what crosses the rim, and how fast that makes it. */
function FilmEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} d &= \frac{k}{h'^{1/3}}, \qquad h' = h + 1.5\ \text{cm} \\ k &= 3.0 \cdot 10^{-6}\ \text{cm}^{4/3} \end{aligned}`}
        reads={p("model.film")}
        symbols={[
          symbol("d", "d", "cm"),
          symbol("h", "h", "cm"),
          symbol("h'", "over", "cm"),
          symbol("k", "k", "cm⁴ᐟ³"),
        ]}
      />
      <Equation
        tex={String.raw`\sigma = 10^{-4}\,\frac{\rho_s}{\rho}\,h'^{-1/4}`}
        reads={p("model.flow")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "cm³/(s·cm)"),
          symbol(String.raw`\rho_s/\rho`, "share"),
          symbol("h'", "over", "cm"),
        ]}
      />
      <Equation
        tex={String.raw`\sigma = \frac{\rho_s}{\rho}\,v\,d`}
        reads={p("model.speed")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "cm³/(s·cm)"),
          symbol(String.raw`\rho_s/\rho`, "share"),
          symbol("v", "v", "cm/s"),
          symbol("d", "d", "cm"),
        ]}
      />
      <p>{p("model.speed_numbers")}</p>
    </>
  );
}

export function HeliumModel() {
  const { p, symbol } = useWords();
  return (
    <>
      <FilmEquations />
      <Equation
        tex={String.raw`\sigma_R = \frac{\rho\,g\,d^3}{3\,\eta}`}
        reads={p("model.friction")}
        symbols={[
          symbol(String.raw`\sigma_R`, "sigma_r", "m³/(s·m)"),
          symbol(String.raw`\rho`, "rho", "kg/m³"),
          symbol("g", "g", "m/s²"),
          symbol("d", "d", "m"),
          symbol(String.raw`\eta`, "eta", "Pa·s"),
        ]}
      />
      <p>{p("model.friction_numbers")}</p>
      <p>{p("model.seen")}</p>
    </>
  );
}

export function HeliumComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\frac{\mathrm{d}h'}{\mathrm{d}t} = \frac{4\,\sigma}{D} = K\,h'^{-1/4}`}
        reads={p("computed.sinks")}
        symbols={[
          symbol("h'", "over", "cm"),
          symbol("t", "t", "s"),
          symbol(String.raw`\sigma`, "sigma", "cm³/(s·cm)"),
          symbol("D", "D", "cm"),
          symbol("K", "K", "cm⁵ᐟ⁴/s"),
        ]}
      />
      <Equation
        tex={String.raw`h'(t) = \left(h_0'^{5/4} + \tfrac54\,K\,t\right)^{4/5}`}
        reads={p("computed.closed")}
        symbols={[
          symbol("h_0'", "over0", "cm"),
          symbol("h'", "over", "cm"),
          symbol("K", "K", "cm⁵ᐟ⁴/s"),
          symbol("t", "t", "s"),
        ]}
      />
      <p>{p("computed.table")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

export function HeliumTrick() {
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.trick")}</p>
      <Linked text={p("sweet.siphon")} exhibit="siphon" />
      <p>{p("sweet.free")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <ShareChart />
        <figcaption className="text-center text-caption text-muted">{p("share.caption")}</figcaption>
      </figure>
      <Linked text={p("sweet.quantum")} exhibit="superconductor" />
    </>
  );
}
