/**
 * The text below the play on why bones show in an X-ray: `XrayvisionModel`, `XrayvisionComputed`, `XrayvisionTrick`. The page holds the
 * state and the play, `xrayvision-views.tsx` the drawings.
 */

import { useTranslation } from "react-i18next";
import { TextLink } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { exhibitEntry, type Exhibit } from "./exhibits";
import { TrickView } from "./xrayvision-views";

/** The page's words, and a symbol with its meaning. */
function useWords() {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.xrayvision.${key}`);
  return { p, symbol: (tex: string, key: string, unit?: string) => ({ tex, meaning: p(`symbols.${key}`), unit }) };
}

/** How steeply an atom swallows, and what a mixture of atoms does. */
function AtomEquations() {
  const { p, symbol } = useWords();
  return (
    <>
      <Equation
        tex={String.raw`\sigma \sim \frac{Z^n}{E^3}`}
        reads={p("model.power")}
        symbols={[
          symbol(String.raw`\sigma`, "sigma", "cm²"),
          symbol("Z", "Z"),
          symbol("n", "n"),
          symbol("E", "E", "keV"),
        ]}
      />
      <p>{p("model.power_numbers")}</p>
      <Equation
        tex={String.raw`\mu = \varrho \sum_i w_i\,(a_i + s_i)`}
        reads={p("model.mixture")}
        symbols={[
          symbol(String.raw`\mu`, "mu", "1/cm"),
          symbol(String.raw`\varrho`, "rho", "g/cm³"),
          symbol("w_i", "w"),
          symbol("a_i", "a", "cm²/g"),
          symbol("s_i", "s", "cm²/g"),
        ]}
      />
      <p>{p("model.mixture_numbers")}</p>
    </>
  );
}

/** What arrives beside and behind the bone, what is missing, and how it stands out from the grain. */
function FilmEquations() {
  const { p, symbol } = useWords();
  const beside = symbol("N", "N");
  const behind = symbol("N_K", "NK");
  return (
    <>
      <Equation
        tex={String.raw`\begin{aligned} N &= N_0\,e^{-\mu_F D} \\ N_K &= N_0\,e^{-\mu_F (D - d) - \mu_K d} \end{aligned}`}
        reads={p("model.through")}
        symbols={[
          beside,
          behind,
          symbol("N_0", "N0"),
          symbol(String.raw`\mu_F,\ \mu_K`, "mus", "1/cm"),
          symbol("D", "D", "cm"),
          symbol("d", "d", "cm"),
        ]}
      />
      <Equation
        tex={String.raw`C = 1 - \frac{N_K}{N} = 1 - e^{-(\mu_K - \mu_F)\,d}`}
        reads={p("model.missing")}
        symbols={[
          symbol("C", "C"),
          beside,
          behind,
          symbol(String.raw`\mu_F,\ \mu_K`, "mus", "1/cm"),
          symbol("d", "d", "cm"),
        ]}
      />
      <p>{p("model.missing_numbers")}</p>
      <Equation
        tex={String.raw`k = \frac{N - N_K}{\sqrt{N + N_K}}`}
        reads={p("model.grain")}
        symbols={[symbol("k", "k"), beside, behind]}
      />
      <p>{p("model.grain_numbers")}</p>
    </>
  );
}

export function XrayvisionModel() {
  const { p } = useWords();
  return (
    <>
      <p>{p("model.intro")}</p>
      <AtomEquations />
      <FilmEquations />
      <p>{p("model.real")}</p>
    </>
  );
}

export function XrayvisionComputed() {
  const { p, symbol } = useWords();
  return (
    <>
      <p>{p("computed.system")}</p>
      <Equation
        tex={String.raw`\begin{aligned} a &= a_1 \Bigl(\frac{E}{E_1}\Bigr)^{q} \\ q &= \frac{\ln(a_2/a_1)}{\ln(E_2/E_1)} \end{aligned}`}
        reads={p("computed.between")}
        symbols={[
          symbol("a", "between", "cm²/g"),
          symbol(String.raw`a_1,\ a_2`, "rows", "cm²/g"),
          symbol("E", "E", "keV"),
          symbol(String.raw`E_1,\ E_2`, "energies", "keV"),
          symbol("q", "q"),
        ]}
      />
      <p>{p("computed.film")}</p>
      <p>{p("computed.left_out")}</p>
    </>
  );
}

/** The exhibits nearest to this one, each after its sentence. */
const NEIGHBOURS: readonly Exhibit[] = ["xraytube", "shielding", "poissonrain"];

export function XrayvisionTrick() {
  const { t } = useTranslation();
  const { p } = useWords();
  return (
    <>
      <p>{p("sweet.answer")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView />
        <figcaption className="text-center text-caption text-muted">{p("trick.caption")}</figcaption>
      </figure>
      <p>{p("sweet.hard")}</p>
      <p>{p("sweet.between")}</p>
      {NEIGHBOURS.map((exhibit) => (
        <p key={exhibit}>
          {p(`sweet.${exhibit}`)}{" "}
          <TextLink href={exhibitEntry(exhibit).path}>{t(`experiments.exhibits.${exhibit}.title`)}</TextLink>
        </p>
      ))}
    </>
  );
}
